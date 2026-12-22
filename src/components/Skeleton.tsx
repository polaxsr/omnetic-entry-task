import styles from './Skeleton.module.css';

/**
 * Grey rows in the shape of task rows while data loads. Screen readers hear the label only.
 */
export function Skeleton({label, rows}: {label: string; rows: number}) {
  return (
    <div role="status">
      <span className={styles.label}>{label}</span>
      {Array.from({length: rows}, (_, index) => (
        <div key={index} className={styles.row} data-skeleton-row aria-hidden="true">
          <span className={styles.box} />
          <span className={styles.lines}>
            <span className={styles.line} />
            <span className={styles.line} />
          </span>
        </div>
      ))}
    </div>
  );
}
