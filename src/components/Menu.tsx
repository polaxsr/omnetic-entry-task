import {useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode} from 'react';
import {Icon} from './Icon';
import styles from './Menu.module.css';

export interface MenuItem {
  label: string;
  onSelect: () => void;
  tone?: 'danger';
}

interface MenuProps {
  /** The accessible name of the button, such as "Actions for ZEN00001". */
  label: string;
  items: MenuItem[];
  /** What the button shows; the three dots by default. */
  children?: ReactNode;
  className?: string;
}

/**
 * A button that opens a list of actions (WAI-ARIA menu button). Opening moves focus to the first
 * action; arrows, Home and End move between them; Escape or Tab closes it, as does a click
 * anywhere else. Clicks inside never reach the row around it, which opens the task.
 */
export function Menu({label, items, children, className}: MenuProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const actions = useRef<(HTMLButtonElement | null)[]>([]);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) {
      trigger.current?.focus();
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    actions.current[0]?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = actions.current.indexOf(document.activeElement as HTMLButtonElement);
    const focusAt = (index: number) =>
      actions.current[(index + items.length) % items.length]?.focus();

    switch (event.key) {
      case 'ArrowDown':
        focusAt(current + 1);
        break;
      case 'ArrowUp':
        focusAt(current - 1);
        break;
      case 'Home':
        focusAt(0);
        break;
      case 'End':
        focusAt(items.length - 1);
        break;
      case 'Escape':
        close(true);
        break;
      case 'Tab':
        setOpen(false);
        event.stopPropagation();
        return;
      default:
        return;
    }
    // Handled here: a task row around the menu must not open or close on these keys.
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      ref={root}
      className={[styles.root, className].filter(Boolean).join(' ')}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        ref={trigger}
        type="button"
        className={children ? styles.custom : styles.dots}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          // Enter and Space press this button; they must not also open the row around it.
          if (event.key === 'Enter' || event.key === ' ') {
            event.stopPropagation();
          }
        }}
      >
        {children ?? <Icon name="more" />}
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className={styles.menu}
          onKeyDown={onKeyDown}
        >
          {items.map((item, index) => (
            <button
              key={item.label}
              ref={(element) => {
                actions.current[index] = element;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={[styles.item, item.tone === 'danger' && styles.danger]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                close(true);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
