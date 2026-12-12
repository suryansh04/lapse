export function fieldErrorsFrom(error) {
  if (error?.code !== 'VALIDATION_ERROR') return {};
  return Object.fromEntries(
    error.details.map(({ field, message }) => [field.replace(/^body\./, ''), message]),
  );
}
