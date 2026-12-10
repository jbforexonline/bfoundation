import ChangePassword from '../components/ChangePassword';
import '../components/dashboard/DashboardPage.scss';

export default function PasswordPage() {
  return (
    <div className="dash-page">
      <div className="dash-page__header">
        <div>
          <h1 className="dash-page__title">Password</h1>
          <p className="dash-page__subtitle">Change the password you use to log in.</p>
        </div>
      </div>
      <ChangePassword />
    </div>
  );
}
