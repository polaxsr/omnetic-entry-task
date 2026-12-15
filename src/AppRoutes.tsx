import {Navigate, Route, Routes} from 'react-router';
import {AppLayout} from './layouts/AppLayout';
import {LoginPage} from './pages/auth/LoginPage';
import {RegisterPage} from './pages/auth/RegisterPage';
import {Placeholder} from './pages/Placeholder';
import {PublicOnly} from './routes/PublicOnly';
import {RequireAuth} from './routes/RequireAuth';

/** The screens of prototype/index.html. Tasks are addressed by their key, as in the API. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Placeholder titleKey="page.tasks" />} />
          <Route path="/tasks/new" element={<Placeholder titleKey="page.newTask" />} />
          <Route path="/tasks/:key" element={<Placeholder titleKey="page.task" />} />
          <Route path="/tasks/:key/edit" element={<Placeholder titleKey="page.editTask" />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
