import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata.goog',
  'metadata.azure.com',
  'instance-data',
  '0.0.0.0',
]);

export function normalizeDomain(rawUrl) {
  const parsed = new URL(rawUrl);
  return parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
}

export function isPrivateIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 127) return true; // loopback
    if (a === 169 && b === 254) return true; // link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a >= 224) return true; // multicast & reserved
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe80:')) return true; // link-local
    if (lower.startsWith('ff')) return true; // multicast
    if (lower.startsWith('::ffff:')) {
      const mappedV4 = lower.replace('::ffff:', '');
      if (net.isIP(mappedV4) === 4) return isPrivateIp(mappedV4);
    }
    return false;
  }
  return true;
}

export function validateUrlSyntax(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    const err = new Error('Please provide a valid URL.');
    err.statusCode = 400;
    throw err;
  }

  let candidate = rawUrl.trim();
  // Only default to https:// when the user omitted the scheme completely (e.g. "myntra.com").
  // Reject explicit non-http(s) schemes like file://, ftp://, gopher://, javascript:.
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    const err = new Error('Invalid URL format. Example: https://www.example.com');
    err.statusCode = 400;
    throw err;
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    const err = new Error('Only HTTP and HTTPS URLs are supported.');
    err.statusCode = 400;
    throw err;
  }

  if (parsed.username || parsed.password) {
    const err = new Error('URLs with embedded credentials are not allowed.');
    err.statusCode = 400;
    throw err;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    const err = new Error(`Access to host "${host}" is blocked for security reasons.`);
    err.statusCode = 400;
    throw err;
  }

  if (net.isIP(host) && isPrivateIp(host)) {
    const err = new Error('Private or loopback IP addresses are not permitted.');
    err.statusCode = 400;
    throw err;
  }

  if (parsed.port && !['80', '443', '8080', '8443'].includes(parsed.port)) {
    const err = new Error(`Port ${parsed.port} is not allowed for web ingestion.`);
    err.statusCode = 400;
    throw err;
  }

  parsed.hash = '';
  return {
    normalizedUrl: parsed.toString(),
    normalizedDomain: normalizeDomain(parsed.toString()),
    hostname: host,
  };
}

export async function validatePublicUrlWithDns(rawUrl) {
  const result = validateUrlSyntax(rawUrl);

  if (net.isIP(result.hostname)) {
    if (isPrivateIp(result.hostname)) {
      const err = new Error('Target IP address is private or restricted.');
      err.statusCode = 400;
      throw err;
    }
    return result;
  }

  let records;
  try {
    records = await dns.lookup(result.hostname, { all: true });
  } catch {
    const err = new Error(`Unable to resolve domain "${result.hostname}". Please verify the URL.`);
    err.statusCode = 400;
    throw err;
  }

  if (!records || records.length === 0) {
    const err = new Error(`No DNS records found for "${result.hostname}".`);
    err.statusCode = 400;
    throw err;
  }

  for (const record of records) {
    if (isPrivateIp(record.address)) {
      const err = new Error(
        `Domain "${result.hostname}" resolves to a private/restricted network address and is blocked.`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  return result;
}
