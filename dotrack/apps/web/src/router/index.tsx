import { Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './PrivateRoute';
import AppLayout from '../components/layout/AppLayout';
import Dashboard from '../pages/Dashboard';
import MyTodos from '../pages/MyTodos';
import TodoDetail from '../pages/TodoDetail';
import Analytics from '../pages/Analytics';
import History from '../pages/History';
import Settings from '../pages/Settings';
import Login from '../pages/Auth/Login';
import Signup from '../pages/Auth/Signup';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import ResetPassword from '../pages/Auth/ResetPassword';
import Onboarding from '../pages/Onboarding';
import Pricing from '../pages/Pricing';
import Search from '../pages/Search';
import WeeklyReview from '../pages/WeeklyReview';

function WithLayout({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Onboarding — no sidebar */}
      <Route element={<PrivateRoute />}>
        <Route path="/onboarding" element={<Onboarding />} />
      </Route>

      {/* Private — with sidebar */}
      <Route element={<PrivateRoute />}>
        <Route path="/" element={<WithLayout><Dashboard /></WithLayout>} />
        <Route path="/todos" element={<WithLayout><MyTodos /></WithLayout>} />
        <Route path="/todos/:id" element={<WithLayout><TodoDetail /></WithLayout>} />
        <Route path="/analytics" element={<WithLayout><Analytics /></WithLayout>} />
        <Route path="/history" element={<WithLayout><History /></WithLayout>} />
        <Route path="/settings" element={<WithLayout><Settings /></WithLayout>} />
        <Route path="/search" element={<WithLayout><Search /></WithLayout>} />
        <Route path="/weekly-review" element={<WithLayout><WeeklyReview /></WithLayout>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
