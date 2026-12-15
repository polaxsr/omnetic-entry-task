import type {ButtonHTMLAttributes} from 'react';
import {Icon, type IconName} from './Icon';
import styles from './IconButton.module.css';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  /** The accessible name: the button shows only the icon. */
  label: string;
  /** `round`: the grey circle of the back button. */
  shape?: 'plain' | 'round';
}

export function IconButton({icon, label, shape = 'plain', className, ...props}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={[styles.button, styles[shape], className].filter(Boolean).join(' ')}
    >
      <Icon name={icon} />
    </button>
  );
}
