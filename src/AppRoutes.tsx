import {Navigate, Route, Routes} from 'react-router';
import {Placeholder} from './pages/Placeholder';
import {PublicOnly} from './routes/PublicOnly';
import {RequireAuth} from './routes/RequireAuth';

/** The screens of prototype/index.html. Tasks are addressed by their key, as in the API. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<Placeholder titleKey="page.login" />} />
        <Route path="/register" element={<Placeholder titleKey="page.register" />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route index element={<Placeholder titleKey="page.tasks" />} />
        <Route path="/tasks/new" element={<Placeholder titleKey="page.newTask" />} />
        <Route path="/tasks/:key" element={<Placeholder titleKey="page.task" />} />
        <Route path="/tasks/:key/edit" element={<Placeholder titleKey="page.editTask" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
