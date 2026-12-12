// Mirrors ITEM_TYPES in the backend item model.
export const ITEM_TYPE_LABELS = {
  ssl_certificate: 'SSL certificate',
  domain: 'Domain',
  api_key: 'API key',
  license: 'Licence',
  cloud_credit: 'Cloud credit',
  other: 'Other',
};

export const ITEM_TYPES = Object.keys(ITEM_TYPE_LABELS);

// Types whose identifier must be a domain name, so it is shown in a monospace font.
export const DOMAIN_ITEM_TYPES = ['ssl_certificate', 'domain'];
