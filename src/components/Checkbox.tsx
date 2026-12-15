import {Icon} from './Icon';
import styles from './Checkbox.module.css';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The accessible name, such as "Complete Write the report". */
  label: string;
  disabled?: boolean;
}

/**
 * The prototype's round checkbox. A real checkbox input underneath, so keyboard, screen readers
 * and forms work as usual; the circle is drawn next to it.
 */
export function Checkbox({checked, onChange, label, disabled}: CheckboxProps) {
  return (
    <span className={styles.wrap} onClick={(event) => event.stopPropagation()}>
      <input
        type="checkbox"
        className={styles.input}
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.box} aria-hidden="true">
        {checked && <Icon name="check" />}
      </span>
    </span>
  );
}
