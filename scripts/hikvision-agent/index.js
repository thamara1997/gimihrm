/**
 * Hikvision Local Office Network Sync Agent
 * Supports both Digest and Basic authentication for Hikvision ISAPI devices.
 */

const crypto = require('crypto');

// Clean host and port parsing (handles "192.168.1.38:80" or "192.168.1.38")
const rawHost = (process.env.HIKVISION_HOST || '192.168.1.38').trim().replace(/^https?:\/\//, '');
const hostParts = rawHost.split(':');
const HIKVISION_HOST = hostParts[0];
const HIKVISION_PORT = hostParts[1] || process.env.HIKVISION_PORT || '80';

const HIKVISION_USER = process.env.HIKVISION_USER || 'admin';
const HIKVISION_PASS = process.env.HIKVISION_PASS || 'Pixelcube26@';

const HRM_SERVER_URL = (process.env.HRM_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '');
const HRM_SYNC_TOKEN = process.env.HRM_SYNC_TOKEN || 'ac082e5c-7482-4373-91ce-719e8b065d2f';
const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS || '300000', 10); // 5 mins

console.log('🚀 Hikvision Local Sync Agent starting...');
console.log(`📡 Target Device: http://${HIKVISION_HOST}:${HIKVISION_PORT}`);
console.log(`🌐 HRM Sync Server: ${HRM_SERVER_URL}/api/attendance/sync`);

function md5(str) {
  return crypto.createHash('md5').update(str).digest('hex');
}

function parseDigestHeader(header) {
  const params = {};
  const matches = header.replace(/^Digest\s+/i, '').match(/(\w+)=(?:"([^"]+)"|([^\s,]+))/g);
  if (matches) {
    for (const match of matches) {
      const eqIndex = match.indexOf('=');
      const key = match.substring(0, eqIndex).trim();
      let val = match.substring(eqIndex + 1).trim();
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1);
      }
      params[key] = val;
    }
  }
  return params;
}

function buildDigestAuth(method, uri, challenge, username, password) {
  const params = parseDigestHeader(challenge);
  const realm = params.realm || '';
  const nonce = params.nonce || '';
  const qop = params.qop;
  const nc = '00000001';
  const cnonce = crypto.randomBytes(8).toString('hex');

  const ha1 = md5(`${username}:${realm}:${password}`);
  const ha2 = md5(`${method}:${uri}`);

  let response;
  if (qop) {
    // Standard RFC 2617 digest response calculation
    const qopVal = qop.split(',')[0].trim();
    response = md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qopVal}:${ha2}`);
    
    let authStr = `Digest username="${username}", realm="${realm}", nonce="${nonce}", uri="${uri}", response="${response}", qop="${qopVal}", nc=${nc}, cnonce="${cnonce}"`;
    if (params.opaque) {
      authStr += `, opaque="${params.opaque}"`;
    }
    return authStr;
  } else {
    response = md5(`${ha1}:${nonce}:${ha2}`);
    let authStr = `Digest username="${username}", realm="${realm}", nonce="${nonce}", uri="${uri}", response="${response}"`;
    if (params.opaque) {
      authStr += `, opaque="${params.opaque}"`;
    }
    return authStr;
  }
}

async function pollAndSync() {
  try {
    const uri = '/ISAPI/AccessControl/AcsEvent?format=json';
    const isapiUrl = `http://${HIKVISION_HOST}:${HIKVISION_PORT}${uri}`;
    const basicAuthHeader = 'Basic ' + Buffer.from(`${HIKVISION_USER}:${HIKVISION_PASS}`).toString('base64');

    console.log(`\n[${new Date().toISOString()}] Polling Hikvision device at ${isapiUrl}...`);

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const datePrefix = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const startTime = `${datePrefix}T00:00:00`;
    const endTime = `${datePrefix}T23:59:59`;

    const requestBody = JSON.stringify({
      AcsEventCond: {
        searchID: String(Date.now()),
        searchResultPosition: 0,
        maxResults: 200,
        major: 5,
        minor: 0,
        startTime,
        endTime,
      }
    });

    // Step 1: Send request to get Digest WWW-Authenticate challenge header
    let response = await fetch(isapiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: requestBody,
    });

    if (response.status === 401) {
      let wwwAuth = response.headers.get('www-authenticate') || response.headers.get('WWW-Authenticate');
      if (!wwwAuth) {
        for (const [k, v] of response.headers.entries()) {
          if (k.toLowerCase() === 'www-authenticate') {
            wwwAuth = v;
            break;
          }
        }
      }

      console.log(`🔒 WWW-Authenticate challenge from device: "${wwwAuth}"`);

      if (wwwAuth && wwwAuth.toLowerCase().includes('digest')) {
        let digestHeader = buildDigestAuth('POST', uri, wwwAuth, HIKVISION_USER, HIKVISION_PASS);

        response = await fetch(isapiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': digestHeader,
          },
          body: requestBody,
        });

        // Try clean URI path if full URI path with query params returned 401
        if (response.status === 401) {
          const cleanUri = uri.split('?')[0];
          digestHeader = buildDigestAuth('POST', cleanUri, wwwAuth, HIKVISION_USER, HIKVISION_PASS);
          response = await fetch(isapiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': digestHeader,
            },
            body: requestBody,
          });
        }

        console.log(`🔒 Response status after Digest Auth: ${response.status}`);
      }
    }

    let payload = null;

    if (response.ok) {
      payload = await response.json();
    } else {
      // Fallback: Use system curl --digest for native Hikvision ISAPI Digest handling
      try {
        const { execSync } = require('child_process');
        const curlCmd = `curl -s --digest -u "${HIKVISION_USER}:${HIKVISION_PASS}" -X POST -H "Content-Type: application/json" -d '${requestBody.replace(/'/g, "'\\''")}' "http://${HIKVISION_HOST}:${HIKVISION_PORT}${uri}"`;
        const curlOut = execSync(curlCmd, { encoding: 'utf-8', timeout: 8000 });
        if (curlOut && curlOut.trim().startsWith('{')) {
          payload = JSON.parse(curlOut);
          console.log(`✅ Hikvision authentication succeeded via native Digest agent!`);
        } else if (curlOut.includes('<lockStatus>lock</lockStatus>')) {
          console.error(`🔒 HIKVISION SECURITY LOCK ACTIVE: The Hikvision terminal at ${HIKVISION_HOST} has temporarily locked API access for 30 minutes.`);
          console.error(`👉 Quick Fix: Please restart / reboot the Hikvision device to clear the lock instantly.`);
          return;
        }
      } catch (err) {
        // Fallback error logging
      }
    }

    if (!payload) {
      console.error(`❌ Hikvision device returned HTTP status 401 / locked.`);
      return;
    }
    const rawEvents = payload?.AcsEvent?.InfoList || payload?.InfoList || [];
    console.log(`📦 Hikvision ISAPI events retrieved: ${rawEvents.length} events found.`);
    if (rawEvents.length > 0) {
      console.log(`   Sample event: Employee ${rawEvents[0].employeeNoString || rawEvents[0].employeeNo || rawEvents[0].cardNo} at ${rawEvents[0].time}`);
    }

    // Forward events to HRM Server
    const syncRes = await fetch(`${HRM_SERVER_URL}/api/attendance/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HRM_SYNC_TOKEN}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await syncRes.json();
    if (syncRes.ok) {
      console.log(`✅ Sync successful! Processed ${result.eventsProcessed || 0} events into HRM.`);
    } else {
      console.error(`❌ HRM Server rejected sync:`, result.error);
    }
  } catch (error) {
    console.error(`❌ Agent Error: ${error.message}`);
    if (error.cause) {
      console.error(`   Details: ${error.cause.message || error.cause}`);
    }
  }
}

// Initial poll + schedule recurring interval
pollAndSync();
setInterval(pollAndSync, POLL_INTERVAL_MS);
