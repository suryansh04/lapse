import { useState } from 'react';
import { useCreateUser } from '@/api/users';
import { Field } from '@/components/forms/Field';
import { FormError } from '@/components/forms/FormError';
import { NativeSelect } from '@/components/forms/NativeSelect';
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
import { fieldErrorsFrom } from '@/lib/formErrors';

function AddUserForm({ onDone }) {
  const createUser = useCreateUser();
  const [role, setRole] = useState('member');
  const fieldErrors = fieldErrorsFrom(createUser.error);

  function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    createUser.mutate(
      { name: form.get('name'), email: form.get('email'), password: form.get('password'), role },
      { onSuccess: onDone },
    );
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      <FormError error={createUser.error} />
      <Field id="userName" label="Name" error={fieldErrors.name}>
        {(props) => <Input {...props} name="name" required minLength={2} maxLength={80} />}
      </Field>
      <Field id="userEmail" label="Email" error={fieldErrors.email}>
        {(props) => <Input {...props} name="email" type="email" required autoComplete="off" />}
      </Field>
      <Field
        id="userPassword"
        label="First password"
        hint="At least 8 characters. Share it privately; they can change it in Settings."
        error={fieldErrors.password}
      >
        {(props) => (
          <Input
            {...props}
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
          />
        )}
      </Field>
      <Field
        id="userRole"
        label="Role"
        hint="Admins can add people, archive and restore items."
        error={fieldErrors.role}
      >
        {(props) => (
          <NativeSelect {...props} value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </NativeSelect>
        )}
      </Field>
      <DialogFooter>
        <Button type="submit" disabled={createUser.isPending}>
          {createUser.isPending ? 'Adding…' : 'Add person'}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AddUserDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a person</DialogTitle>
          <DialogDescription>
            They can log in at once with this email and password.
          </DialogDescription>
        </DialogHeader>
        {open ? <AddUserForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
