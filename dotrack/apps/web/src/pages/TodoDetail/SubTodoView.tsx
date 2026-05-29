import { useEffect, useState, useRef } from 'react';
import api from '../../services/api';
import type { SubTodo } from '@dotrack/shared';
import UndoToast from '../../components/common/UndoToast';

interface Props { todoId: string; }

const STATUS_COLOR: Record<string, string> = {
  not_started: '#9ca3af', in_progress: '#8b5cf6', done: '#10b981',
};

interface UndoPending { itemId: string; message: string; restore: () => void; }

export default function SubTodoView({ todoId }: Props) {
  const [items, setItems] = useState<SubTodo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', priority: 'medium', is_repeating: false, description: '' });
  const [saving, setSaving] = useState(false);
  const [undoPending, setUndoPending] = useState<UndoPending | null>(null);
  const [subSearch, setSubSearch] = useState('');
  // SUB-08: drag state
  const dragItem = useRef<number | null>(null);
  const dragOver = useRef<number | null>(null);

  useEffect(() => {
    api.get(`/sub-todos/todo/${todoId}`)
      .then((r) => setItems(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [todoId]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/sub-todos', { todo_id: todoId, ...form });
      setItems((prev) => [...prev, data.data]);
      setShowForm(false);
      setForm({ name: '', priority: 'medium', is_repeating: false, description: '' });
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed');
    } finally { setSaving(false); }
  }

  async function cycleStatus(item: SubTodo) {
    const next: SubTodo['status'][] = ['not_started', 'in_progress', 'done'];
    const newStatus = next[(next.indexOf(item.status) + 1) % 3];
    const progress = newStatus === 'done' ? 100 : newStatus === 'in_progress' ? 50 : 0;
    try {
      const { data } = await api.patch(`/sub-todos/${item.id}`, { status: newStatus, progress });
      setItems((prev) => prev.map((s) => s.id === item.id ? data.data : s));
    } catch (err) { console.error(err); }
  }

  // SUB-10: soft delete with undo
  function remove(item: SubTodo) {
    setItems((prev) => prev.filter((s) => s.id !== item.id));
    const restore = () => { setItems((prev) => [...prev, item].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))); setUndoPending(null); };
    setUndoPending({ itemId: item.id, message: `"${item.name}" deleted`, restore });
    setTimeout(() => {
      setUndoPending((current) => {
        if (current?.itemId === item.id) {
          api.delete(`/sub-todos/${item.id}`).catch(console.error);
          return null;
        }
        return current;
      });
    }, 5000);
  }

  // SUB-08: drag-and-drop reorder
  function handleDragStart(index: number) { dragItem.current = index; }
  function handleDragEnter(index: number) { dragOver.current = index; }

  async function handleDragEnd() {
    if (dragItem.current === null || dragOver.current === null || dragItem.current === dragOver.current) {
      dragItem.current = null; dragOver.current = null; return;
    }
    const newItems = [...items];
    const dragged = newItems.splice(dragItem.current, 1)[0];
    newItems.splice(dragOver.current, 0, dragged);
    setItems(newItems);
    dragItem.current = null; dragOver.current = null;

    // Persist new order to API
    try {
      await api.post(`/sub-todos/todo/${todoId}/reorder`, { order: newItems.map((i) => i.id) });
    } catch (err) { console.error('Reorder failed', err); }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h3 style={s.heading}>Sub-todos</h3>
        <button style={s.addBtn} onClick={() => setShowForm((v) => !v)}>{showForm ? 'Cancel' : '+ Add'}</button>
      </div>

      {/* SRCH-03: search within sub-todos */}
      {items.length > 3 && (
        <div style={{ display: 'flex', alignItems: 'center', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '0 10px', marginBottom: 10 }}>
          <span style={{ fontSize: 12, color: '#9ca3af', marginRight: 6 }}>🔍</span>
          <input style={{ border: 'none', outline: 'none', fontSize: 13, padding: '7px 0', width: '100%', background: 'transparent' }}
            placeholder="Search sub-todos…" value={subSearch} onChange={(e) => setSubSearch(e.target.value)} />
          {subSearch && <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af' }} onClick={() => setSubSearch('')}>✕</button>}
        </div>
      )}

      {showForm && (
        <form onSubmit={create} style={s.form}>
          <input style={s.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required placeholder="Sub-todo name" />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select style={s.select} value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
              <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
            </select>
            <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="checkbox" checked={form.is_repeating} onChange={(e) => setForm((f) => ({ ...f, is_repeating: e.target.checked }))} />
              Repeating
            </label>
            <button style={s.submitBtn} type="submit" disabled={saving}>{saving ? '…' : 'Add'}</button>
          </div>
        </form>
      )}

      {loading ? <p style={{ color: '#9ca3af' }}>Loading…</p> : items.length === 0 ? (
        <p style={{ color: '#9ca3af', fontSize: 14 }}>No sub-todos yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* SUB-08: drag-and-drop hint */}
          <p style={{ fontSize: 11, color: '#9ca3af', margin: '0 0 4px' }}>Drag items to reorder</p>
          {items.filter((item) => !subSearch || item.name.toLowerCase().includes(subSearch.toLowerCase())).map((item, index) => (
            <div
              key={item.id}
              style={{ ...s.card, cursor: 'grab' }}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragEnter={() => handleDragEnter(index)}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => e.preventDefault()}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {/* Drag handle */}
                <span style={{ color: '#d1d5db', cursor: 'grab', fontSize: 16, userSelect: 'none' }}>⠿</span>
                <button style={{ ...s.statusDot, background: STATUS_COLOR[item.status] }} onClick={() => cycleStatus(item)} title="Click to advance status" />
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 14, fontWeight: 500, color: item.status === 'done' ? '#9ca3af' : '#1a1a2e', textDecoration: item.status === 'done' ? 'line-through' : 'none' }}>
                    {item.name}
                  </span>
                  <div style={{ display: 'flex', gap: 6, marginTop: 3 }}>
                    <span style={s.chip}>{item.priority}</span>
                    {item.is_repeating && <span style={s.chip}>🔁 repeating</span>}
                    <span style={{ fontSize: 11, color: '#9ca3af' }}>{item.progress}%</span>
                  </div>
                </div>
                <button style={s.deleteBtn} onClick={() => remove(item)}>×</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUB-10: undo toast */}
      {undoPending && (
        <UndoToast
          message={undoPending.message}
          onUndo={() => { undoPending.restore(); setUndoPending(null); }}
          onDismiss={() => setUndoPending(null)}
        />
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  heading: { fontSize: 16, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  addBtn: { padding: '6px 14px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13 },
  form: { background: '#f9fafb', border: '1.5px solid #e5e7eb', borderRadius: 10, padding: 12, marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 8 },
  input: { padding: '7px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13, width: '100%', boxSizing: 'border-box' },
  select: { padding: '7px 9px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13 },
  submitBtn: { padding: '7px 16px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13 },
  card: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 10, padding: '10px 12px' },
  statusDot: { width: 14, height: 14, borderRadius: '50%', border: 'none', cursor: 'pointer', flexShrink: 0 },
  chip: { background: '#f3f4f6', color: '#6b7280', borderRadius: 20, padding: '1px 7px', fontSize: 11 },
  deleteBtn: { background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 18, lineHeight: 1 },
};
