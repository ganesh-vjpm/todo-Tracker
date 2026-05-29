import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import type { OverallAnalytics, Todo } from '@dotrack/shared';
import { MOOD_OPTIONS, TODO_STATUS_LABELS } from '@dotrack/shared';

type MainTab = 'overview' | 'per-todo';

interface CheckIn { date: string; progress_points: number; daily_status: string; actual_progress: number; state: string; }
interface TodoAnalytics { check_ins: CheckIn[]; completion_pct: number; total_points: number; }

// Lightweight bar chart
function BarChart({ data }: { data: { label: string; value: number; color?: string }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 80 }}>
      {data.map((d) => (
        <div key={d.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
          <div style={{ width: '100%', background: d.color ?? '#4f46e5', borderRadius: '3px 3px 0 0', height: Math.max(4, (d.value / max) * 60), transition: 'height .2s' }} />
          <span style={{ fontSize: 9, color: '#9ca3af', marginTop: 3, textAlign: 'center' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// Completion line chart (SVG)
function LineChart({ data }: { data: { date: string; pct: number }[] }) {
  if (data.length < 2) return <p style={{ color: '#9ca3af', fontSize: 13 }}>Not enough data for trend.</p>;
  const W = 400, H = 80, pad = 8;
  const max = Math.max(...data.map((d) => d.pct), 100);
  const pts = data.map((d, i) => {
    const x = pad + (i / (data.length - 1)) * (W - pad * 2);
    const y = H - pad - (d.pct / max) * (H - pad * 2);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
      <polyline points={pts} fill="none" stroke="#4f46e5" strokeWidth={2} strokeLinejoin="round" />
      {data.map((d, i) => {
        const x = pad + (i / (data.length - 1)) * (W - pad * 2);
        const y = H - pad - (d.pct / max) * (H - pad * 2);
        return <circle key={d.date} cx={x} cy={y} r={3} fill="#4f46e5" />;
      })}
    </svg>
  );
}

export default function Analytics() {
  const [mainTab, setMainTab] = useState<MainTab>('overview');
  const [overall, setOverall] = useState<OverallAnalytics | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [selectedTodo, setSelectedTodo] = useState<string>('');
  const [todoAnalytics, setTodoAnalytics] = useState<TodoAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [todoLoading, setTodoLoading] = useState(false);
  // ANL-07: date range filter
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    Promise.all([api.get('/analytics'), api.get('/todos')])
      .then(([analyticsRes, todosRes]) => {
        setOverall(analyticsRes.data.data);
        setTodos(todosRes.data.data);
        if (todosRes.data.data.length > 0) setSelectedTodo(todosRes.data.data[0].id);
      }).catch(console.error).finally(() => setLoading(false));
  }, []);

  // ANL-08: per-todo analytics
  useEffect(() => {
    if (!selectedTodo || mainTab !== 'per-todo') return;
    setTodoLoading(true);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    api.get(`/analytics/todo/${selectedTodo}?${params}`)
      .then((r) => setTodoAnalytics(r.data.data))
      .catch(console.error)
      .finally(() => setTodoLoading(false));
  }, [selectedTodo, mainTab, from, to]);

  if (loading) return <div style={{ padding: 60, textAlign: 'center', color: '#9ca3af' }}>Loading analytics…</div>;

  // Build weekly points from check-in data — ANL-05
  const buildWeeklyPoints = (checkIns: CheckIn[]) => {
    const byWeek: Record<string, number> = {};
    checkIns.filter((c) => c.state === 'submitted').forEach((c) => {
      const d = new Date(c.date.slice(0, 10));
      const week = `W${Math.ceil(d.getDate() / 7)} ${d.toLocaleDateString('en', { month: 'short' })}`;
      byWeek[week] = (byWeek[week] ?? 0) + c.progress_points;
    });
    return Object.entries(byWeek).slice(-8).map(([label, value]) => ({ label, value }));
  };

  // Completion trend — ANL-04
  const buildTrend = (checkIns: CheckIn[]) => {
    const submitted = checkIns.filter((c) => c.state === 'submitted').sort((a, b) => a.date.localeCompare(b.date));
    let runningTotal = 0, runningMax = 0;
    return submitted.map((c) => {
      runningTotal += c.progress_points;
      runningMax += 10;
      return { date: c.date.slice(5), pct: runningMax > 0 ? Math.round((runningTotal / runningMax) * 100) : 0 };
    });
  };

  // Actual vs Expected gap — ANL-06 (uses actual_progress vs 100% expected each day)
  const buildActualVsExpected = (checkIns: CheckIn[]) =>
    checkIns.filter((c) => c.state === 'submitted').slice(-7).map((c) => ({
      date: c.date.slice(5),
      actual: c.actual_progress,
      expected: 100,
    }));

  return (
    <div style={s.page}>
      <div style={s.pageHeader}>
        <h1 style={s.title}>Analytics</h1>
        {/* ANL-07: date range filter */}
        {mainTab === 'per-todo' && (
          <div style={s.dateFilter}>
            <label style={s.filterLabel}>From</label>
            <input type="date" style={s.dateInput} value={from} onChange={(e) => setFrom(e.target.value)} />
            <label style={s.filterLabel}>To</label>
            <input type="date" style={s.dateInput} value={to} onChange={(e) => setTo(e.target.value)} />
            {(from || to) && <button style={s.clearBtn} onClick={() => { setFrom(''); setTo(''); }}>Clear</button>}
          </div>
        )}
      </div>

      {/* Main tabs */}
      <div style={s.tabs}>
        <button style={{ ...s.tab, ...(mainTab === 'overview' ? s.tabActive : {}) }} onClick={() => setMainTab('overview')}>
          Overview
        </button>
        <button style={{ ...s.tab, ...(mainTab === 'per-todo' ? s.tabActive : {}) }} onClick={() => setMainTab('per-todo')}>
          Per Todo
        </button>
      </div>

      {/* ── OVERVIEW ── */}
      {mainTab === 'overview' && overall && (
        <div>
          {/* Stats grid */}
          <div style={s.statsGrid}>
            {[
              { label: 'Total todos', value: overall.total_todos, color: '#4f46e5' },
              { label: 'Completed', value: overall.completed_todos, color: '#10b981' },
              { label: 'Abandoned', value: overall.abandoned_todos, color: '#9ca3af' },
              { label: 'Avg progress', value: `${overall.avg_completion_pct}%`, color: '#8b5cf6' },
              { label: 'Points earned', value: overall.total_points_earned, color: '#f59e0b' },
            ].map((stat) => (
              <div key={stat.label} style={s.statCard}>
                <span style={{ ...s.statVal, color: stat.color }}>{stat.value}</span>
                <span style={s.statLabel}>{stat.label}</span>
              </div>
            ))}
          </div>

          {/* Completion rate bar */}
          <div style={s.section}>
            <h3 style={s.sectionTitle}>Completion rate</h3>
            <div style={s.completionRow}>
              {[
                { label: 'Completed', count: overall.completed_todos, color: '#10b981' },
                { label: 'Active/In Progress', count: overall.total_todos - overall.completed_todos - overall.abandoned_todos, color: '#4f46e5' },
                { label: 'Abandoned', count: overall.abandoned_todos, color: '#9ca3af' },
              ].filter((r) => r.count > 0).map((r) => (
                <div key={r.label} style={{ ...s.completionSeg, background: r.color, flex: r.count }}>
                  <span style={s.completionLabel}>{r.label} ({r.count})</span>
                </div>
              ))}
            </div>
          </div>

          {/* ANL-11: free plan restriction notice */}
          {(overall as Record<string, unknown>).analytics_restricted && (
            <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 10, padding: '12px 16px', marginBottom: 14, fontSize: 13, color: '#92400e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>⚠️ Free plan shows basic analytics only. Upgrade to Pro for mood correlation, gap analysis, and more.</span>
              <a href="/pricing" style={{ padding: '6px 14px', background: '#4f46e5', color: '#fff', borderRadius: 7, textDecoration: 'none', fontSize: 12, fontWeight: 600 }}>Upgrade</a>
            </div>
          )}

          {/* ANL-10: best day of week (Pro) */}
          {(overall as Record<string, unknown>).best_day_of_week && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Best performing day</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 28 }}>📅</span>
                <div>
                  <span style={{ fontSize: 18, fontWeight: 700, color: '#4f46e5' }}>{String((overall as Record<string, unknown>).best_day_of_week)}</span>
                  <p style={{ fontSize: 13, color: '#6b7280', margin: '2px 0 0' }}>You consistently score highest on this day</p>
                </div>
              </div>
            </div>
          )}

          {/* ANL-09: mood correlation (Pro, after 30 days) */}
          {(overall as Record<string, unknown>).mood_correlation && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Mood → performance correlation</h3>
              <p style={{ fontSize: 12, color: '#9ca3af', margin: '0 0 12px' }}>Average points earned per mood (last 30+ days)</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {Object.entries((overall as Record<string, unknown>).mood_correlation as Record<string, { avg_points: number; count: number }>)
                  .sort((a, b) => b[1].avg_points - a[1].avg_points)
                  .map(([mood, data]) => (
                    <div key={mood} style={{ background: '#f9fafb', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '10px 14px', textAlign: 'center', minWidth: 80 }}>
                      <div style={{ fontSize: 22 }}>{MOOD_OPTIONS[mood as keyof typeof MOOD_OPTIONS]?.emoji}</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: '#4f46e5' }}>{data.avg_points}</div>
                      <div style={{ fontSize: 11, color: '#9ca3af' }}>avg pts</div>
                      <div style={{ fontSize: 11, color: '#9ca3af' }}>{data.count} days</div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Notable days — ANL-02 */}
          {(overall.best_day || overall.worst_day) && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Notable days</h3>
              <div style={{ display: 'flex', gap: 12 }}>
                {overall.best_day && (
                  <div style={s.dayCard}><span style={{ fontSize: 20 }}>🏆</span><div><strong style={{ fontSize: 13 }}>Best day</strong><br /><span style={{ fontSize: 12, color: '#6b7280' }}>{overall.best_day}</span></div></div>
                )}
                {overall.worst_day && (
                  <div style={s.dayCard}><span style={{ fontSize: 20 }}>📉</span><div><strong style={{ fontSize: 13 }}>Worst day</strong><br /><span style={{ fontSize: 12, color: '#6b7280' }}>{overall.worst_day}</span></div></div>
                )}
              </div>
            </div>
          )}

          {/* Todo list with links */}
          {todos.length > 0 && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>All todos</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {todos.map((t) => (
                  <Link key={t.id} to={`/todos/${t.id}`} style={s.todoRow}>
                    <span style={s.todoRowTitle}>{t.title}</span>
                    <span style={{ ...s.badge, background: t.status === 'completed' ? '#d1fae5' : '#f3f4f6', color: t.status === 'completed' ? '#065f46' : '#6b7280' }}>
                      {TODO_STATUS_LABELS[t.status]}
                    </span>
                    <button style={s.analyseBtn} onClick={(e) => { e.preventDefault(); setSelectedTodo(t.id); setMainTab('per-todo'); }}>
                      Analyse →
                    </button>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── PER TODO ── ANL-08 */}
      {mainTab === 'per-todo' && (
        <div>
          <div style={s.section}>
            <label style={s.filterLabel}>Select todo</label>
            <select style={{ ...s.dateInput, marginLeft: 8 }} value={selectedTodo} onChange={(e) => setSelectedTodo(e.target.value)}>
              {todos.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </div>

          {todoLoading ? (
            <p style={{ color: '#9ca3af' }}>Loading…</p>
          ) : todoAnalytics ? (
            <div>
              {/* Summary */}
              <div style={s.statsGrid}>
                {[
                  { label: 'Completion', value: `${todoAnalytics.completion_pct}%`, color: '#4f46e5' },
                  { label: 'Points', value: todoAnalytics.total_points, color: '#8b5cf6' },
                  { label: 'Days checked in', value: todoAnalytics.check_ins.filter((c) => c.state === 'submitted').length, color: '#10b981' },
                  { label: 'Days missed', value: todoAnalytics.check_ins.filter((c) => c.state === 'missed').length, color: '#ef4444' },
                ].map((stat) => (
                  <div key={stat.label} style={s.statCard}>
                    <span style={{ ...s.statVal, color: stat.color }}>{stat.value}</span>
                    <span style={s.statLabel}>{stat.label}</span>
                  </div>
                ))}
              </div>

              {/* ANL-04: completion trend line chart */}
              <div style={s.section}>
                <h3 style={s.sectionTitle}>Completion trend</h3>
                <LineChart data={buildTrend(todoAnalytics.check_ins)} />
              </div>

              {/* ANL-05: weekly points bar chart */}
              {buildWeeklyPoints(todoAnalytics.check_ins).length > 0 && (
                <div style={s.section}>
                  <h3 style={s.sectionTitle}>Weekly points</h3>
                  <BarChart data={buildWeeklyPoints(todoAnalytics.check_ins)} />
                </div>
              )}

              {/* ANL-06: Actual vs Expected gap */}
              {todoAnalytics.check_ins.filter((c) => c.state === 'submitted').length > 0 && (
                <div style={s.section}>
                  <h3 style={s.sectionTitle}>Actual vs Expected (last 7 days)</h3>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {buildActualVsExpected(todoAnalytics.check_ins).map((d) => (
                      <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                        <div style={{ width: '100%', height: 60, position: 'relative', background: '#f3f4f6', borderRadius: 4 }}>
                          <div style={{ position: 'absolute', bottom: 0, width: '100%', background: '#c7d2fe', height: `${d.expected}%`, borderRadius: 4 }} />
                          <div style={{ position: 'absolute', bottom: 0, width: '60%', left: '20%', background: '#4f46e5', height: `${d.actual}%`, borderRadius: 4 }} />
                        </div>
                        <span style={{ fontSize: 9, color: '#9ca3af' }}>{d.date}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 11, color: '#6b7280' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, background: '#c7d2fe', borderRadius: 2, display: 'inline-block' }} />Expected</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, background: '#4f46e5', borderRadius: 2, display: 'inline-block' }} />Actual</span>
                  </div>
                </div>
              )}

              {/* ANL-09: mood correlation per todo (Pro) */}
              {(todoAnalytics as Record<string, unknown>).mood_correlation && (
                <div style={s.section}>
                  <h3 style={s.sectionTitle}>Mood → performance (this todo)</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {Object.entries((todoAnalytics as Record<string, unknown>).mood_correlation as Record<string, { avg_points: number; count: number }>)
                      .sort((a, b) => b[1].avg_points - a[1].avg_points)
                      .map(([mood, data]) => (
                        <div key={mood} style={s.moodCard}>
                          <span style={{ fontSize: 22 }}>{MOOD_OPTIONS[mood as keyof typeof MOOD_OPTIONS]?.emoji}</span>
                          <span style={{ fontWeight: 600, color: '#4f46e5' }}>{data.avg_points} avg</span>
                          <span style={{ fontSize: 11, color: '#9ca3af' }}>{data.count} days</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Mood breakdown */}
              {todoAnalytics.check_ins.filter((c) => c.state === 'submitted').length > 0 && (
                <div style={s.section}>
                  <h3 style={s.sectionTitle}>Mood breakdown</h3>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {(Object.keys(MOOD_OPTIONS) as (keyof typeof MOOD_OPTIONS)[]).map((mood) => {
                      const count = todoAnalytics.check_ins.filter((c) => c.state === 'submitted' && c.daily_status === mood).length;
                      if (!count) return null;
                      return (
                        <div key={mood} style={s.moodCard}>
                          <span style={{ fontSize: 22 }}>{MOOD_OPTIONS[mood].emoji}</span>
                          <span style={{ fontWeight: 600 }}>{count}</span>
                          <span style={{ fontSize: 11, color: '#9ca3af' }}>{MOOD_OPTIONS[mood].label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p style={{ color: '#9ca3af', fontSize: 14 }}>No data for this todo yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  pageHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
  title: { fontSize: 24, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  dateFilter: { display: 'flex', alignItems: 'center', gap: 8 },
  filterLabel: { fontSize: 12, fontWeight: 600, color: '#374151' },
  dateInput: { padding: '6px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13 },
  clearBtn: { padding: '6px 12px', background: '#f3f4f6', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 12 },
  tabs: { display: 'flex', gap: 4, borderBottom: '1.5px solid #f3f4f6', marginBottom: 20 },
  tab: { padding: '8px 20px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, color: '#6b7280', borderBottom: '2px solid transparent' },
  tabActive: { color: '#4f46e5', borderBottom: '2px solid #4f46e5', fontWeight: 600 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 20 },
  statCard: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '14px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 },
  statVal: { fontSize: 22, fontWeight: 700 },
  statLabel: { fontSize: 11, color: '#9ca3af', textAlign: 'center' },
  section: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '16px', marginBottom: 14 },
  sectionTitle: { fontSize: 14, fontWeight: 700, color: '#374151', margin: '0 0 12px' },
  completionRow: { display: 'flex', height: 14, borderRadius: 8, overflow: 'hidden', gap: 2 },
  completionSeg: { position: 'relative', borderRadius: 2, minWidth: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  completionLabel: { fontSize: 9, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 4px' },
  dayCard: { background: '#f9fafb', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center' },
  todoRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#f9fafb', borderRadius: 8, textDecoration: 'none' },
  todoRowTitle: { fontSize: 14, color: '#1a1a2e', flex: 1, fontWeight: 500 },
  badge: { fontSize: 11, padding: '2px 8px', borderRadius: 20, fontWeight: 600 },
  analyseBtn: { padding: '4px 10px', background: '#eef2ff', color: '#4f46e5', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 },
  moodCard: { background: '#f9fafb', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '10px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 },
};
