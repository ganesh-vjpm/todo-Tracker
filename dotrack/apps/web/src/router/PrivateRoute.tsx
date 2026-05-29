import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store';

export default function PrivateRoute() {
  const token = useAppSelector((s) => s.auth.accessToken);
  const user = useAppSelector((s) => s.auth.user);
  const location = useLocation();

  if (!token) return <Navigate to="/login" replace />;

  // Redirect to onboarding if not completed, unless already there
  const onboardingDone = (user as (typeof user & { onboarding_completed?: boolean }) | null)?.onboarding_completed ?? true;
  if (!onboardingDone && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
