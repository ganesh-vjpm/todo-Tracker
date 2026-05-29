import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import type { Todo } from '@dotrack/shared';
import { TODO_STATUS_LABELS } from '@dotrack/shared';
import CheckInView from './CheckInView';
import SubTodoView from './SubTodoView';
import DayPlanView from './DayPlanView';
import ProgressView from './ProgressView';
import FocusTimer from './FocusTimer';
import UndoToast from '../../components/common/UndoToast';

type Tab = 'overview' | 'checkin' | 'subtodos' | 'dayplan' | 'progress' | 'focus';

const STATUS_COLOR: Record<string, string> = {
  draft: '#9ca3af', active: '#3b82f6', in_progress: '#8b5cf6',
  completed: '#10b981', overdue: '#ef4444', extended: '#f59e0b', abandoned: '#6b7280',
};

export default function TodoDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [todo, setTodo] = useState<Todo | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Todo>>({});
  const [giveUpUndo, setGiveUpUndo] = useState<{ todo: Todo } | null>(null);
  const [showGiveUpMsg, setShowGiveUpMsg] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get(`/todos/${id}`)
      .then((r) => { setTodo(r.data.data); setEditForm(r.data.data); })
      .catch(() => navigate('/todos', { replace: true }))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    try {
      const { data } = await api.patch(`/todos/${id}`, {
        title: editForm.title,
        description: editForm.description,
        due_date: editForm.due_date,
        priority: editForm.priority,
        category: editForm.category,
      });
      setTodo(data.data);
      setEditing(false);
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Save failed');
    }
  }

  async function handleOverdue(action: 'extend' | 'give_up', newDate?: string) {
    if (!id) return;
    try {
      const { data } = await api.post(`/todos/${id}/overdue`, { action, new_due_date: newDate });
      setTodo(data.data);
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Action failed');
    }
  }

  async function deleteTodo() {
    if (!id || !confirm('Archive this todo?')) return;
    await api.delete(`/todos/${id}`);
    navigate('/todos', { replace: true });
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: '#9ca3af' }}>Loading…</div>;
  if (!todo) return null;

  return (
    <div style={s.page}>
      <button style={s.back} onClick={() => navigate(-1)}>← Back</button>

      {/* Header */}
      {editing ? (
        <form onSubmit={saveEdit} style={s.editForm}>
          <input style={s.editInput} value={editForm.title ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} required />
          <textarea style={s.editTextarea} value={editForm.description ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} rows={2} placeholder="Description…" />
          <div style={{ display: 'flex', gap: 10 }}>
            <input type="date" style={s.editInputSm} value={editForm.due_date ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, due_date: e.target.value }))} />
            <select style={s.editInputSm} value={editForm.priority ?? 'medium'} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as Todo['priority'] }))}>
              <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select>
            <input style={s.editInputSm} value={editForm.category ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))} placeholder="Category" />
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button style={s.saveBtn} type="submit">Save</button>
            <button style={s.cancelBtn} type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div style={s.titleRow}>
          <div>
            <h1 style={s.title}>{todo.title}</h1>
            {todo.description && <p style={s.desc}>{todo.description}</p>}
            <div style={s.meta}>
              <span style={{ ...s.badge, background: STATUS_COLOR[todo.status] + '22', color: STATUS_COLOR[todo.status] }}>
                {TODO_STATUS_LABELS[todo.status]}
              </span>
              <span style={s.chip}>{todo.goal_type}</span>
              <span style={s.chip}>{todo.priority} priority</span>
              {todo.category && <span style={s.chip}>{todo.category}</span>}
              <span style={{ color: '#9ca3af', fontSize: 12 }}>Due {todo.due_date?.slice(0, 10)}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={s.editBtn} onClick={() => setEditing(true)}>Edit</button>
            <button style={s.deleteBtn} onClick={deleteTodo}>Archive</button>
          </div>
        </div>
      )}

      {/* Overdue action */}
      {todo.status === 'overdue' && (
        <div style={s.overdueBar}>
          <strong style={{ color: '#dc2626' }}>This todo is overdue.</strong> What would you like to do?
          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <button style={s.extendBtn} onClick={() => {
              const d = prompt('New due date (YYYY-MM-DD):');
              if (d) handleOverdue('extend', d);
            }}>Extend</button>
            <button style={s.giveUpBtn} onClick={async () => {
              if (!confirm('Give up on this todo? It will be marked as Abandoned.')) return;
              const prev = todo;
              await handleOverdue('give_up');
              setShowGiveUpMsg(true);
              // UNDO-03: undo give up for 5s
              setGiveUpUndo({ todo: prev });
              setTimeout(() => setGiveUpUndo(null), 5000);
            }}>Give up</button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={s.tabs}>
        {(['overview', 'checkin', 'subtodos', 'dayplan', 'progress', 'focus'] as Tab[]).map((t) => (
          <button key={t} style={{ ...s.tab, ...(tab === t ? s.tabActive : {}) }} onClick={() => setTab(t)}>
            {t === 'checkin' ? 'Check-in' : t === 'subtodos' ? 'Sub-todos' : t === 'dayplan' ? 'Day Plan' : t === 'focus' ? '⏱ Focus' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* OVER-10: motivational message after giving up */}
      {showGiveUpMsg && (
        <div style={s.giveUpMsg}>
          <span style={{ fontSize: 20 }}>💪</span>
          <div>
            <strong>Giving up is still a decision.</strong>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>Start fresh anytime — every attempt teaches you something.</p>
          </div>
          <button style={s.giveUpMsgClose} onClick={() => setShowGiveUpMsg(false)}>✕</button>
        </div>
      )}

      {/* TODO-09: completed summary */}
      {todo.status === 'completed' && (
        <div style={s.completedBanner}>
          <span style={{ fontSize: 22 }}>🎉</span>
          <div>
            <strong style={{ color: '#065f46' }}>Todo completed!</strong>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#047857' }}>View your final progress in the Progress tab.</p>
          </div>
        </div>
      )}

      <div style={s.content}>
        {tab === 'overview' && (
          <div>
            <p style={{ color: '#6b7280', fontSize: 14 }}>Created {new Date(todo.created_at).toLocaleDateString()}</p>
            <p style={{ color: '#6b7280', fontSize: 14 }}>Last updated {new Date(todo.updated_at).toLocaleDateString()}</p>
          </div>
        )}
        {tab === 'checkin' && <CheckInView todoId={todo.id} />}
        {tab === 'subtodos' && <SubTodoView todoId={todo.id} />}
        {tab === 'dayplan' && <DayPlanView todoId={todo.id} />}
        {tab === 'progress' && <ProgressView todoId={todo.id} goalType={todo.goal_type} />}
        {tab === 'focus' && <FocusTimer todoId={todo.id} />}
      </div>

      {/* UNDO-03: undo Give Up */}
      {giveUpUndo && (
        <UndoToast
          message={`“${giveUpUndo.todo.title}” abandoned`}
          onUndo={async () => {
            await api.patch(`/todos/${giveUpUndo.todo.id}`, { status: 'in_progress' });
            setTodo(giveUpUndo.todo);
            setGiveUpUndo(null);
            setShowGiveUpMsg(false);
          }}
          onDismiss={() => setGiveUpUndo(null)}
        />
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  back: { background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', fontSize: 14, padding: '0 0 16px', display: 'block' },
  titleRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  title: { fontSize: 22, fontWeight: 700, color: '#1a1a2e', margin: '0 0 6px' },
  desc: { color: '#6b7280', fontSize: 14, margin: '0 0 10px' },
  meta: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' },
  badge: { fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 20 },
  chip: { background: '#f3f4f6', color: '#6b7280', borderRadius: 20, padding: '3px 9px', fontSize: 11 },
  editBtn: { padding: '6px 14px', background: '#f3f4f6', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  deleteBtn: { padding: '6px 14px', background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  editForm: { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20, background: '#fafafa', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: 16 },
  editInput: { padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 15, fontWeight: 600 },
  editTextarea: { padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13, resize: 'vertical' },
  editInputSm: { padding: '7px 9px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13 },
  saveBtn: { padding: '8px 18px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  cancelBtn: { padding: '8px 18px', background: '#f3f4f6', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13 },
  overdueBar: { background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: 10, padding: '14px 16px', marginBottom: 20, fontSize: 14 },
  extendBtn: { padding: '8px 16px', background: '#fef3c7', color: '#d97706', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  giveUpBtn: { padding: '8px 16px', background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  tabs: { display: 'flex', gap: 2, borderBottom: '1.5px solid #f3f4f6', marginBottom: 20 },
  tab: { padding: '8px 14px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, color: '#6b7280', borderBottom: '2px solid transparent' },
  tabActive: { color: '#4f46e5', borderBottom: '2px solid #4f46e5', fontWeight: 600 },
  content: { minHeight: 200 },
  giveUpMsg: { background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'flex-start', gap: 12 },
  giveUpMsgClose: { background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 16, marginLeft: 'auto' },
  completedBanner: { background: '#ecfdf5', border: '1.5px solid #6ee7b7', borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'flex-start', gap: 12 },
};
