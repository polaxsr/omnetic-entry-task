import type {ButtonHTMLAttributes} from 'react';
import {Icon, type IconName} from './Icon';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger';
  /** Full width, as on the login form. */
  block?: boolean;
  /** Shown after the label, as the prototype's arrows and plus. */
  icon?: IconName;
  /** A request is running: the button is disabled and says so to assistive technology. */
  busy?: boolean;
}

export function Button({
  variant = 'primary',
  block = false,
  icon,
  busy = false,
  type = 'button',
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const classes = [styles.button, styles[variant], block && styles.block, className]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      {...props}
      type={type}
      className={classes}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {children}
      {icon && <Icon name={icon} />}
    </button>
  );
}
