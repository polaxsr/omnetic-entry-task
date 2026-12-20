import {Navigate, Route, Routes} from 'react-router';
import {AppLayout} from './layouts/AppLayout';
import {LoginPage} from './features/auth/LoginPage';
import {RegisterPage} from './features/auth/RegisterPage';
import {TaskDetailPage} from './features/tasks/TaskDetailPage';
import {TaskFormPage} from './features/tasks/TaskFormPage';
import {TaskListPage} from './features/tasks/TaskListPage';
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
          <Route index element={<TaskListPage />} />
          <Route path="/tasks/new" element={<TaskFormPage />} />
          <Route path="/tasks/:key" element={<TaskDetailPage />} />
          <Route path="/tasks/:key/edit" element={<TaskFormPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
