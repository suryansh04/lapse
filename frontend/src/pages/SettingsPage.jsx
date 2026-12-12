import { useState } from 'react';
import { useUpdateMe } from '@/api/users';
import { Field } from '@/components/forms/Field';
import { FormError } from '@/components/forms/FormError';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { fieldErrorsFrom } from '@/lib/formErrors';

function SettingsSection({ title, description, children }) {
  return (
    <section className="grid gap-6 border-b pb-10 last:border-b-0 md:grid-cols-[16rem_1fr]">
      <div className="space-y-1">
        <h2 className="text-lg font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="max-w-xl">{children}</div>
    </section>
  );
}

function SavedMessage({ show }) {
  return show ? (
    <p role="status" className="text-sm text-success">
      Saved.
    </p>
  ) : null;
}

function ProfileForm({ user }) {
  const updateMe = useUpdateMe();
  const [name, setName] = useState(user.name);
  const [emailAlerts, setEmailAlerts] = useState(user.emailAlerts);
  const fieldErrors = fieldErrorsFrom(updateMe.error);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        updateMe.mutate({ name: name.trim(), emailAlerts });
      }}
    >
      <FormError error={updateMe.error} />
      <Field id="profileName" label="Name" error={fieldErrors.name}>
        {(props) => (
          <Input
            {...props}
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            maxLength={80}
            required
          />
        )}
      </Field>
      <Field id="profileEmail" label="Email" hint="Ask an admin to change your email.">
        {(props) => <Input {...props} value={user.email} disabled />}
      </Field>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-4">
        <Checkbox
          className="mt-0.5"
          checked={emailAlerts}
          onCheckedChange={(checked) => setEmailAlerts(checked === true)}
        />
        <span className="space-y-1">
          <span className="block text-sm font-medium">Email me alerts</span>
          <span className="block text-sm text-muted-foreground">
            You always see alerts in Lapse. This also sends them to {user.email}.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={updateMe.isPending}>
          {updateMe.isPending ? 'Saving…' : 'Save profile'}
        </Button>
        <SavedMessage show={updateMe.isSuccess} />
      </div>
    </form>
  );
}

function PasswordForm() {
  const updateMe = useUpdateMe();
  const fieldErrors = fieldErrorsFrom(updateMe.error);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        updateMe.mutate(
          { currentPassword: form.get('currentPassword'), newPassword: form.get('newPassword') },
          { onSuccess: () => formElement.reset() },
        );
      }}
    >
      <FormError error={updateMe.error} />
      <Field id="currentPassword" label="Current password" error={fieldErrors.currentPassword}>
        {(props) => (
          <Input
            {...props}
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
          />
        )}
      </Field>
      <Field
        id="newPassword"
        label="New password"
        hint="At least 8 characters."
        error={fieldErrors.newPassword}
      >
        {(props) => (
          <Input
            {...props}
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        )}
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={updateMe.isPending}>
          {updateMe.isPending ? 'Changing…' : 'Change password'}
        </Button>
        <SavedMessage show={updateMe.isSuccess} />
      </div>
    </form>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader title="Settings" description="Your profile, alerts and password." />
      <SettingsSection title="Profile" description="Your name and how you get alerts.">
        <ProfileForm user={user} />
      </SettingsSection>
      <SettingsSection title="Password" description="Use a password you do not use anywhere else.">
        <PasswordForm />
      </SettingsSection>
      <SettingsSection title="Appearance" description="Saved on this device.">
        <Button variant="secondary" onClick={toggleTheme}>
          Use {theme === 'dark' ? 'light' : 'dark'} mode
        </Button>
      </SettingsSection>
    </PageContainer>
  );
}
