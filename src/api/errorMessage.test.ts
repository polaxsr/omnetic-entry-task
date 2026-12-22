import i18n from '../i18n/i18n';
import {errorMessage} from './errorMessage';

const t = i18n.t.bind(i18n);
const failure = (status: number | null, message: string | null) => ({
  status,
  message,
  fieldErrors: {},
});

describe('errorMessage', () => {
  it('says the API cannot be reached when no response arrived', () => {
    expect(errorMessage(failure(null, null), t)).toBe(t('error.network'));
  });

  it('uses the server’s own message when it sent one', () => {
    expect(errorMessage(failure(429, 'Too many attempts. Try again in a minute.'), t)).toBe(
      'Too many attempts. Try again in a minute.'
    );
  });

  it('falls back to a generic message', () => {
    expect(errorMessage(failure(502, null), t)).toBe(t('error.unexpected'));
    expect(errorMessage(null, t)).toBe(t('error.unexpected'));
  });
});
