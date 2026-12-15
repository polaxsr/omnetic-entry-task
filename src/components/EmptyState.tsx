import flower from '../assets/empty-flower.svg';
import styles from './EmptyState.module.css';

export function EmptyState({title, text}: {title: string; text: string}) {
  return (
    <div className={styles.empty}>
      <img src={flower} alt="" className={styles.image} />
      <strong className={styles.title}>{title}</strong>
      <span className={styles.text}>{text}</span>
    </div>
  );
}
