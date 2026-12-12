// Keep in sync with ITEM_TYPES in the backend.
export const ITEM_TYPE_LABELS = {
  ssl_certificate: 'SSL certificate',
  domain: 'Domain',
  api_key: 'API key',
  license: 'Licence',
  cloud_credit: 'Cloud credit',
  other: 'Other',
};

export const ITEM_TYPES = Object.keys(ITEM_TYPE_LABELS);

export const DOMAIN_ITEM_TYPES = ['ssl_certificate', 'domain'];
