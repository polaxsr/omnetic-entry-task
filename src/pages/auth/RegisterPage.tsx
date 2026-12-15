import {useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useRegisterMutation} from '../../api/api';
import {PageTitle} from '../../components/PageTitle';
import {AuthLayout} from '../../layouts/AuthLayout';
import {CredentialsForm} from './CredentialsForm';

export function RegisterPage() {
  const {t} = useTranslation();
  const [register, {isLoading}] = useRegisterMutation();

  return (
    <AuthLayout
      title={t('register.title')}
      intro={t('register.intro')}
      footer={
        <>
          {t('register.haveAccount')} <Link to="/login">{t('register.toLogin')}</Link>
        </>
      }
    >
      <PageTitle page={t('page.register')} />
      <CredentialsForm
        mode="register"
        busy={isLoading}
        submit={(credentials) => register(credentials).unwrap()}
      />
    </AuthLayout>
  );
}
