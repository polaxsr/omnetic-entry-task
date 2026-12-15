import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';

/**
 * The browser tab title, "Log in - Zentask". Built here rather than with Helmet's titleTemplate,
 * which applied in Jest but not in the browser (react-helmet-async 2.0.5 with React 19).
 */
export function PageTitle({page}: {page: string}) {
  const {t} = useTranslation();
  return <Helmet title={t('page.title', {page})} />;
}
