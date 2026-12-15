import {AppRoutes} from './AppRoutes';
import {SessionGate} from './routes/SessionGate';

/**
 * The page's description and default title are in index.html; each page sets its own title with
 * PageTitle, and i18n.ts keeps <html lang> in step with the language.
 */
function App() {
  return (
    <SessionGate>
      <AppRoutes />
    </SessionGate>
  );
}

export default App;
