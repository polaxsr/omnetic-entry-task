import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {toApiError, type ApiError} from '../../api/apiError';
import type {Credentials} from '../../api/types';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {TextField} from '../../components/Field';

interface CredentialsFormProps {
  mode: 'login' | 'register';
  /** Sends the credentials; resolves or rejects like an RTK Query mutation's `unwrap()`. */
  submit: (credentials: Credentials) => Promise<unknown>;
  busy: boolean;
}

type Field = keyof Credentials;

/** Empty fields, checked before any request, as in the prototype. */
export function missingFields({username, password}: Credentials): Field[] {
  return [username.trim() === '' && 'username', password === '' && 'password'].filter(
    (field): field is Field => field !== false
  );
}

/** The username and password form of the login and register pages. */
export function CredentialsForm({mode, submit, busy}: CredentialsFormProps) {
  const {t} = useTranslation();
  const [values, setValues] = useState<Credentials>({username: '', password: ''});
  const [missing, setMissing] = useState<Field[]>([]);
  const [failure, setFailure] = useState<ApiError | null>(null);
  const usernameInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  // Set when a submit has failed: the next render moves focus to the first field with an error,
  // so a screen reader reads the field and its message.
  const focusFirstError = useRef(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) {
      return; // Enter in a field while the request runs.
    }
    const empty = missingFields(values);
    setMissing(empty);
    setFailure(null);
    if (empty.length > 0) {
      focusFirstError.current = true;
      return;
    }
    try {
      await submit({username: values.username.trim(), password: values.password});
      // Success: the auth state changes and the router leaves this page.
    } catch (error) {
      focusFirstError.current = true;
      setFailure(toApiError(error as Parameters<typeof toApiError>[0]));
    }
  };

  const fieldError = (field: Field): string | undefined => {
    if (missing.includes(field)) {
      return t('field.mandatory');
    }
    if (field === 'username' && failure?.status === 409) {
      return failure.message ?? t('register.taken');
    }
    return failure?.fieldErrors[field];
  };

  // Field errors are shown at the fields; anything else above the form.
  const formMessage = (): string | null => {
    if (failure === null || failure.status === 409 || Object.keys(failure.fieldErrors).length > 0) {
      return null;
    }
    if (failure.status === null) {
      return t('error.network');
    }
    return failure.message ?? t('error.unexpected');
  };

  const message = formMessage();
  const firstError = (['username', 'password'] as const).find(
    (field) => fieldError(field) !== undefined
  );

  useEffect(() => {
    if (focusFirstError.current) {
      focusFirstError.current = false;
      // No field error: the message above the form is a live alert, and focus stays on the button.
      if (firstError !== undefined) {
        (firstError === 'username' ? usernameInput : passwordInput).current?.focus();
      }
    }
  });

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)}>
      {message && <Alert>{message}</Alert>}
      <TextField
        label={t('field.username')}
        required
        autoComplete="username"
        ref={usernameInput}
        value={values.username}
        error={fieldError('username')}
        onChange={(event) => setValues({...values, username: event.target.value})}
      />
      <TextField
        label={t('field.password')}
        required
        type="password"
        ref={passwordInput}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        value={values.password}
        error={fieldError('password')}
        onChange={(event) => setValues({...values, password: event.target.value})}
      />
      <Button type="submit" block icon="forward" busy={busy}>
        {t(mode === 'login' ? 'login.submit' : 'register.submit')}
      </Button>
    </form>
  );
}
