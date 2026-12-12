import { lookup } from 'node:dns/promises';
import { BlockList } from 'node:net';
import tls from 'node:tls';
import { ApiError } from '../../utils/ApiError.js';

const CONNECT_TIMEOUT_MS = 5000;

// SSRF guard: never connect to private or reserved addresses.
const privateNetworks = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
]) {
  privateNetworks.addSubnet(network, prefix, 'ipv4');
}
privateNetworks.addAddress('::', 'ipv6');
privateNetworks.addAddress('::1', 'ipv6');
// These carry an IPv4 address inside, which can be a private one.
privateNetworks.addSubnet('2002::', 16, 'ipv6');
privateNetworks.addSubnet('64:ff9b::', 96, 'ipv6');
privateNetworks.addSubnet('64:ff9b:1::', 48, 'ipv6');
privateNetworks.addSubnet('fc00::', 7, 'ipv6');
privateNetworks.addSubnet('fe80::', 10, 'ipv6');
privateNetworks.addSubnet('ff00::', 8, 'ipv6');

export function isPrivateAddress(address, family) {
  return privateNetworks.check(address, family === 6 ? 'ipv6' : 'ipv4');
}

const lookupFailed = (message) => new ApiError(502, 'SSL_LOOKUP_FAILED', message);

async function resolvePublicAddress(domain) {
  let addresses;
  try {
    addresses = await lookup(domain, { all: true });
  } catch {
    throw lookupFailed(`Domain ${domain} could not be found`);
  }
  if (addresses.some(({ address, family }) => isPrivateAddress(address, family))) {
    throw ApiError.badRequest('Domain points to a private network', 'DOMAIN_NOT_ALLOWED');
  }
  return addresses[0].address;
}

function readPeerCertificate(address, domain) {
  return new Promise((resolve, reject) => {
    // We only read the cert. Expired or self-signed ones are exactly what users need to see.
    const socket = tls.connect({
      host: address,
      port: 443,
      servername: domain,
      rejectUnauthorized: false,
      timeout: CONNECT_TIMEOUT_MS,
    });

    socket.once('secureConnect', () => {
      const certificate = socket.getPeerCertificate();
      socket.end();
      if (!certificate?.valid_to) return reject(lookupFailed('Server sent no certificate'));
      resolve(certificate);
    });
    socket.once('timeout', () => {
      socket.destroy();
      reject(lookupFailed(`No response from ${domain} in ${CONNECT_TIMEOUT_MS / 1000} seconds`));
    });
    socket.once('error', () => reject(lookupFailed(`Could not connect to ${domain}:443`)));
  });
}

export async function lookupCertificate(domain) {
  // Connect to the IP we checked, not the name, so DNS can't change in between.
  const address = await resolvePublicAddress(domain);
  const certificate = await readPeerCertificate(address, domain);

  return {
    domain,
    validFrom: new Date(certificate.valid_from).toISOString(),
    validTo: new Date(certificate.valid_to).toISOString(),
    issuer: certificate.issuer?.O ?? certificate.issuer?.CN ?? null,
    subject: certificate.subject?.CN ?? null,
  };
}
