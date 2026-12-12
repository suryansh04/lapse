import { Router } from 'express';
import { z } from 'zod';
import { sslLookupLimiter } from '../../middleware/rateLimiters.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { domainSchema } from '../../utils/domainSchema.js';
import { getCertificate } from './sslCertificate.controller.js';

const domainParamsSchema = z.strictObject({ domain: domainSchema });

export const sslCertificateRoutes = Router();

sslCertificateRoutes.get(
  '/ssl-certificates/:domain',
  sslLookupLimiter,
  validateRequest({ params: domainParamsSchema }),
  getCertificate,
);
