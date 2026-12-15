import {useTranslation} from 'react-i18next';
import {PageTitle} from '../components/PageTitle';

/** Stands in for a screen until phase 6 builds it from the prototype. */
export function Placeholder({titleKey}: {titleKey: string}) {
  const {t} = useTranslation();

  return (
    <div>
      <PageTitle page={t(titleKey)} />
      <h1>{t(titleKey)}</h1>
    </div>
  );
}
