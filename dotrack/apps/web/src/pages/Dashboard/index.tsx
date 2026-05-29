import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAppSelector } from '../../store';
import type { Todo } from '@dotrack/shared';
import { TODO_STATUS_LABELS } from '@dotrack/shared';
import { fmtDate } from '../../utils/format';

const STATUS_COLOR: Record<string, string> = {
  draft: '#9ca3af', active: '#3b82f6', in_progress: '#8b5cf6',
  completed: '#10b981', overdue: '#ef4444', extended: '#f59e0b', abandoned: '#6b7280',
};

interface DayPlan { todo_id: string; expected_result: string; daily_todo: string; date: string; }
interface Streak { todo_id: string; current_streak: number; longest_streak: number; }

export default function Dashboard() {
  const user = useAppSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, number>>({});
  const [dayPlans, setDayPlans] = useState<DayPlan[]>([]);
  const [streaks, setStreaks] = useState<Record<string, Streak>>({});
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);
  // DASH-10: daily intention
  const [intention, setIntention] = useState('');
  const [intentionInput, setIntentionInput] = useState('');
  const [editingIntention, setEditingIntention] = useState(false);
  // DASH-12: at-risk todos for forecast
  const [atRisk, setAtRisk] = useState<string[]>([]);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    Promise.all([
      api.get('/todos'),
      api.get('/analytics'),
      api.get(`/intentions/${today}`),
    ]).then(async ([todosRes, analyticsRes, intentionRes]) => {
      const allTodos: Todo[] = todosRes.data.data;
      setTodos(allTodos);
      setAnalytics(analyticsRes.data.data);

      // DASH-10
      if (intentionRes.data.data) {
        setIntention(intentionRes.data.data.intention);
        setIntentionInput(intentionRes.data.data.intention);
      }

      const activeTodos = allTodos.filter((t) => ['active', 'in_progress'].includes(t.status));

      // Fetch day plans for today's expected result
      const planResults = await Promise.allSettled(
        activeTodos.map((t) => api.get(`/day-plans/todo/${t.id}`))
      );
      const plans: DayPlan[] = [];
      planResults.forEach((r) => {
        if (r.status === 'fulfilled') plans.push(...r.value.data.data);
      });
      setDayPlans(plans.filter((p) => p.date.slice(0, 10) === today));

      // DASH-12: forecast — detect todos where current avg points would miss deadline
      const atRiskIds: string[] = [];
      const ciResults = await Promise.allSettled(
        activeTodos.map((t) => api.get(`/check-ins/todo/${t.id}`))
      );
      ciResults.forEach((r, i) => {
        if (r.status !== 'fulfilled') return;
        const submitted = r.value.data.data.filter((c: { state: string }) => c.state === 'submitted');
        if (submitted.length < 3) return; // Need min 3 days to forecast
        const avgPts = submitted.reduce((a: number, c: { progress_points: number }) => a + c.progress_points, 0) / submitted.length;
        const daysLeft = Math.ceil((new Date(activeTodos[i].due_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        const projectedPts = submitted.reduce((a: number, c: { progress_points: number }) => a + c.progress_points, 0) + avgPts * daysLeft;
        const maxPts = (submitted.length + daysLeft) * 10;
        if (projectedPts / maxPts < 0.7) atRiskIds.push(activeTodos[i].id);
      });
      setAtRisk(atRiskIds);

      // Streaks for habit todos
      const habitTodos = activeTodos.filter((t) => t.goal_type === 'habit');
      const streakResults = await Promise.allSettled(
        habitTodos.map((t) => api.get(`/analytics/todo/${t.id}`))
      );
      const streakMap: Record<string, Streak> = {};
      streakResults.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          const data = r.value.data.data;
          if (data.streak) streakMap[habitTodos[i].id] = { todo_id: habitTodos[i].id, ...data.streak };
        }
      });
      setStreaks(streakMap);
    }).catch(console.error).finally(() => setLoading(false));
  }, [today]);

  const activeTodos = todos.filter((t) => ['active', 'in_progress'].includes(t.status));
  const overdueTodos = todos.filter((t) => t.status === 'overdue');
  const weeklyPoints = analytics.total_points_earned ?? 0;

  async function saveIntention() {
    if (!intentionInput.trim()) return;
    await api.put(`/intentions/${today}`, { intention: intentionInput.trim() });
    setIntention(intentionInput.trim());
    setEditingIntention(false);
  }

  async function quickCheckIn(todoId: string) {
    setCheckingIn(todoId);
    try {
      await api.post('/check-ins', { todo_id: todoId, date: today, actual_progress: 50, progress_points: 5, daily_status: 'good', daily_note: '' });
      const r = await api.get('/todos');
      setTodos(r.data.data);
    } catch {
      navigate(`/todos/${todoId}`);
    } finally {
      setCheckingIn(null);
    }
  }

  function getTodayPlan(todoId: string) {
    return dayPlans.find((p) => p.todo_id === todoId);
  }

  return (
    <div style={s.page}>
      <header style={s.header}>
        <div>
          <h1 style={s.greeting}>Good day, {user?.name?.split(' ')[0] ?? 'there'} 👋</h1>
          <p style={s.date}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <button onClick={() => navigate('/todos')} style={s.newBtn}>+ New Todo</button>
      </header>

      {/* DASH-10: Daily intention */}
      <div style={s.intentionBox}>
        <div style={s.intentionHeader}>
          <span style={s.intentionLabel}>🎯 Today's intention</span>
          <button style={s.intentionEdit} onClick={() => { setEditingIntention((v) => !v); setIntentionInput(intention); }}>
            {editingIntention ? 'Cancel' : intention ? 'Edit' : 'Set intention'}
          </button>
        </div>
        {editingIntention ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              style={s.intentionInput}
              value={intentionInput}
              onChange={(e) => setIntentionInput(e.target.value)}
              placeholder="What is your focus for today?"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && saveIntention()}
            />
            <button style={s.intentionSave} onClick={saveIntention}>Save</button>
          </div>
        ) : intention ? (
          <p style={s.intentionText}>"{intention}"</p>
        ) : (
          <p style={s.intentionPlaceholder}>No intention set. What's your focus today?</p>
        )}
      </div>

      {/* Stats row */}
      <div style={s.statsRow}>
        {[
          { label: 'Total todos', value: analytics.total_todos ?? todos.length },
          { label: 'Completed', value: analytics.completed_todos ?? 0, color: '#10b981' },
          { label: 'Avg progress', value: `${analytics.avg_completion_pct ?? 0}%`, color: '#4f46e5' },
          { label: 'Points this week', value: weeklyPoints, color: '#8b5cf6' },
        ].map((stat) => (
          <div key={stat.label} style={s.statCard}>
            <span style={{ ...s.statVal, color: stat.color ?? '#1a1a2e' }}>{stat.value}</span>
            <span style={s.statLabel}>{stat.label}</span>
          </div>
        ))}
      </div>

      {/* DASH-06: Overdue alert */}
      {overdueTodos.length > 0 && (
        <div style={s.alert}>
          <strong>⚠ {overdueTodos.length} overdue {overdueTodos.length === 1 ? 'todo' : 'todos'}</strong> — decide to extend or give up.
          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {overdueTodos.map((t) => (
              <Link key={t.id} to={`/todos/${t.id}`} style={s.alertLink}>{t.title}</Link>
            ))}
          </div>
        </div>
      )}

      {/* DASH-12: Forecast / at-risk alert */}
      {atRisk.length > 0 && (
        <div style={s.forecastAlert}>
          <strong>📉 {atRisk.length} {atRisk.length === 1 ? 'todo is' : 'todos are'} at risk</strong> — at current pace you may miss the deadline.
          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {atRisk.map((id) => {
              const t = todos.find((td) => td.id === id);
              return t ? <Link key={id} to={`/todos/${id}`} style={s.forecastLink}>{t.title}</Link> : null;
            })}
          </div>
        </div>
      )}

      {loading ? (
        <p style={{ color: '#9ca3af', textAlign: 'center', marginTop: 24 }}>Loading…</p>
      ) : activeTodos.length === 0 ? (
        <div style={s.emptyCard}>
          <div style={s.emptyIcon}>🎯</div>
          <p style={s.emptyTitle}>No active todos yet</p>
          <p style={s.emptyDesc}>Create your first goal and start tracking your daily progress.</p>
          <button onClick={() => navigate('/todos')} style={s.emptyBtn}>Create your first todo</button>
        </div>
      ) : (
        <div>
          <h2 style={s.sectionTitle}>Today's Active Goals ({activeTodos.length})</h2>
          <div style={s.todoList}>
            {activeTodos.map((t) => {
              const plan = getTodayPlan(t.id);
              const streak = streaks[t.id];
              const isRisk = atRisk.includes(t.id);
              return (
                <div key={t.id} style={{ ...s.todoCard, ...(isRisk ? s.todoCardRisk : {}) }}>
                  <div style={s.todoTop}>
                    <Link to={`/todos/${t.id}`} style={s.todoTitle}>{t.title}</Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isRisk && <span style={s.riskBadge}>📉 At risk</span>}
                      {t.goal_type === 'habit' && streak && (
                        <span style={s.streakBadge}>🔥 {streak.current_streak}</span>
                      )}
                      <span style={{ ...s.badge, background: STATUS_COLOR[t.status] + '22', color: STATUS_COLOR[t.status] }}>
                        {TODO_STATUS_LABELS[t.status]}
                      </span>
                    </div>
                  </div>

                  {plan && (
                    <div style={s.expectedResult}>
                      <span style={s.expectedLabel}>Today: </span>
                      <span style={s.expectedText}>{plan.daily_todo}</span>
                      {plan.expected_result && <span style={s.expectedSub}> — Expected: {plan.expected_result}</span>}
                    </div>
                  )}

                  <div style={s.todoMeta}>
                    <span style={s.chip}>{t.goal_type}</span>
                    <span style={s.chip}>{t.priority}</span>
                    <span style={{ color: '#9ca3af', fontSize: 12 }}>Due {fmtDate(t.due_date)}</span>
                    <div style={{ marginLeft: 'auto' }}>
                      <button style={s.quickCheckInBtn} onClick={() => quickCheckIn(t.id)} disabled={checkingIn === t.id}>
                        {checkingIn === t.id ? '…' : '✓ Check in'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {todos.length > activeTodos.length && (
            <Link to="/todos" style={s.viewAll}>View all todos →</Link>
          )}
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  greeting: { fontSize: 24, fontWeight: 700, color: '#1a1a2e', margin: '0 0 2px' },
  date: { fontSize: 13, color: '#9ca3af', margin: 0 },
  newBtn: { padding: '8px 18px', background: '#4f46e5', color: '#fff', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  intentionBox: { background: '#fafbff', border: '1.5px solid #c7d2fe', borderRadius: 12, padding: '14px 16px', marginBottom: 20 },
  intentionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  intentionLabel: { fontSize: 12, fontWeight: 700, color: '#4f46e5' },
  intentionEdit: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#4f46e5', fontWeight: 600 },
  intentionText: { fontSize: 15, color: '#1a1a2e', fontStyle: 'italic', margin: 0 },
  intentionPlaceholder: { fontSize: 14, color: '#9ca3af', margin: 0 },
  intentionInput: { flex: 1, padding: '8px 10px', border: '1.5px solid #c7d2fe', borderRadius: 8, fontSize: 14, outline: 'none' },
  intentionSave: { padding: '8px 16px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 },
  statCard: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 4 },
  statVal: { fontSize: 26, fontWeight: 700 },
  statLabel: { fontSize: 12, color: '#9ca3af' },
  alert: { background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: 10, padding: '14px 16px', marginBottom: 14, fontSize: 14, color: '#991b1b' },
  alertLink: { background: '#fee2e2', color: '#991b1b', borderRadius: 6, padding: '4px 10px', textDecoration: 'none', fontSize: 13 },
  forecastAlert: { background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 10, padding: '14px 16px', marginBottom: 14, fontSize: 14, color: '#92400e' },
  forecastLink: { background: '#fef3c7', color: '#92400e', borderRadius: 6, padding: '4px 10px', textDecoration: 'none', fontSize: 13 },
  sectionTitle: { fontSize: 16, fontWeight: 700, color: '#374151', marginBottom: 12 },
  todoList: { display: 'flex', flexDirection: 'column', gap: 10 },
  todoCard: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '14px 16px' },
  todoCardRisk: { borderColor: '#fde68a' },
  todoTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  todoTitle: { fontSize: 15, fontWeight: 600, color: '#1a1a2e', textDecoration: 'none' },
  badge: { fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20 },
  streakBadge: { fontSize: 12, background: '#fff7ed', color: '#c2410c', borderRadius: 20, padding: '2px 8px', fontWeight: 600 },
  riskBadge: { fontSize: 11, background: '#fef3c7', color: '#92400e', borderRadius: 20, padding: '2px 8px', fontWeight: 600 },
  expectedResult: { fontSize: 13, color: '#374151', marginBottom: 8, background: '#f8f9ff', borderRadius: 6, padding: '6px 10px' },
  expectedLabel: { fontWeight: 600, color: '#4f46e5' },
  expectedText: { color: '#1a1a2e' },
  expectedSub: { color: '#6b7280', fontStyle: 'italic' },
  todoMeta: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
  chip: { background: '#f3f4f6', color: '#6b7280', borderRadius: 20, padding: '2px 8px', fontSize: 11 },
  quickCheckInBtn: { padding: '5px 12px', background: '#ecfdf5', color: '#059669', border: '1px solid #6ee7b7', borderRadius: 7, cursor: 'pointer', fontSize: 12, fontWeight: 600 },
  emptyCard: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 16, padding: '40px 24px', textAlign: 'center' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 17, fontWeight: 600, color: '#1a1a2e', margin: '0 0 6px' },
  emptyDesc: { fontSize: 14, color: '#9ca3af', margin: '0 0 20px', lineHeight: 1.6 },
  emptyBtn: { padding: '10px 22px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  viewAll: { display: 'block', textAlign: 'center', marginTop: 16, color: '#4f46e5', fontSize: 14, textDecoration: 'none', fontWeight: 600 },
};
