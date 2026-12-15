import {render} from '@testing-library/react';
import '../i18n/i18n';
import {PageTitle} from './PageTitle';

describe('PageTitle', () => {
  it('names the page and the app in the tab', () => {
    render(<PageTitle page="Log in" />);
    expect(document.title).toBe('Log in - Zentask');
  });

  it('sets the page language to the one the text is in, not the browser’s', async () => {
    const i18n = (await import('../i18n/i18n')).default;
    await i18n.changeLanguage('ru-RU');
    expect(document.documentElement.lang).toBe('en');
  });
});
