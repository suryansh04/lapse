// The error for the whole form, for example a 409 or a network error.
export function FormError({ error }) {
  if (!error) return null;
  const message =
    error.code === 'VALIDATION_ERROR'
      ? 'Some fields are not valid. Check the messages below.'
      : error.message;
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}
