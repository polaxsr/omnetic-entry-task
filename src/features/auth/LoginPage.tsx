import {useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useLoginMutation} from '../../api/api';
import {Alert} from '../../components/Alert';
import {PageTitle} from '../../components/PageTitle';
import {AuthLayout} from '../../layouts/AuthLayout';
import {selectAnonymousReason} from '../../store/authSlice';
import {useAppSelector} from '../../store/store';
import {CredentialsForm} from './CredentialsForm';

export function LoginPage() {
  const {t} = useTranslation();
  const [login, {isLoading}] = useLoginMutation();
  const sessionEnded = useAppSelector(selectAnonymousReason) === 'sessionEnded';

  return (
    <AuthLayout
      title={t('login.title')}
      intro={t('login.intro')}
      footer={
        <>
          {t('login.noAccount')} <Link to="/register">{t('login.toRegister')}</Link>
        </>
      }
    >
      <PageTitle page={t('page.login')} />
      {sessionEnded && <Alert tone="info">{t('login.sessionEnded')}</Alert>}
      <CredentialsForm
        mode="login"
        busy={isLoading}
        submit={(credentials) => login(credentials).unwrap()}
      />
    </AuthLayout>
  );
}
