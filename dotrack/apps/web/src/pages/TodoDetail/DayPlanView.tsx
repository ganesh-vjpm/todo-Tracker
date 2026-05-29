import { useEffect, useState } from 'react';
import api from '../../services/api';
import type { DayPlan } from '@dotrack/shared';

interface Props { todoId: string; }

export default function DayPlanView({ todoId }: Props) {
  const [plans, setPlans] = useState<DayPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ day_number: 1, date: '', daily_todo: '', description: '', expected_result: '' });
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    api.get(`/day-plans/todo/${todoId}`)
      .then((r) => setPlans(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [todoId]);

  // PLAN-10: check if today has a plan
  const hasTodayPlan = plans.some((p) => p.date?.slice(0, 10) === today);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/day-plans', { todo_id: todoId, ...form, day_number: Number(form.day_number) });
      setPlans((prev) => [...prev, data.data].sort((a, b) => a.day_number - b.day_number));
      setShowForm(false);
      setForm({ day_number: plans.length + 2, date: '', daily_todo: '', description: '', expected_result: '' });
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed');
    } finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm('Delete day plan?')) return;
    await api.delete(`/day-plans/${id}`);
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h3 style={s.heading}>Day Plan</h3>
        <button style={s.addBtn} onClick={() => setShowForm((v) => !v)}>{showForm ? 'Cancel' : '+ Add day'}</button>
      </div>

      {/* PLAN-10: prompt when no day plan for today */}
      {!loading && !hasTodayPlan && plans.length >= 0 && (
        <div style={s.todayPrompt}>
          <strong>📅 No plan for today</strong>
          <p style={{ margin: '4px 0 8px', fontSize: 13, color: '#92400e' }}>Add today's plan so the morning briefing shows your expected result.</p>
          <button style={s.addBtn} onClick={() => { setShowForm(true); setForm((f) => ({ ...f, date: today, day_number: plans.length + 1 })); }}>
            + Add today's plan
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={create} style={s.form}>
          <div style={{ display: 'flex', gap: 8 }}>
            <div>
              <label style={s.label}>Day #</label>
              <input style={{ ...s.input, width: 70 }} type="number" min={1} value={form.day_number} onChange={set('day_number')} required />
            </div>
            <div style={{ flex: 1 }}>
              <label style={s.label}>Date</label>
              <input style={s.input} type="date" value={form.date} onChange={set('date')} required />
            </div>
          </div>
          <label style={s.label}>Daily task</label>
          <input style={s.input} value={form.daily_todo} onChange={set('daily_todo')} required placeholder="What to do this day" />
          <label style={s.label}>Expected result</label>
          <input style={s.input} value={form.expected_result} onChange={set('expected_result')} required placeholder="What success looks like" />
          <label style={s.label}>Description (optional)</label>
          <textarea style={s.textarea} value={form.description} onChange={set('description')} rows={2} placeholder="Details…" />
          <button style={s.submitBtn} type="submit" disabled={saving}>{saving ? '…' : 'Add day plan'}</button>
        </form>
      )}

      {loading ? <p style={{ color: '#9ca3af' }}>Loading…</p> : plans.length === 0 ? (
        <p style={{ color: '#9ca3af', fontSize: 14 }}>No day plans yet. Break your goal into daily steps.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {plans.map((p) => (
            <div key={p.id} style={s.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={s.dayBadge}>Day {p.day_number}</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#1a1a2e' }}>{p.daily_todo}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#9ca3af' }}>{p.date}</span>
                  <button style={s.deleteBtn} onClick={() => remove(p.id)}>×</button>
                </div>
              </div>
              {p.expected_result && (
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#6b7280' }}>
                  <span style={{ fontWeight: 600 }}>Expected: </span>{p.expected_result}
                </p>
              )}
              {p.description && (
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#9ca3af' }}>{p.description}</p>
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
  form: { background: '#f9fafb', border: '1.5px solid #e5e7eb', borderRadius: 10, padding: 12, marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: 12, fontWeight: 600, color: '#374151' },
  input: { padding: '7px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13, width: '100%', boxSizing: 'border-box' },
  textarea: { width: '100%', padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13, resize: 'vertical', boxSizing: 'border-box' },
  submitBtn: { padding: '7px 16px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13 },
  card: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '12px 14px' },
  dayBadge: { background: '#eef2ff', color: '#4f46e5', borderRadius: 20, padding: '2px 10px', fontSize: 12, fontWeight: 700, flexShrink: 0 },
  deleteBtn: { background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 18 },
  todayPrompt: { background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 10, padding: '12px 14px', marginBottom: 14, color: '#92400e' },
};
