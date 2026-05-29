import { useEffect, useState } from 'react';
import api from '../../services/api';
import { MOOD_OPTIONS } from '@dotrack/shared';
import { useAppSelector } from '../../store';

interface Props { todoId: string; goalType?: string; }

interface CheckIn { date: string; progress_points: number; daily_status: string; actual_progress: number; state: string; }
interface Analytics { check_ins: CheckIn[]; completion_pct: number; total_points: number; }
interface Streak { current_streak: number; longest_streak: number; last_checkin_date?: string; }
interface SubTodo { id: string; name: string; priority: string; progress: number; status: string; }

// Simple SVG pie chart — PROG-07
function PieChart({ pct }: { pct: number }) {
  const r = 54;
  const cx = 64, cy = 64;
  const circumference = 2 * Math.PI * r;
  const filled = circumference * (pct / 100);
  return (
    <svg width={128} height={128} style={{ display: 'block', margin: '0 auto' }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3f4f6" strokeWidth={16} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#4f46e5" strokeWidth={16}
        strokeDasharray={`${filled} ${circumference}`}
        strokeDashoffset={circumference * 0.25}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray .4s' }}
      />
      <text x={cx} y={cy + 5} textAnchor="middle" fill="#1a1a2e" fontSize={18} fontWeight={700}>{pct}%</text>
    </svg>
  );
}

export default function ProgressView({ todoId, goalType }: Props) {
  const userPrefs = useAppSelector((s) => s.auth.user?.preferences);
  const defaultView = userPrefs?.defaultProgressView ?? 'percentage';
  const [viewMode, setViewMode] = useState<'percentage' | 'pie'>(defaultView);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [streak, setStreak] = useState<Streak | null>(null);
  const [subTodos, setSubTodos] = useState<SubTodo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/analytics/todo/${todoId}`),
      api.get(`/check-ins/todo/${todoId}`),
      api.get(`/sub-todos/todo/${todoId}`),
    ]).then(([analyticsRes, ciRes, subRes]) => {
      const analyticsData = analyticsRes.data.data;
      const checkInsRaw: CheckIn[] = ciRes.data.data;
      setSubTodos(subRes.data.data);

      // Compute analytics from check-ins
      const submitted = checkInsRaw.filter((c) => c.state === 'submitted');
      const totalPoints = submitted.reduce((a, c) => a + c.progress_points, 0);
      const maxPoints = submitted.length * 10;
      const completionPct = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;

      setAnalytics({
        check_ins: checkInsRaw,
        completion_pct: analyticsData.completion_pct ?? completionPct,
        total_points: analyticsData.total_points ?? totalPoints,
      });

      // STK-05/06: real streak from analytics response
      if (analyticsData.streak) {
        setStreak(analyticsData.streak);
      } else {
        // Derive from submitted checkins as fallback
        let cur = 0, longest = 0;
        const sorted = [...submitted].sort((a, b) => a.date.localeCompare(b.date));
        sorted.forEach(() => { cur++; longest = Math.max(longest, cur); });
        setStreak({ current_streak: cur, longest_streak: longest });
      }
    }).catch(console.error).finally(() => setLoading(false));
  }, [todoId]);

  if (loading) return <p style={{ color: '#9ca3af' }}>Loading…</p>;
  if (!analytics) return <p style={{ color: '#9ca3af' }}>No data yet.</p>;

  const submitted = analytics.check_ins.filter((c) => c.state === 'submitted');
  const missed = analytics.check_ins.filter((c) => c.state === 'missed').length;
  const skipped = analytics.check_ins.filter((c) => c.state === 'skipped').length;

  // PROG-04/05: sub-todo rollup (weighted)
  const WEIGHTS: Record<string, number> = { high: 0.5, medium: 0.3, low: 0.2 };
  const subRollup = subTodos.length > 0
    ? Math.round(subTodos.reduce((sum, s) => sum + s.progress * (WEIGHTS[s.priority] ?? 0.33), 0) /
        subTodos.reduce((sum, s) => sum + (WEIGHTS[s.priority] ?? 0.33), 0))
    : null;

  // FORE-02: forecast line — project completion at current average pace
  let forecastPct: number | null = null;
  let forecastWarning = false;
  if (submitted.length >= 3) {
    const avgPts = analytics.total_points / submitted.length;
    // Estimate how many more days needed to reach 100%
    const remainingPts = Math.max(0, (submitted.length * 10) - analytics.total_points);
    const daysNeeded = avgPts > 0 ? Math.ceil(remainingPts / avgPts) : 999;
    // forecast% = what completion will be at current pace with days remaining
    forecastPct = Math.min(100, Math.round(((submitted.length + daysNeeded) > 0
      ? analytics.total_points / ((submitted.length + daysNeeded) * 10) * 100
      : 0)));
    forecastWarning = forecastPct < 100;
    forecastPct = Math.round((submitted.length / (submitted.length + daysNeeded)) * 100);
  }

  // PROG-08: 0-point warning
  const allZero = submitted.length > 0 && submitted.every((c) => c.progress_points === 0);

  return (
    <div>
      {/* PROG-01/02: toggle percentage / pie */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={s.heading}>Progress</h3>
        <div style={s.toggleRow}>
          <button style={{ ...s.toggleBtn, ...(viewMode === 'percentage' ? s.toggleActive : {}) }}
            onClick={() => setViewMode('percentage')}>% Bar</button>
          <button style={{ ...s.toggleBtn, ...(viewMode === 'pie' ? s.toggleActive : {}) }}
            onClick={() => setViewMode('pie')}>Pie</button>
        </div>
      </div>

      {/* Progress display */}
      {viewMode === 'pie' ? (
        <div style={{ marginBottom: 20 }}>
          <PieChart pct={analytics.completion_pct} />
          <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 13, marginTop: 8 }}>
            {analytics.total_points} pts earned
          </p>
        </div>
      ) : (
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#6b7280', marginBottom: 6 }}>
            <span>Overall completion</span>
            <span style={{ fontWeight: 700, color: '#4f46e5' }}>{analytics.completion_pct}%</span>
          </div>
          {/* FORE-02: forecast line on bar */}
          <div style={{ position: 'relative', marginBottom: forecastPct !== null ? 18 : 0 }}>
            <div style={s.barBg}><div style={{ ...s.barFill, width: `${analytics.completion_pct}%` }} /></div>
            {forecastPct !== null && (
              <>
                {/* Forecast marker */}
                <div style={{ position: 'absolute', top: -2, left: `${forecastPct}%`, transform: 'translateX(-50%)', width: 2, height: 14, background: '#f59e0b', borderRadius: 1 }} />
                <div style={{ position: 'absolute', top: 14, left: `${forecastPct}%`, transform: 'translateX(-50%)', fontSize: 10, color: '#d97706', whiteSpace: 'nowrap' }}>
                  📈 {forecastPct}% forecast
                </div>
              </>
            )}
          </div>
          {/* FORE-03: warning if behind */}
          {forecastWarning && submitted.length >= 3 && (
            <p style={{ fontSize: 12, color: '#d97706', margin: '4px 0 0' }}>
              ⚠ At current pace you may miss your deadline. Consider increasing your daily effort.
            </p>
          )}
        </div>
      )}

      {/* PROG-08: 0-point warning */}
      {allZero && (
        <div style={s.warningBox}>
          ⚠ You've been scoring 0 points every day. Consider reviewing your goals or adjusting your plan.
        </div>
      )}

      {/* Stats cards */}
      <div style={s.statsGrid}>
        <div style={s.statCard}><span style={{ ...s.statVal, color: '#4f46e5' }}>{analytics.completion_pct}%</span><span style={s.statLabel}>Completion</span></div>
        <div style={s.statCard}><span style={{ ...s.statVal, color: '#8b5cf6' }}>{analytics.total_points}</span><span style={s.statLabel}>Total pts</span></div>
        <div style={s.statCard}><span style={{ ...s.statVal, color: '#10b981' }}>{submitted.length}</span><span style={s.statLabel}>Submitted</span></div>
        <div style={s.statCard}><span style={{ ...s.statVal, color: '#ef4444' }}>{missed}</span><span style={s.statLabel}>Missed</span></div>
        <div style={s.statCard}><span style={{ ...s.statVal, color: '#f59e0b' }}>{skipped}</span><span style={s.statLabel}>Skipped</span></div>
      </div>

      {/* PROG-04/05: Sub-todo rollup shown separately — STK-01: only habits */}
      {subRollup !== null && (
        <div style={s.rollupBox}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Sub-todo rollup (weighted)</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#059669' }}>{subRollup}%</span>
          </div>
          <div style={{ ...s.barBg, background: '#d1fae5' }}>
            <div style={{ ...s.barFill, width: `${subRollup}%`, background: '#10b981' }} />
          </div>
          <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>High=50% · Medium=30% · Low=20%</p>
        </div>
      )}

      {/* STK-01: Streaks for habits only */}
      {goalType === 'habit' && streak && (
        <div style={s.streakBox}>
          <div style={{ display: 'flex', gap: 20 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#c2410c' }}>🔥 {streak.current_streak}</div>
              <div style={{ fontSize: 12, color: '#9ca3af' }}>Current streak</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#4f46e5' }}>{streak.longest_streak}</div>
              <div style={{ fontSize: 12, color: '#9ca3af' }}>Longest streak</div>
            </div>
          </div>
        </div>
      )}

      {/* Daily bar chart — PROG-09 */}
      {submitted.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h4 style={s.subHeading}>Points per day (last {Math.min(submitted.length, 14)} days)</h4>
          <div style={s.chart}>
            {submitted.slice(-14).map((ci) => (
              <div key={ci.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <div style={{
                  width: 16, borderRadius: '3px 3px 0 0',
                  height: Math.max(4, (ci.progress_points / 10) * 60),
                  background: ci.progress_points >= 7 ? '#10b981' : ci.progress_points >= 4 ? '#4f46e5' : '#ef4444',
                }} />
                <span style={{ fontSize: 9, color: '#9ca3af', writingMode: 'vertical-rl' }}>{ci.date.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mood breakdown */}
      {submitted.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <h4 style={s.subHeading}>Mood breakdown</h4>
          <div style={s.moodRow}>
            {(Object.keys(MOOD_OPTIONS) as (keyof typeof MOOD_OPTIONS)[]).map((mood) => {
              const count = submitted.filter((c) => c.daily_status === mood).length;
              if (count === 0) return null;
              return (
                <div key={mood} style={s.moodCard}>
                  <span style={{ fontSize: 22 }}>{MOOD_OPTIONS[mood].emoji}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{count}</span>
                  <span style={{ fontSize: 11, color: '#9ca3af' }}>{MOOD_OPTIONS[mood].label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  heading: { fontSize: 16, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  toggleRow: { display: 'flex', gap: 4, background: '#f3f4f6', borderRadius: 8, padding: 3 },
  toggleBtn: { padding: '4px 12px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 12, borderRadius: 6, color: '#6b7280' },
  toggleActive: { background: '#fff', color: '#4f46e5', fontWeight: 700, boxShadow: '0 1px 4px rgba(0,0,0,0.1)' },
  barBg: { background: '#f3f4f6', borderRadius: 8, height: 10, overflow: 'hidden' },
  barFill: { background: '#4f46e5', height: '100%', borderRadius: 8, transition: 'width .3s' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 16 },
  statCard: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 },
  statVal: { fontSize: 20, fontWeight: 700 },
  statLabel: { fontSize: 10, color: '#9ca3af', textAlign: 'center' },
  warningBox: { background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#92400e', marginBottom: 14 },
  rollupBox: { background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 10, padding: '12px 14px', marginBottom: 14 },
  streakBox: { background: '#fff7ed', border: '1.5px solid #fed7aa', borderRadius: 10, padding: '14px 16px', marginBottom: 14 },
  subHeading: { fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 8px' },
  chart: { display: 'flex', gap: 4, alignItems: 'flex-end', height: 80, padding: '0 2px' },
  moodRow: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  moodCard: { background: '#f9fafb', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '10px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 },
};
