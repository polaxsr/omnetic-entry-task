import type {TFunction} from 'i18next';
import type {ApiError} from '../api/apiError';

/**
 * The sentence to show for a failed request that has no field to point at: "no connection" when
 * no response arrived, else the server's own message (Problem Details `detail` or `title`), else
 * a generic one.
 */
export function errorMessage(error: ApiError | null, t: TFunction): string {
  if (error?.status === null) {
    return t('error.network');
  }
  return error?.message ?? t('error.unexpected');
}
