import {Outlet} from 'react-router';
import {TopBar} from '../components/TopBar';
import styles from './Layout.module.css';

/** Pages of a logged-in user: the top bar above a centred column. */
export function AppLayout() {
  return (
    <div className={styles.page}>
      <TopBar />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
