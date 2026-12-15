import type {ReactNode} from 'react';
import styles from './Alert.module.css';

/** A message about the whole page or form. `error` is announced as soon as it appears. */
export function Alert({tone = 'error', children}: {tone?: 'error' | 'info'; children: ReactNode}) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`${styles.alert} ${styles[tone]}`}>
      {children}
    </div>
  );
}
