import {useTranslation} from 'react-i18next';

/**
 * The browser tab title, "Log in - Zentask". React 19 moves a <title> rendered anywhere into
 * <head>; render one per page.
 */
export function PageTitle({page}: {page: string}) {
  const {t} = useTranslation();
  return <title>{t('page.title', {page})}</title>;
}
