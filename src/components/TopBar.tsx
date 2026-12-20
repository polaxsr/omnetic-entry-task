import {useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useLogoutMutation} from '../api/api';
import wordmark from '../assets/wordmark.svg';
import {useAppSelector} from '../store/store';
import {selectUser} from '../store/authSlice';
import {Menu} from './Menu';
import styles from './TopBar.module.css';

/** Two letters for the avatar: "Anette" → "AN", "anette.black" → "AB". */
export function initials(username: string): string {
  const parts = username.split(/[._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : username.slice(0, 2);
  return letters.toUpperCase();
}

/**
 * Logo and the logged-in user. The prototype has no way to log out; the user's name opens a
 * menu with Log out. Afterwards the auth state sends the user to the login page by itself.
 */
export function TopBar() {
  const {t} = useTranslation();
  const user = useAppSelector(selectUser);
  const [logout, {isError}] = useLogoutMutation();

  return (
    <header className={styles.bar}>
      <Link to="/" className={styles.logo}>
        <img src={wordmark} alt={t('app.title')} />
      </Link>
      {user && (
        <div className={styles.user}>
          {isError && (
            <span role="alert" className={styles.error}>
              {t('logout.failed')}
            </span>
          )}
          <Menu
            label={t('user.menu', {username: user.username})}
            items={[{label: t('logout.action'), onSelect: () => void logout()}]}
          >
            <span className={styles.who}>
              <span className={styles.avatar} aria-hidden="true">
                {initials(user.username)}
              </span>
              {user.username}
            </span>
          </Menu>
        </div>
      )}
    </header>
  );
}
