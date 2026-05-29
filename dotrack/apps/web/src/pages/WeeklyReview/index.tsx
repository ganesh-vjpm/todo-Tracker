import { useEffect, useState } from 'react';
import api from '../../services/api';
import { MOOD_OPTIONS } from '@dotrack/shared';

interface WeekSummary {
  week_start: string; week_end: string;
  total_checkins: number; total_points: number; target_points: number; completion_pct: number;
  best_day: string | null; worst_day: string | null;
  mood_trend: Record<string, number>;
  streaks: Array<{ title: string; current_streak: number; longest_streak: number }>;
  skipped_days: number; missed_days: number;
}

function fmt(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function WeeklyReview() {
  const [summary, setSummary] = useState<WeekSummary | null>(null);
  const [history, setHistory] = useState<Array<{ week_start_date: string; summary_json: WeekSummary }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/weekly-reviews/current'),
      api.get('/weekly-reviews'),
    ]).then(([cur, hist]) => {
      setSummary(cur.data.data);
      setHistory(hist.data.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40, color: '#9ca3af', textAlign: 'center' }}>Loading weekly review…</div>;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.title}>Weekly Review</h1>
          {summary && <p style={s.sub}>{fmt(summary.week_start)} – {fmt(summary.week_end)}</p>}
        </div>
      </div>

      {summary && (
        <>
          {/* Stats row */}
          <div style={s.statsGrid}>
            {[
              { label: 'Check-ins', value: summary.total_checkins, color: '#4f46e5' },
              { label: 'Points earned', value: summary.total_points, color: '#8b5cf6' },
              { label: 'Target points', value: summary.target_points, color: '#9ca3af' },
              { label: 'Completion', value: `${summary.completion_pct}%`, color: summary.completion_pct >= 70 ? '#10b981' : '#ef4444' },
              { label: 'Skipped', value: summary.skipped_days, color: '#f59e0b' },
              { label: 'Missed', value: summary.missed_days, color: '#ef4444' },
            ].map((s2) => (
              <div key={s2.label} style={s.statCard}>
                <span style={{ ...s.statVal, color: s2.color }}>{s2.value}</span>
                <span style={s.statLabel}>{s2.label}</span>
              </div>
            ))}
          </div>

          {/* Completion bar */}
          <div style={s.section}>
            <h3 style={s.sectionTitle}>Weekly completion</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#6b7280', marginBottom: 6 }}>
              <span>{summary.total_points} / {summary.target_points} points</span>
              <span style={{ fontWeight: 700, color: summary.completion_pct >= 70 ? '#10b981' : '#f59e0b' }}>
                {summary.completion_pct}%
              </span>
            </div>
            <div style={s.barBg}>
              <div style={{ ...s.barFill, width: `${summary.completion_pct}%`, background: summary.completion_pct >= 70 ? '#10b981' : '#f59e0b' }} />
            </div>
            {summary.completion_pct < 70 && (
              <p style={s.hint}>You're below 70% this week. Consider reviewing your goals or adjusting your daily targets.</p>
            )}
          </div>

          {/* Best / worst day */}
          {(summary.best_day || summary.worst_day) && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Notable days</h3>
              <div style={{ display: 'flex', gap: 12 }}>
                {summary.best_day && (
                  <div style={{ ...s.dayCard, borderColor: '#bbf7d0' }}>
                    <span style={{ fontSize: 20 }}>🏆</span>
                    <div>
                      <strong style={{ fontSize: 13 }}>Best day</strong>
                      <p style={s.dayDate}>{fmt(summary.best_day)}</p>
                    </div>
                  </div>
                )}
                {summary.worst_day && (
                  <div style={{ ...s.dayCard, borderColor: '#fecaca' }}>
                    <span style={{ fontSize: 20 }}>📉</span>
                    <div>
                      <strong style={{ fontSize: 13 }}>Worst day</strong>
                      <p style={s.dayDate}>{fmt(summary.worst_day)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mood trend */}
          {Object.keys(summary.mood_trend).length > 0 && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Mood this week</h3>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {(Object.entries(summary.mood_trend) as [keyof typeof MOOD_OPTIONS, number][])
                  .sort((a, b) => b[1] - a[1])
                  .map(([mood, count]) => (
                    <div key={mood} style={s.moodCard}>
                      <span style={{ fontSize: 24 }}>{MOOD_OPTIONS[mood]?.emoji}</span>
                      <span style={{ fontWeight: 700, fontSize: 16 }}>{count}</span>
                      <span style={{ fontSize: 11, color: '#9ca3af' }}>{MOOD_OPTIONS[mood]?.label}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Streaks */}
          {summary.streaks.length > 0 && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Habit streaks</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {summary.streaks.map((streak, i) => (
                  <div key={i} style={s.streakRow}>
                    <span style={{ fontSize: 14, color: '#1a1a2e', flex: 1 }}>{streak.title}</span>
                    <span style={s.streakBadge}>🔥 {streak.current_streak} day streak</span>
                    <span style={{ fontSize: 12, color: '#9ca3af' }}>Best: {streak.longest_streak}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Plan next week prompt */}
          <div style={s.nextWeekPrompt}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px', color: '#1a1a2e' }}>Plan next week</h3>
            <p style={{ fontSize: 13, color: '#6b7280', margin: '0 0 14px' }}>
              Review your active todos and make sure each has a day plan for next week.
            </p>
            <a href="/todos" style={s.planBtn}>Go to My Todos →</a>
          </div>
        </>
      )}

      {/* Past reviews */}
      {history.length > 0 && (
        <div style={s.section}>
          <h3 style={s.sectionTitle}>Past reviews</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {history.map((rev) => {
              const sum = rev.summary_json;
              return (
                <div key={rev.week_start_date} style={s.histRow}>
                  <span style={{ fontSize: 13, color: '#374151' }}>
                    {fmt(rev.week_start_date)}
                  </span>
                  <span style={{ fontSize: 13, color: '#6b7280' }}>{sum.total_points} pts</span>
                  <span style={{ ...s.pctBadge, background: sum.completion_pct >= 70 ? '#d1fae5' : '#fee2e2', color: sum.completion_pct >= 70 ? '#065f46' : '#991b1b' }}>
                    {sum.completion_pct}%
                  </span>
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
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  title: { fontSize: 24, fontWeight: 700, color: '#1a1a2e', margin: '0 0 2px' },
  sub: { fontSize: 14, color: '#9ca3af', margin: 0 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10, marginBottom: 20 },
  statCard: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '14px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 },
  statVal: { fontSize: 22, fontWeight: 700 },
  statLabel: { fontSize: 11, color: '#9ca3af', textAlign: 'center' },
  section: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '16px', marginBottom: 14 },
  sectionTitle: { fontSize: 14, fontWeight: 700, color: '#374151', margin: '0 0 12px' },
  barBg: { background: '#f3f4f6', borderRadius: 8, height: 10, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 8, transition: 'width .4s' },
  hint: { fontSize: 12, color: '#d97706', marginTop: 6 },
  dayCard: { flex: 1, background: '#fff', border: '1.5px solid', borderRadius: 10, padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'center' },
  dayDate: { fontSize: 12, color: '#6b7280', margin: '2px 0 0' },
  moodCard: { background: '#f9fafb', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '10px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 },
  streakRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid #f9fafb' },
  streakBadge: { fontSize: 12, background: '#fff7ed', color: '#c2410c', borderRadius: 20, padding: '2px 8px', fontWeight: 600 },
  nextWeekPrompt: { background: '#eef2ff', border: '1.5px solid #c7d2fe', borderRadius: 12, padding: '16px', marginBottom: 14 },
  planBtn: { padding: '9px 18px', background: '#4f46e5', color: '#fff', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600 },
  histRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: '#f9fafb', borderRadius: 8 },
  pctBadge: { fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 20, marginLeft: 'auto' },
};
