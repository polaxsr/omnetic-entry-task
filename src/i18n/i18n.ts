import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import {initReactI18next} from 'react-i18next';

import enTranslations from './en.json';

// The page's language, for screen readers and hyphenation. Registered before init, which
// already announces the detected language.
i18n.on('languageChanged', (language) => {
  // The language the text is shown in: the detector may report the browser's (say ru-RU) while
  // only English strings exist.
  document.documentElement.lang = i18n.resolvedLanguage ?? language;
});

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    defaultNS: 'translation',
    resources: {
      en: {
        translation: enTranslations,
      },
    },
    debug: false,
    keySeparator: false,
    interpolation: {
      escapeValue: false,
      formatSeparator: ',',
    },
    react: {
      useSuspense: true,
    },
  })
  .catch((ex) => {
    throw new Error(ex);
  });

export default i18n;
