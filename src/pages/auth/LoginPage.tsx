import {useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useLoginMutation} from '../../api/api';
import {PageTitle} from '../../components/PageTitle';
import {AuthLayout} from '../../layouts/AuthLayout';
import {CredentialsForm} from './CredentialsForm';

export function LoginPage() {
  const {t} = useTranslation();
  const [login, {isLoading}] = useLoginMutation();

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
      <CredentialsForm
        mode="login"
        busy={isLoading}
        submit={(credentials) => login(credentials).unwrap()}
      />
    </AuthLayout>
  );
}
