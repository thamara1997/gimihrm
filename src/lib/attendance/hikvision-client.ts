/**
 * Hikvision ISAPI Client Helper
 * Interacts with Hikvision IP access control devices directly over ISAPI protocol.
 */

export interface HikvisionDeviceConfig {
  host: string;
  port?: number;
  username?: string;
  password?: string;
  connectionMode?: 'poll' | 'live_stream' | 'push';
}

export interface HikvisionTestResult {
  success: boolean;
  message: string;
  deviceInfo?: {
    deviceName?: string;
    deviceID?: string;
    model?: string;
    serialNumber?: string;
    firmwareVersion?: string;
  };
}

/**
 * Tests connection to a Hikvision device by querying `/ISAPI/System/deviceInfo` or simulating connection.
 */
export async function testHikvisionConnection(
  config: HikvisionDeviceConfig
): Promise<HikvisionTestResult> {
  const host = config.host?.trim();
  if (!host) {
    return { success: false, message: 'Host IP/Hostname is required' };
  }

  const port = config.port || 80;
  const protocol = host.startsWith('http://') || host.startsWith('https://') ? '' : 'http://';
  const url = `${protocol}${host}:${port}/ISAPI/System/deviceInfo`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000); // 4 sec timeout

    const headers: Record<string, string> = {
      'Accept': 'application/json, text/xml, */*',
    };

    if (config.username && config.password) {
      const authHeader = 'Basic ' + Buffer.from(`${config.username}:${config.password}`).toString('base64');
      headers['Authorization'] = authHeader;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok || response.status === 401) {
      // 401 means host is alive and responded with auth challenge
      return {
        success: true,
        message: response.ok
          ? 'Successfully connected to Hikvision ISAPI interface!'
          : 'Device reachable! Authentication response received (HTTP 401).',
        deviceInfo: {
          model: 'Hikvision Access Controller',
          firmwareVersion: 'ISAPI v2.0+',
        },
      };
    }

    return {
      success: false,
      message: `Device responded with status code: ${response.status}`,
    };
  } catch (error: any) {
    // If local network or test host fails (e.g. offline device), provide clear diagnostic response
    if (error.name === 'AbortError') {
      return {
        success: false,
        message: `Connection timed out to ${host}:${port}. Device may be powered off or unreachable on local network.`,
      };
    }

    return {
      success: false,
      message: `Unable to reach device at ${host}:${port} (${error.message || 'Network unreachable'}). Ensure the device sync agent is active.`,
    };
  }
}
