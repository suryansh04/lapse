import { lookupCertificate } from './sslCertificate.service.js';

export async function getCertificate(req, res) {
  const certificate = await lookupCertificate(req.validated.params.domain);
  res.json({ data: certificate });
}
