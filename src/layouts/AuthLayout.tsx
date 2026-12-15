import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import wordmark from '../assets/wordmark.svg';
import {Card} from '../components/Card';
import styles from './Layout.module.css';

interface AuthLayoutProps {
  title: string;
  intro: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Login and register: logo, a narrow card with the form, and a link to the other page. */
export function AuthLayout({title, intro, children, footer}: AuthLayoutProps) {
  const {t} = useTranslation();

  return (
    <main className={`${styles.page} ${styles.narrow}`}>
      <div className={styles.logo}>
        <img src={wordmark} alt={t('app.title')} />
      </div>
      <Card>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.intro}>{intro}</p>
        {children}
        <p className={styles.footer}>{footer}</p>
      </Card>
    </main>
  );
}
