import { useEffect, useState } from 'react';
import api from '../../services/api';
import type { DailyCheckIn } from '@dotrack/shared';
import { MOOD_OPTIONS } from '@dotrack/shared';
import { fmtDate } from '../../utils/format';

interface Props { todoId: string; }

const STATE_COLOR: Record<string, string> = {
  submitted: '#10b981', skipped: '#f59e0b', missed: '#ef4444', pending: '#9ca3af',
};

interface DayPlan { id: string; date: string; daily_todo: string; expected_result: string; description?: string; }
interface SubTodoUpdate { id: string; name: string; status: string; progress: number; }

export default function CheckInView({ todoId }: Props) {
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([]);
  const [todayPlan, setTodayPlan] = useState<DayPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    actual_progress: 50,
    progress_points: 5,
    daily_status: 'good' as DailyCheckIn['daily_status'],
    daily_note: '',
  });
  // CHECK-06: sub-todo progress during check-in
  const [subTodos, setSubTodos] = useState<SubTodoUpdate[]>([]);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    Promise.all([
      api.get(`/check-ins/todo/${todoId}`),
      api.get(`/day-plans/todo/${todoId}`),
      api.get(`/sub-todos/todo/${todoId}`),
    ]).then(([ciRes, dpRes, subRes]) => {
      setCheckIns(ciRes.data.data);
      const plans: DayPlan[] = dpRes.data.data;
      const plan = plans.find((p) => p.date.slice(0, 10) === today);
      if (plan) setTodayPlan(plan);
      // CHECK-06: load sub-todos for inline update
      setSubTodos(subRes.data.data.map((s: { id: string; name: string; status: string; progress: number }) => ({
        id: s.id, name: s.name, status: s.status, progress: s.progress,
      })));
    }).catch(console.error).finally(() => setLoading(false));
  }, [todoId, today]);

  // CHECK-02/ERR-02: submit with retry
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaveError('');
    setSaving(true);
    try {
      const { data } = await api.post('/check-ins', { todo_id: todoId, ...form });
      setCheckIns((prev) => {
        const idx = prev.findIndex((c) => c.date === data.data.date);
        if (idx !== -1) { const next = [...prev]; next[idx] = data.data; return next; }
        return [...prev, data.data].sort((a, b) => a.date.localeCompare(b.date));
      });
      // CHECK-06: save sub-todo progress updates
      await Promise.allSettled(
        subTodos.map((s) => api.patch(`/sub-todos/${s.id}`, { status: s.status, progress: s.progress }))
      );
      setShowForm(false);
    } catch (err: unknown) {
      // ERR-02: show error with retry option (form stays open)
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to save. Check your connection.';
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  }

  async function skipToday() {
    try {
      const { data } = await api.post(`/check-ins/todo/${todoId}/skip`);
      setCheckIns((prev) => {
        const idx = prev.findIndex((c) => c.date === data.data.date);
        if (idx !== -1) { const next = [...prev]; next[idx] = data.data; return next; }
        return [...prev, data.data];
      });
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Skip failed');
    }
  }

  const todayCheckIn = checkIns.find((c) => c.date.slice(0, 10) === today);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h3 style={s.heading}>Daily Check-ins</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          {!todayCheckIn && <button style={s.skipBtn} onClick={skipToday}>Skip today</button>}
          <button style={s.addBtn} onClick={() => { setShowForm((v) => !v); setSaveError(''); }}>
            {showForm ? 'Cancel' : todayCheckIn ? 'Edit today' : '+ Check in'}
          </button>
        </div>
      </div>

      {/* CHECK-05: show today's expected result */}
      {todayPlan && (
        <div style={s.expectedBox}>
          <div style={s.expectedTitle}>📋 Today's Plan</div>
          <div style={s.expectedTask}>{todayPlan.daily_todo}</div>
          {todayPlan.expected_result && (
            <div style={s.expectedResult}>
              <span style={s.expectedLabel}>Expected: </span>{todayPlan.expected_result}
            </div>
          )}
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} style={s.form}>
          <div style={s.formRow}>
            <div>
              <label style={s.label}>Date</label>
              <input style={s.input} type="date" value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} required />
            </div>
            <div>
              <label style={s.label}>Mood</label>
              <div style={s.moodRow}>
                {(Object.keys(MOOD_OPTIONS) as (keyof typeof MOOD_OPTIONS)[]).map((mood) => (
                  <button
                    key={mood} type="button"
                    style={{ ...s.moodBtn, ...(form.daily_status === mood ? s.moodBtnActive : {}) }}
                    onClick={() => setForm((f) => ({ ...f, daily_status: mood as DailyCheckIn['daily_status'] }))}
                    title={MOOD_OPTIONS[mood].label}
                  >
                    {MOOD_OPTIONS[mood].emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={s.formRow}>
            <div style={{ flex: 1 }}>
              <label style={s.label}>Actual progress: <strong>{form.actual_progress}%</strong></label>
              <input type="range" min={0} max={100} value={form.actual_progress}
                onChange={(e) => setForm((f) => ({ ...f, actual_progress: Number(e.target.value) }))}
                style={{ width: '100%' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={s.label}>Points: <strong>{form.progress_points} / 10</strong></label>
              <input type="range" min={0} max={10} value={form.progress_points}
                onChange={(e) => setForm((f) => ({ ...f, progress_points: Number(e.target.value) }))}
                style={{ width: '100%' }} />
            </div>
          </div>

          <label style={s.label}>Note (optional)</label>
          <textarea style={s.textarea} value={form.daily_note}
            onChange={(e) => setForm((f) => ({ ...f, daily_note: e.target.value }))}
            rows={2} placeholder="How did today go?" />

          {/* CHECK-06: sub-todo progress during check-in */}
          {subTodos.length > 0 && (
            <div style={s.subSection}>
              <label style={{ ...s.label, marginBottom: 8 }}>Update sub-todo progress</label>
              {subTodos.map((st) => (
                <div key={st.id} style={s.subRow}>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>{st.name}</span>
                  </div>
                  <select
                    style={s.subSelect}
                    value={st.status}
                    onChange={(e) => setSubTodos((prev) => prev.map((s) => s.id === st.id
                      ? { ...s, status: e.target.value, progress: e.target.value === 'done' ? 100 : e.target.value === 'in_progress' ? 50 : 0 }
                      : s))}
                  >
                    <option value="not_started">Not started</option>
                    <option value="in_progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                  <span style={{ fontSize: 12, color: '#9ca3af', width: 36, textAlign: 'right' }}>{st.progress}%</span>
                </div>
              ))}
            </div>
          )}

          {/* ERR-02: error state with retry */}
          {saveError && (
            <div style={s.errorBox}>
              ⚠ {saveError}
              <button type="submit" style={s.retryBtn} disabled={saving}>Retry</button>
            </div>
          )}

          <button style={s.submitBtn} type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Submit check-in'}
          </button>
        </form>
      )}

      {loading ? (
        <p style={{ color: '#9ca3af' }}>Loading…</p>
      ) : checkIns.length === 0 ? (
        <p style={{ color: '#9ca3af', fontSize: 14 }}>No check-ins yet. Submit your first one!</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...checkIns].reverse().map((ci) => (
            <div key={ci.id} style={s.ciCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: 14, color: '#1a1a2e' }}>{fmtDate(ci.date)}</span>
                <span style={{ ...s.stateBadge, background: STATE_COLOR[ci.state] + '22', color: STATE_COLOR[ci.state] }}>
                  {ci.state}
                </span>
              </div>
              {ci.state === 'submitted' && (
                <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: 13, color: '#6b7280', flexWrap: 'wrap' }}>
                  <span>{MOOD_OPTIONS[ci.daily_status]?.emoji} {MOOD_OPTIONS[ci.daily_status]?.label}</span>
                  <span>Progress: <strong>{ci.actual_progress}%</strong></span>
                  <span>Points: <strong>{ci.progress_points}/10</strong></span>
                  {ci.daily_note && <span style={{ color: '#374151', fontStyle: 'italic' }}>"{ci.daily_note}"</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  heading: { fontSize: 16, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  addBtn: { padding: '6px 14px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13 },
  skipBtn: { padding: '6px 14px', background: '#f3f4f6', color: '#6b7280', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13 },
  expectedBox: { background: '#eef2ff', border: '1.5px solid #c7d2fe', borderRadius: 10, padding: '12px 14px', marginBottom: 14 },
  expectedTitle: { fontSize: 12, fontWeight: 700, color: '#4f46e5', marginBottom: 4 },
  expectedTask: { fontSize: 14, fontWeight: 600, color: '#1a1a2e', marginBottom: 4 },
  expectedResult: { fontSize: 13, color: '#374151' },
  expectedLabel: { fontWeight: 600 },
  form: { background: '#f9fafb', border: '1.5px solid #e5e7eb', borderRadius: 10, padding: 16, marginBottom: 16 },
  formRow: { display: 'flex', gap: 16, marginBottom: 12, alignItems: 'flex-start' },
  label: { fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 },
  input: { padding: '7px 9px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13 },
  moodRow: { display: 'flex', gap: 6 },
  moodBtn: { padding: '5px 8px', border: '2px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 18 },
  moodBtnActive: { borderColor: '#4f46e5', background: '#eef2ff' },
  textarea: { width: '100%', padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13, resize: 'vertical', boxSizing: 'border-box', marginBottom: 10 },
  errorBox: { background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 7, padding: '10px 14px', fontSize: 13, color: '#dc2626', marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  retryBtn: { padding: '4px 12px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 },
  submitBtn: { padding: '9px 18px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  ciCard: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '12px 14px' },
  stateBadge: { fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20 },
  subSection: { background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 8, padding: '12px 14px', marginBottom: 12 },
  subRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 },
  subSelect: { padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 12, background: '#fff' },
};
