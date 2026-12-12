import { useState } from 'react';
import { useRenewItem } from '@/api/items';
import { Field } from '@/components/forms/Field';
import { FormError } from '@/components/forms/FormError';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, toDateInputValue } from '@/lib/format';
import { fieldErrorsFrom } from '@/lib/formErrors';
import { DAY_MS } from '@/lib/itemStatus';

// Most renewals are for one more year. An item that expired long ago is renewed from today,
// so the suggestion is never a date in the past.
function suggestedRenewalDate(expiresAt) {
  const next = new Date(Math.max(new Date(expiresAt).getTime(), Date.now()));
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  return toDateInputValue(next);
}

// The server needs a date later than the current expiry, so the first allowed day is the next one.
const dayAfter = (date) => toDateInputValue(new Date(date).getTime() + DAY_MS);

function RenewForm({ item, etag, onDone }) {
  const renewItem = useRenewItem(item.id);
  const [newExpiresAt, setNewExpiresAt] = useState(() => suggestedRenewalDate(item.expiresAt));
  const [note, setNote] = useState('');
  const fieldErrors = fieldErrorsFrom(renewItem.error);
  const error =
    renewItem.error?.code === 'PRECONDITION_FAILED'
      ? {
          ...renewItem.error,
          message:
            'Someone changed this item after you opened it. Close this window and try again.',
        }
      : renewItem.error;

  function handleSubmit(event) {
    event.preventDefault();
    const renewal = { newExpiresAt, ...(note.trim() && { note: note.trim() }) };
    renewItem.mutate({ renewal, etag }, { onSuccess: onDone });
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      <FormError error={error} />
      <Field
        id="newExpiresAt"
        label="New expiry date"
        hint={`Now: ${formatDate(item.expiresAt)}. The new date must be later.`}
        error={fieldErrors.newExpiresAt}
      >
        {(props) => (
          <Input
            {...props}
            type="date"
            min={dayAfter(item.expiresAt)}
            value={newExpiresAt}
            onChange={(event) => setNewExpiresAt(event.target.value)}
            required
          />
        )}
      </Field>
      <Field
        id="renewalNote"
        label="Note (optional)"
        hint="For example the order number"
        error={fieldErrors.note}
      >
        {(props) => (
          <Textarea
            {...props}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            rows={3}
          />
        )}
      </Field>
      <DialogFooter>
        <Button type="submit" disabled={renewItem.isPending}>
          {renewItem.isPending ? 'Renewing…' : 'Renew'}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RenewItemDialog({ item, etag, open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Renew {item.name}</DialogTitle>
          <DialogDescription>
            Record the new expiry date after you renew it with the provider.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening starts with a fresh form. */}
        {open ? <RenewForm item={item} etag={etag} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
