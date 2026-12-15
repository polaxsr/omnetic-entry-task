import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {AppRoutes} from './AppRoutes';
import {SessionGate} from './routes/SessionGate';

function App() {
  const {i18n, t} = useTranslation();

  return (
    <>
      {/* No title here: each page sets the whole title with PageTitle; index.html has the default. */}
      <Helmet htmlAttributes={{lang: i18n.language}}>
        <meta name="description" content={t('app.description')} />
      </Helmet>

      <SessionGate>
        <AppRoutes />
      </SessionGate>
    </>
  );
}

export default App;
