import {Outlet} from 'react-router';
import {TopBar} from '../components/TopBar';
import {useAppSelector} from '../store/store';
import {selectUser} from '../store/authSlice';
import styles from './Layout.module.css';

/** Pages of a logged-in user: the top bar above a centred column. */
export function AppLayout() {
  const username = useAppSelector(selectUser)?.username;
  return (
    <div className={styles.page}>
      <TopBar />
      <main>
        {/* A new user gets fresh pages: no draft or error of the previous one. */}
        <Outlet key={username} />
      </main>
    </div>
  );
}
