import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import type { Todo, CreateTodoDto } from '@dotrack/shared';
import { TODO_STATUS_LABELS } from '@dotrack/shared';
import { fmtDate } from '../../utils/format';
import UpgradeModal from '../../components/common/UpgradeModal';
import UndoToast from '../../components/common/UndoToast';

type Tab = 'active' | 'completed' | 'archived';

const STATUS_COLOR: Record<string, string> = {
  draft: '#9ca3af', active: '#3b82f6', in_progress: '#8b5cf6',
  completed: '#10b981', overdue: '#ef4444', extended: '#f59e0b', abandoned: '#6b7280',
};

const TAG_COLORS = ['#4f46e5','#059669','#dc2626','#d97706','#7c3aed','#0891b2','#db2777','#65a30d'];

interface Tag { id: string; name: string; colour: string; }
interface UndoPending { todoId: string; message: string; restore: () => void; }

export default function MyTodos() {
  const navigate = useNavigate();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [tab, setTab] = useState<Tab>('active');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<CreateTodoDto> & { commitment_statement?: string; tag_ids?: string[] }>({
    goal_type: 'habit', priority: 'medium', tag_ids: [],
  });
  const [saving, setSaving] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  // Undo toast (TODO-12)
  const [undoPending, setUndoPending] = useState<UndoPending | null>(null);
  // Tags
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [showTagManager, setShowTagManager] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColour, setNewTagColour] = useState(TAG_COLORS[0]);
  // TMPL-05: templates
  const [templates, setTemplates] = useState<Array<{ id: string; name: string; goal_type: string; priority: string }>>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  // Pagination (TODO-13)
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const PAGE_SIZE = 20;
  // Search + filter
  const [search, setSearch] = useState('');
  const [filterGoalType, setFilterGoalType] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const loadTodos = useCallback(() => {
    setLoading(true);
    const tabStatus = tab === 'active' ? '' : tab === 'completed' ? 'completed' : 'abandoned';
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (tabStatus) params.set('status', tabStatus);
    if (filterGoalType) params.set('goal_type', filterGoalType);
    if (filterPriority) params.set('priority', filterPriority);
    if (filterStatus) params.set('status', filterStatus);
    if (search) params.set('search', search);

    api.get(`/todos?${params}`).then((r) => {
      let data: Todo[] = r.data.data ?? [];
      // Client-side filter for tab (active encompasses multiple statuses)
      if (tab === 'active') {
        data = data.filter((t) => ['draft','active','in_progress','overdue','extended'].includes(t.status));
      }
      setTodos(data);
      setTotalPages(r.data.meta?.pages ?? 1);
    }).catch(console.error).finally(() => setLoading(false));
  }, [tab, page, filterGoalType, filterPriority, filterStatus, search]);

  useEffect(() => { loadTodos(); }, [loadTodos]);
  useEffect(() => {
    api.get('/tags').then((r) => setAllTags(r.data.data)).catch(() => {});
    api.get('/todos/templates/all').then((r) => setTemplates(r.data.data ?? [])).catch(() => {});
  }, []);

  async function createTodo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/todos', form);
      setTodos((prev) => [data.data, ...prev]);
      setShowForm(false);
      setForm({ goal_type: 'habit', priority: 'medium', tag_ids: [] });
    } catch (err: unknown) {
      const e2 = err as { response?: { data?: { error?: string; code?: string } } };
      if (e2?.response?.data?.code === 'PLAN_LIMIT_TODOS') {
        setUpgradeReason(e2.response?.data?.error ?? 'Upgrade to Pro for unlimited todos.');
        setShowForm(false);
      } else {
        alert(e2?.response?.data?.error ?? 'Failed to create todo');
      }
    } finally { setSaving(false); }
  }

  // TODO-12: soft delete with 5s undo
  function deleteTodo(todo: Todo) {
    setTodos((prev) => prev.filter((t) => t.id !== todo.id));
    const restore = () => {
      setTodos((prev) => [todo, ...prev]);
      setUndoPending(null);
    };
    setUndoPending({ todoId: todo.id, message: `"${todo.title}" archived`, restore });
    // After 5s if not undone, actually delete
    setTimeout(async () => {
      setUndoPending((current) => {
        if (current?.todoId === todo.id) {
          api.delete(`/todos/${todo.id}`).catch(console.error);
          return null;
        }
        return current;
      });
    }, 5000);
  }

  async function createTag() {
    if (!newTagName.trim()) return;
    const { data } = await api.post('/tags', { name: newTagName.trim(), colour: newTagColour });
    setAllTags((prev) => [...prev, data.data]);
    setNewTagName('');
  }

  async function deleteTag(tagId: string) {
    await api.delete(`/tags/${tagId}`);
    setAllTags((prev) => prev.filter((t) => t.id !== tagId));
    setForm((f) => ({ ...f, tag_ids: (f.tag_ids ?? []).filter((id) => id !== tagId) }));
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const toggleTag = (tagId: string) => setForm((f) => {
    const ids = f.tag_ids ?? [];
    return { ...f, tag_ids: ids.includes(tagId) ? ids.filter((id) => id !== tagId) : [...ids, tagId] };
  });

  const hasFilters = search || filterGoalType || filterPriority || filterStatus;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.title}>My Todos</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {templates.length > 0 && (
            <button style={s.tagBtn} onClick={() => setShowTemplates((v) => !v)}>📋 Templates</button>
          )}
          <button style={s.tagBtn} onClick={() => setShowTagManager((v) => !v)}>🏷 Tags</button>
          <button style={s.newBtn} onClick={() => setShowForm((v) => !v)}>
            {showForm ? '✕ Cancel' : '+ New Todo'}
          </button>
        </div>
      </div>

      {/* Tag manager */}
      {showTagManager && (
        <div style={s.tagManager}>
          <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>Manage Tags</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {allTags.map((tag) => (
              <div key={tag.id} style={{ ...s.tagPill, background: tag.colour + '22', color: tag.colour, borderColor: tag.colour }}>
                {tag.name}
                <button style={s.tagRemove} onClick={() => deleteTag(tag.id)}>×</button>
              </div>
            ))}
            {allTags.length === 0 && <span style={{ color: '#9ca3af', fontSize: 13 }}>No tags yet</span>}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input style={{ ...s.input, flex: 1, marginBottom: 0 }} value={newTagName} onChange={(e) => setNewTagName(e.target.value)} placeholder="New tag name" onKeyDown={(e) => e.key === 'Enter' && createTag()} />
            <div style={{ display: 'flex', gap: 4 }}>
              {TAG_COLORS.map((c) => (
                <button key={c} style={{ width: 18, height: 18, borderRadius: '50%', background: c, border: newTagColour === c ? '2px solid #1a1a2e' : '2px solid transparent', cursor: 'pointer' }}
                  onClick={() => setNewTagColour(c)} />
              ))}
            </div>
            <button style={s.submitBtn} onClick={createTag}>Add</button>
          </div>
        </div>
      )}

      {/* TMPL-05: Template picker */}
      {showTemplates && templates.length > 0 && (
        <div style={s.tagManager}>
          <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>Create from template</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {templates.map((t) => (
              <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f9fafb', borderRadius: 8 }}>
                <div>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{t.name}</span>
                  <span style={{ fontSize: 12, color: '#9ca3af', marginLeft: 8 }}>{t.goal_type} · {t.priority}</span>
                </div>
                <button style={s.submitBtn} onClick={async () => {
                  const dueDate = prompt('Due date for this todo (YYYY-MM-DD):');
                  if (!dueDate) return;
                  try {
                    const { data } = await api.post(`/todos/templates/${t.id}/use`, { due_date: dueDate });
                    setTodos((prev) => [data.data, ...prev]);
                    setShowTemplates(false);
                  } catch (err: unknown) {
                    alert((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed');
                  }
                }}>Use</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <form onSubmit={createTodo} style={s.form}>
          <h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700 }}>Create a new todo</h3>
          <div style={s.row2}>
            <div style={{ flex: 2 }}>
              <label style={s.label}>Title *</label>
              <input style={s.input} value={form.title ?? ''} onChange={set('title')} required placeholder="What's your goal?" />
            </div>
            <div>
              <label style={s.label}>Goal type</label>
              <select style={s.select} value={form.goal_type} onChange={set('goal_type')}>
                <option value="habit">🔁 Habit</option>
                <option value="task">✅ Task</option>
                <option value="project">📁 Project</option>
              </select>
            </div>
          </div>
          <div style={s.row2}>
            <div>
              <label style={s.label}>Due date *</label>
              <input style={s.input} type="date" value={form.due_date ?? ''} onChange={set('due_date')} required />
            </div>
            <div>
              <label style={s.label}>Priority</label>
              <select style={s.select} value={form.priority} onChange={set('priority')}>
                <option value="high">🔴 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={s.label}>Category</label>
              <input style={s.input} value={form.category ?? ''} onChange={set('category')} placeholder="e.g. Health" />
            </div>
          </div>

          {/* TODO-02: commitment statement */}
          <label style={s.label}>Commitment statement <span style={{ color: '#9ca3af' }}>(optional)</span></label>
          <input style={s.input} value={form.commitment_statement ?? ''} onChange={set('commitment_statement')} placeholder="I commit to… because…" />

          {/* TODO-10: tags */}
          {allTags.length > 0 && (
            <div>
              <label style={s.label}>Tags</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {allTags.map((tag) => {
                  const selected = (form.tag_ids ?? []).includes(tag.id);
                  return (
                    <button key={tag.id} type="button"
                      style={{ ...s.tagPill, background: selected ? tag.colour : tag.colour + '22', color: selected ? '#fff' : tag.colour, borderColor: tag.colour }}
                      onClick={() => toggleTag(tag.id)}>
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label style={s.label}>Description</label>
          <textarea style={s.textarea} value={form.description ?? ''} onChange={set('description')} placeholder="Optional details…" rows={2} />
          <button style={s.submitBtn} type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create todo'}</button>
        </form>
      )}

      {/* Tabs */}
      <div style={s.tabs}>
        {(['active', 'completed', 'archived'] as Tab[]).map((t) => (
          <button key={t} style={{ ...s.tab, ...(tab === t ? s.tabActive : {}) }} onClick={() => { setTab(t); setPage(1); }}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Search + Filters */}
      <div style={s.filterBar}>
        <div style={s.searchWrap}>
          <span style={{ fontSize: 13, color: '#9ca3af', marginRight: 6 }}>🔍</span>
          <input style={s.searchInput} placeholder="Search by title or category…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select style={s.filterSelect} value={filterGoalType} onChange={(e) => { setFilterGoalType(e.target.value); setPage(1); }}>
          <option value="">All types</option>
          <option value="habit">Habit</option>
          <option value="task">Task</option>
          <option value="project">Project</option>
        </select>
        <select style={s.filterSelect} value={filterPriority} onChange={(e) => { setFilterPriority(e.target.value); setPage(1); }}>
          <option value="">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        {hasFilters && (
          <button style={s.clearBtn} onClick={() => { setSearch(''); setFilterGoalType(''); setFilterPriority(''); setFilterStatus(''); setPage(1); }}>
            Clear
          </button>
        )}
      </div>

      {/* Todo list */}
      {loading ? (
        <p style={{ color: '#9ca3af', textAlign: 'center', marginTop: 40 }}>Loading…</p>
      ) : todos.length === 0 ? (
        <div style={s.emptyState}>
          <p style={{ fontSize: 14, color: '#9ca3af', margin: 0 }}>
            {hasFilters ? 'No todos match your filters.' : `No ${tab} todos yet.`}
          </p>
        </div>
      ) : (
        <>
          <div style={s.list}>
            {todos.map((t) => {
              const tags = (t as Todo & { tags?: Tag[] }).tags ?? [];
              return (
                <div key={t.id} style={s.card}>
                  <div style={s.cardTop} onClick={() => navigate(`/todos/${t.id}`)}>
                    <div style={{ flex: 1 }}>
                      <span style={s.cardTitle}>{t.title}</span>
                      {(t as Todo & { commitment_statement?: string }).commitment_statement && (
                        <p style={s.commitment}>"{(t as Todo & { commitment_statement?: string }).commitment_statement}"</p>
                      )}
                    </div>
                    <span style={{ ...s.badge, background: STATUS_COLOR[t.status] + '22', color: STATUS_COLOR[t.status] }}>
                      {TODO_STATUS_LABELS[t.status]}
                    </span>
                  </div>
                  <div style={s.cardMeta}>
                    <span style={s.chip}>{t.goal_type}</span>
                    <span style={{ ...s.chip, background: t.priority === 'high' ? '#fef2f2' : t.priority === 'medium' ? '#fffbeb' : '#f0fdf4', color: t.priority === 'high' ? '#dc2626' : t.priority === 'medium' ? '#d97706' : '#16a34a' }}>
                      {t.priority}
                    </span>
                    {tags.map((tag) => (
                      <span key={tag.id} style={{ ...s.tagPillSm, background: tag.colour + '22', color: tag.colour }}>{tag.name}</span>
                    ))}
                    <span style={{ color: '#9ca3af', fontSize: 12, marginLeft: 'auto' }}>Due {fmtDate(t.due_date)}</span>
                    <button style={s.deleteCardBtn} onClick={(e) => { e.stopPropagation(); deleteTodo(t); }} title="Archive">🗑</button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* TODO-13: pagination */}
          {totalPages > 1 && (
            <div style={s.pagination}>
              <button style={s.pageBtn} onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
              <span style={{ fontSize: 13, color: '#6b7280' }}>Page {page} of {totalPages}</span>
              <button style={s.pageBtn} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
            </div>
          )}
        </>
      )}

      {upgradeReason && <UpgradeModal reason={upgradeReason} onClose={() => setUpgradeReason(null)} />}

      {/* TODO-12: undo toast */}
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
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 24, fontWeight: 700, color: '#1a1a2e', margin: 0 },
  newBtn: { padding: '8px 16px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  tagBtn: { padding: '8px 14px', background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  tagManager: { background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: '16px', marginBottom: 16 },
  form: { background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: '20px', marginBottom: 16 },
  row2: { display: 'flex', gap: 12, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 },
  input: { padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13, width: '100%', boxSizing: 'border-box', marginBottom: 10 },
  select: { padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13 },
  textarea: { width: '100%', padding: '8px 10px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 13, resize: 'vertical', boxSizing: 'border-box', marginBottom: 12 },
  submitBtn: { padding: '9px 18px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  tagPill: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '3px 10px', borderRadius: 20, border: '1.5px solid', cursor: 'pointer', fontWeight: 600 },
  tagRemove: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, lineHeight: 1 },
  tagPillSm: { fontSize: 11, padding: '1px 7px', borderRadius: 20, fontWeight: 600 },
  tabs: { display: 'flex', gap: 4, borderBottom: '1.5px solid #f3f4f6', marginBottom: 12 },
  tab: { padding: '8px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, color: '#6b7280', borderBottom: '2px solid transparent' },
  tabActive: { color: '#4f46e5', borderBottom: '2px solid #4f46e5', fontWeight: 600 },
  filterBar: { display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' },
  searchWrap: { display: 'flex', alignItems: 'center', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8, padding: '0 10px', flex: 1, minWidth: 180 },
  searchInput: { border: 'none', outline: 'none', fontSize: 13, padding: '8px 0', width: '100%', background: 'transparent' },
  filterSelect: { padding: '7px 10px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 13, background: '#fff', cursor: 'pointer' },
  clearBtn: { padding: '7px 14px', background: '#f3f4f6', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer', color: '#6b7280' },
  list: { display: 'flex', flexDirection: 'column', gap: 10 },
  card: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '14px 16px', cursor: 'pointer' },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  cardTitle: { fontSize: 15, fontWeight: 600, color: '#1a1a2e' },
  commitment: { fontSize: 12, color: '#6b7280', margin: '3px 0 0', fontStyle: 'italic' },
  badge: { fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20, whiteSpace: 'nowrap' },
  cardMeta: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
  chip: { background: '#f3f4f6', color: '#6b7280', borderRadius: 20, padding: '2px 8px', fontSize: 11 },
  deleteCardBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#9ca3af', padding: '0 4px' },
  emptyState: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '32px', textAlign: 'center' },
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 20 },
  pageBtn: { padding: '8px 16px', background: '#f3f4f6', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
};
