import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from './IconButton';
import styles from './Field.module.css';

interface FieldFrameProps {
  id: string;
  label: string;
  /** Marks the field with a red asterisk, as the prototype does; the form validates it. */
  required?: boolean;
  error?: string;
  children: ReactNode;
}

/** Label, input box and error message, shared by TextField and TextArea. */
function FieldFrame({id, label, required, error, children}: FieldFrameProps) {
  return (
    <div className={[styles.field, error && styles.invalid].filter(Boolean).join(' ')}>
      {/* The asterisk comes from CSS (Field.module.css), so it is not part of the field's name. */}
      <label
        htmlFor={id}
        className={[styles.label, required && styles.required].filter(Boolean).join(' ')}
      >
        {label}
      </label>
      <div className={styles.box}>{children}</div>
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

interface CommonProps {
  label: string;
  error?: string;
  required?: boolean;
}

function a11y(id: string, error: string | undefined, required: boolean | undefined) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
    'aria-required': required || undefined,
  };
}

type TextFieldProps = CommonProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'required'> & {ref?: Ref<HTMLInputElement>};

/** A text input. With `type="password"`, an eye button shows and hides the value. */
export function TextField({label, error, required, type = 'text', ...props}: TextFieldProps) {
  const {t} = useTranslation();
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';

  return (
    <FieldFrame id={id} label={label} required={required} error={error}>
      <input
        {...props}
        {...a11y(id, error, required)}
        type={isPassword && revealed ? 'text' : type}
        className={styles.control}
      />
      {isPassword && (
        <IconButton
          icon={revealed ? 'hide' : 'show'}
          label={t(revealed ? 'field.hidePassword' : 'field.showPassword')}
          onClick={() => setRevealed(!revealed)}
          className={styles.reveal}
        />
      )}
    </FieldFrame>
  );
}

type TextAreaProps = CommonProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'required'> & {
    ref?: Ref<HTMLTextAreaElement>;
  };

export function TextArea({label, error, required, ...props}: TextAreaProps) {
  const id = useId();

  return (
    <FieldFrame id={id} label={label} required={required} error={error}>
      <textarea
        {...props}
        {...a11y(id, error, required)}
        className={`${styles.control} ${styles.multiline}`}
      />
    </FieldFrame>
  );
}
