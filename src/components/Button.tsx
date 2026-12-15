import type {ButtonHTMLAttributes, Ref} from 'react';
import {Icon, type IconName} from './Icon';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  variant?: 'primary' | 'ghost' | 'danger';
  /** Full width, as on the login form. */
  block?: boolean;
  /** Full width on phones only, as the prototype's form actions. */
  stretchOnMobile?: boolean;
  /** Shown after the label, as the prototype's arrows and plus. */
  icon?: IconName;
  /**
   * A request is running. The button ignores clicks and says it is unavailable, but stays
   * focusable: a natively disabled button would drop keyboard focus to the page.
   */
  busy?: boolean;
}

export function Button({
  variant = 'primary',
  block = false,
  stretchOnMobile = false,
  icon,
  busy = false,
  type = 'button',
  className,
  children,
  disabled,
  onClick,
  ...props
}: ButtonProps) {
  const classes = [
    styles.button,
    styles[variant],
    block && styles.block,
    stretchOnMobile && styles.stretchOnMobile,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      {...props}
      type={type}
      className={classes}
      disabled={disabled}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={(event) => {
        if (busy) {
          // Also stops the form submission a submit button would start.
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {children}
      {icon && <Icon name={icon} />}
    </button>
  );
}
