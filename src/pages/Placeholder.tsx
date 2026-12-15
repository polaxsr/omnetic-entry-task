import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';

/** Stands in for a screen until phase 6 builds it from the prototype. */
export function Placeholder({titleKey}: {titleKey: string}) {
  const {t} = useTranslation();

  return (
    <main>
      <Helmet title={t(titleKey)} />
      <h1>{t(titleKey)}</h1>
    </main>
  );
}
