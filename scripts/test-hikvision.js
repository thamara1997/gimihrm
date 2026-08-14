const http = require('http');
const crypto = require('crypto');

const host = process.env.HIKVISION_HOST || '192.168.1.38';
const [ip, port] = host.split(':');
const user = process.env.HIKVISION_USER || 'admin';
const pass = process.env.HIKVISION_PASS || 'Pixelcube26@';

const path = '/ISAPI/AccessControl/AcsEvent?format=json';

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const datePrefix = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const requestBody = JSON.stringify({
  AcsEventCond: {
    searchID: String(Date.now()),
    searchResultPosition: 0,
    maxResults: 100,
    major: 5,
    minor: 0,
    startTime: `${datePrefix}T00:00:00`,
    endTime: `${datePrefix}T23:59:59`,
  }
});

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

async function run() {
  console.log(`Connecting to Hikvision ${ip}:${port || 80} with user ${user}...`);

  // Try 1: Send request to get WWW-Authenticate challenge header
  const options = {
    hostname: ip,
    port: port || 80,
    path: path,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(requestBody)
    }
  };

  const req = http.request(options, (res) => {
    console.log(`Step 1 Status: ${res.statusCode}`);
    const wwwAuth = res.headers['www-authenticate'];
    console.log(`WWW-Authenticate: ${wwwAuth}`);

    if (res.statusCode === 401 && wwwAuth) {
      const params = parseDigestHeader(wwwAuth);
      const realm = params.realm || '';
      const nonce = params.nonce || '';
      const qop = params.qop;
      const nc = '00000001';
      const cnonce = crypto.randomBytes(8).toString('hex');

      const ha1 = md5(`${user}:${realm}:${pass}`);
      const ha2 = md5(`POST:${path}`);
      const qopVal = qop ? qop.split(',')[0].trim() : 'auth';
      const response = md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qopVal}:${ha2}`);

      const authHeader = `Digest username="${user}", realm="${realm}", nonce="${nonce}", uri="${path}", response="${response}", qop="${qopVal}", nc=${nc}, cnonce="${cnonce}"`;

      console.log(`Sending Digest Header: ${authHeader}`);

      const options2 = {
        hostname: ip,
        port: port || 80,
        path: path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(requestBody),
          'Authorization': authHeader
        }
      };

      const req2 = http.request(options2, (res2) => {
        console.log(`Step 2 Status: ${res2.statusCode}`);
        let body = '';
        res2.on('data', (chunk) => body += chunk);
        res2.on('end', () => {
          console.log(`Response Body:\n${body}`);
        });
      });
      req2.write(requestBody);
      req2.end();
    }
  });

  req.write(requestBody);
  req.end();
}

run();
