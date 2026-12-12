import { ScanSearch } from 'lucide-react';
import { useState } from 'react';
import { useActiveUsers } from '@/api/users';
import { useSslCertificateLookup } from '@/api/sslCertificates';
import { Field } from '@/components/forms/Field';
import { FormError } from '@/components/forms/FormError';
import { NativeSelect } from '@/components/forms/NativeSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, toDateInputValue } from '@/lib/format';
import { fieldErrorsFrom } from '@/lib/formErrors';
import { DOMAIN_ITEM_TYPES, ITEM_TYPE_LABELS, ITEM_TYPES } from '@/lib/itemTypes';

const ALERT_DAY_OPTIONS = [60, 30, 14, 7, 1];
const DEFAULT_ALERT_DAYS = [30, 7, 1];
const NULLABLE_TEXT_FIELDS = ['identifier', 'provider', 'notes', 'renewalUrl'];

const IDENTIFIER_HINTS = {
  ssl_certificate: 'The domain on the certificate, for example api.example.com',
  domain: 'The domain name, for example example.com',
  api_key: 'A name or the last characters of the key. Never paste the secret itself.',
  license: 'A licence or seat ID',
  cloud_credit: 'The account or programme ID',
  other: 'Any ID that helps your team find it',
};

function toFormValues(item, currentUserId) {
  return {
    name: item?.name ?? '',
    type: item?.type ?? 'ssl_certificate',
    identifier: item?.identifier ?? '',
    provider: item?.provider ?? '',
    expiresAt: item ? toDateInputValue(item.expiresAt) : '',
    owner: item ? (item.owner?.id ?? '') : currentUserId,
    alertDays: item?.alertDays ?? DEFAULT_ALERT_DAYS,
    renewalUrl: item?.renewalUrl ?? '',
    notes: item?.notes ?? '',
    autoCheck: item?.autoCheck?.enabled ?? false,
  };
}

// The API body: empty text becomes null (clears the field), and autoCheck is sent only where allowed.
function toItemBody(values) {
  const body = {
    name: values.name.trim(),
    type: values.type,
    expiresAt: values.expiresAt,
    owner: values.owner || null,
    alertDays: values.alertDays,
  };
  for (const field of NULLABLE_TEXT_FIELDS) body[field] = values[field].trim() || null;
  const canAutoCheck = values.type === 'ssl_certificate' && Boolean(body.identifier);
  body.autoCheck = { enabled: canAutoCheck && values.autoCheck };
  return body;
}

// For an edit, only the fields that changed are sent, so the item version changes only on a real change.
function changedFields(body, initialBody) {
  return Object.fromEntries(
    Object.entries(body).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(initialBody[key]),
    ),
  );
}

export function ItemForm({
  item,
  currentUserId,
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onCancel,
}) {
  const [initialValues] = useState(() => toFormValues(item, currentUserId));
  const [values, setValues] = useState(initialValues);
  const { data: usersPage } = useActiveUsers();
  const sslLookup = useSslCertificateLookup();
  const fieldErrors = fieldErrorsFrom(error);

  const setValue = (field, value) => setValues((current) => ({ ...current, [field]: value }));
  const isDomainType = DOMAIN_ITEM_TYPES.includes(values.type);
  const canAutoCheck = values.type === 'ssl_certificate' && values.identifier.trim() !== '';

  function toggleAlertDay(day) {
    setValues((current) => {
      const alertDays = current.alertDays.includes(day)
        ? current.alertDays.filter((value) => value !== day)
        : [...current.alertDays, day].sort((a, b) => b - a);
      return { ...current, alertDays };
    });
  }

  // mutate, not mutateAsync: a failed lookup is shown in the field hint, not thrown.
  function readCertificateExpiry() {
    sslLookup.mutate(values.identifier.trim(), {
      onSuccess: (certificate) => setValue('expiresAt', toDateInputValue(certificate.validTo)),
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const body = toItemBody(values);
    onSubmit(item ? changedFields(body, toItemBody(initialValues)) : body);
  }

  return (
    <form className="flex flex-col gap-8" onSubmit={handleSubmit} noValidate>
      <FormError error={error} />

      <div className="grid gap-6 md:grid-cols-2">
        <Field id="name" label="Name" error={fieldErrors.name}>
          {(props) => (
            <Input
              {...props}
              value={values.name}
              onChange={(event) => setValue('name', event.target.value)}
              placeholder="Main website certificate"
              maxLength={120}
              required
            />
          )}
        </Field>

        <Field id="type" label="Type" error={fieldErrors.type}>
          {(props) => (
            <NativeSelect
              {...props}
              value={values.type}
              onChange={(event) => setValue('type', event.target.value)}
            >
              {ITEM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {ITEM_TYPE_LABELS[type]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>

        <Field
          id="identifier"
          label="Identifier"
          hint={IDENTIFIER_HINTS[values.type]}
          error={fieldErrors.identifier}
        >
          {(props) => (
            <Input
              {...props}
              value={values.identifier}
              onChange={(event) => setValue('identifier', event.target.value)}
              className={isDomainType ? 'font-mono' : undefined}
              autoCapitalize="none"
              spellCheck={false}
              maxLength={253}
            />
          )}
        </Field>

        <Field
          id="provider"
          label="Provider"
          hint="For example Let's Encrypt, GoDaddy or AWS"
          error={fieldErrors.provider}
        >
          {(props) => (
            <Input
              {...props}
              value={values.provider}
              onChange={(event) => setValue('provider', event.target.value)}
              maxLength={80}
            />
          )}
        </Field>

        <Field
          id="expiresAt"
          label="Expiry date"
          hint={
            sslLookup.isError
              ? sslLookup.error.message
              : 'The item expires at the end of this day (UTC).'
          }
          error={fieldErrors.expiresAt}
        >
          {(props) => (
            <div className="flex gap-2">
              <Input
                {...props}
                type="date"
                value={values.expiresAt}
                onChange={(event) => setValue('expiresAt', event.target.value)}
                required
              />
              {values.type === 'ssl_certificate' ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0"
                  disabled={!canAutoCheck || sslLookup.isPending}
                  onClick={readCertificateExpiry}
                >
                  <ScanSearch />
                  {sslLookup.isPending ? 'Reading…' : 'Read from certificate'}
                </Button>
              ) : null}
            </div>
          )}
        </Field>

        <Field
          id="owner"
          label="Owner"
          hint="The owner gets the alerts. Unowned items alert every admin."
          error={fieldErrors.owner}
        >
          {(props) => (
            <NativeSelect
              {...props}
              value={values.owner}
              onChange={(event) => setValue('owner', event.target.value)}
            >
              <option value="">No owner</option>
              {/* Keeps a now-inactive owner visible, so editing does not silently change it. */}
              {item?.owner && !usersPage?.data.some((user) => user.id === item.owner.id) ? (
                <option value={item.owner.id}>{item.owner.name}</option>
              ) : null}
              {usersPage?.data.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Send alerts before expiry</legend>
          <div className="flex flex-wrap gap-2">
            {ALERT_DAY_OPTIONS.map((day) => {
              const isChecked = values.alertDays.includes(day);
              return (
                <label
                  key={day}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/10 has-checked:text-primary"
                >
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={isChecked}
                    disabled={isChecked && values.alertDays.length === 1}
                    onChange={() => toggleAlertDay(day)}
                  />
                  {day} day{day === 1 ? '' : 's'}
                </label>
              );
            })}
          </div>
          {fieldErrors.alertDays ? (
            <p className="text-sm text-destructive">{fieldErrors.alertDays}</p>
          ) : null}
        </fieldset>

        <Field
          id="renewalUrl"
          label="Renewal link"
          hint="Where to renew it, for example the billing page"
          error={fieldErrors.renewalUrl}
        >
          {(props) => (
            <Input
              {...props}
              type="url"
              value={values.renewalUrl}
              onChange={(event) => setValue('renewalUrl', event.target.value)}
              placeholder="https://"
            />
          )}
        </Field>

        <div className="md:col-span-2">
          <Field id="notes" label="Notes" error={fieldErrors.notes}>
            {(props) => (
              <Textarea
                {...props}
                value={values.notes}
                onChange={(event) => setValue('notes', event.target.value)}
                maxLength={1000}
                rows={4}
              />
            )}
          </Field>
        </div>

        {values.type === 'ssl_certificate' ? (
          <label className="flex items-start gap-3 rounded-xl border p-4 md:col-span-2">
            <input
              type="checkbox"
              className="mt-1 accent-primary"
              checked={canAutoCheck && values.autoCheck}
              disabled={!canAutoCheck}
              onChange={(event) => setValue('autoCheck', event.target.checked)}
            />
            <span className="space-y-1">
              <span className="block text-sm font-medium">Check the certificate every day</span>
              <span className="block text-sm text-muted-foreground">
                {canAutoCheck
                  ? 'Lapse reads the live certificate each morning and updates the expiry date when it is renewed.'
                  : 'Add the domain as the identifier to turn this on.'}
                {item?.autoCheck?.lastCheckedAt
                  ? ` Last check: ${formatDate(item.autoCheck.lastCheckedAt)}.`
                  : ''}
              </span>
            </span>
          </label>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="h-10" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="h-10" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
