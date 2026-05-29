import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAppDispatch, useAppSelector } from '../../store';
import { setCredentials } from '../../store/slices/authSlice';
import WelcomeStep from './WelcomeStep';
import TimezoneStep from './TimezoneStep';
import GoalTypeStep from './GoalTypeStep';
import NotificationStep from './NotificationStep';
import PlanStep from './PlanStep';
import HowItWorksStep from './HowItWorksStep';
import type { GoalType } from '@dotrack/shared';

type Step = 'welcome' | 'how_it_works' | 'timezone' | 'goal_type' | 'notifications' | 'plan';
const STEPS: Step[] = ['welcome', 'how_it_works', 'timezone', 'goal_type', 'notifications', 'plan'];

export default function Onboarding() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const [step, setStep] = useState<Step>('welcome');
  const [timezone, setTimezone] = useState(user?.timezone ?? 'UTC');
  const [saving, setSaving] = useState(false);

  function next() {
    const idx = STEPS.indexOf(step);
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1]);
  }

  async function finish(notifPrefs: Record<string, unknown>) {
    setStep('plan');
    // Save prefs immediately on notifications step — plan is next
    setSaving(true);
    try {
      await api.patch('/users/me', { timezone });
      await api.patch('/notifications/settings', { ...notifPrefs, emailEnabled: true, pushEnabled: true });
    } catch { /* continue */ } finally { setSaving(false); }
  }

  async function choosePlan(plan: 'free' | 'trial') {
    setSaving(true);
    try {
      if (plan === 'trial') {
        await api.post('/subscription/trial').catch(() => {});
      }
      const { data } = await api.patch('/users/me', { onboarding_completed: true });
      if (user) {
        dispatch(setCredentials({
          user: { ...user, ...data.data },
          accessToken: localStorage.getItem('accessToken') ?? '',
          refreshToken: localStorage.getItem('refreshToken') ?? '',
        }));
      }
      navigate('/', { replace: true });
    } catch (err) {
      console.error('Onboarding save error', err);
      navigate('/', { replace: true });
    } finally { setSaving(false); }
  }

  const stepIndex = STEPS.indexOf(step);

  return (
    <div style={s.page}>
      <div style={s.card}>
        {/* Progress dots */}
        <div style={s.dots}>
          {STEPS.map((_, i) => (
            <div key={i} style={{ ...s.dot, ...(i <= stepIndex ? s.dotActive : {}) }} />
          ))}
        </div>

        {step === 'welcome' && (
          <WelcomeStep name={user?.name ?? ''} onNext={next} />
        )}
        {step === 'how_it_works' && (
          /* ONB-07/08: explains progress points + actual vs expected */
          <HowItWorksStep onNext={next} />
        )}
        {step === 'timezone' && (
          <TimezoneStep initial={timezone} onNext={(tz) => { setTimezone(tz); next(); }} />
        )}
        {step === 'goal_type' && (
          <GoalTypeStep onNext={(_gt: GoalType) => next()} />
        )}
        {step === 'notifications' && (
          <NotificationStep onNext={finish} />
        )}
        {step === 'plan' && (
          /* ONB-06: choose Free or start Pro trial */
          <PlanStep onNext={choosePlan} />
        )}

        {saving && <div style={s.saving}>Saving your preferences…</div>}

        {/* Skip link — ONB-04 */}
        {step !== 'plan' && (
          <button style={s.skipBtn} onClick={() => choosePlan('free')}>
            Skip setup
          </button>
        )}
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f6fa' },
  card: { background: '#fff', borderRadius: 20, padding: '40px 36px', width: 480, maxWidth: '95vw', boxShadow: '0 4px 24px rgba(0,0,0,0.1)' },
  dots: { display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 28 },
  dot: { width: 8, height: 8, borderRadius: '50%', background: '#e5e7eb' },
  dotActive: { background: '#4f46e5' },
  saving: { textAlign: 'center', color: '#6b7280', fontSize: 13, marginTop: 16 },
  skipBtn: { display: 'block', margin: '16px auto 0', background: 'none', border: 'none', color: '#9ca3af', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' },
};
