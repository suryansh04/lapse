// Turns the API's VALIDATION_ERROR details into { fieldName: message } for the form inputs.
export function fieldErrorsFrom(error) {
  if (error?.code !== 'VALIDATION_ERROR') return {};
  return Object.fromEntries(
    error.details.map(({ field, message }) => [field.replace(/^body\./, ''), message]),
  );
}
