import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { MOOD_OPTIONS } from '@dotrack/shared';
import { fmtDate } from '../../utils/format';

interface HistoryEntry {
  id: string; date: string; todo_id: string; todo_title: string; goal_type: string;
  daily_status: string; actual_progress: number; progress_points: number;
  state: string; daily_note?: string;
}
interface DayPlan { todo_id: string; date: string; expected_result: string; daily_todo: string; }

const STATE_COLOR: Record<string, string> = {
  submitted: '#10b981', skipped: '#f59e0b', missed: '#ef4444', pending: '#9ca3af',
};

export default function History() {
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [dayPlans, setDayPlans] = useState<DayPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [moodFilter, setMoodFilter] = useState('');
  const [search, setSearch] = useState('');  // HIST-06
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [planRestricted, setPlanRestricted] = useState(false);
  const [historyDays, setHistoryDays] = useState<number | null>(null);

  function load(p = page) {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (moodFilter) params.set('mood', moodFilter);
    if (search) params.set('search', search);
    params.set('page', String(p));

    api.get(`/history?${params}`)
      .then(async (r) => {
        const history: HistoryEntry[] = r.data.data;
        setItems(history);
        setTotalPages(r.data.meta?.pages ?? 1);
        setHistoryDays(r.data.meta?.history_days ?? null);
        setPlanRestricted(r.data.meta?.history_days !== undefined && r.data.meta.history_days !== Infinity);

        // Fetch day plans for HIST-02 actual vs expected
        const todoIds = [...new Set(history.map((h) => h.todo_id))];
        const planResults = await Promise.allSettled(
          todoIds.map((id) => api.get(`/day-plans/todo/${id}`))
        );
        const plans: DayPlan[] = [];
        planResults.forEach((r) => {
          if (r.status === 'fulfilled') plans.push(...r.value.data.data);
        });
        setDayPlans(plans);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // HIST-06: search filter
  const filtered = useMemo(() => items.filter((item) => {
    if (!search) return true;
    return item.todo_title?.toLowerCase().includes(search.toLowerCase());
  }), [items, search]);

  function getExpected(todoId: string, date: string) {
    return dayPlans.find((p) => p.todo_id === todoId && p.date.slice(0, 10) === date.slice(0, 10));
  }

  return (
    <div style={s.page}>
      <h1 style={s.title}>History</h1>

      {/* HIST-06 search + filters */}
      <div style={s.filterBar}>
        <div style={s.searchWrap}>
          <span style={{ fontSize: 13, color: '#9ca3af', marginRight: 6 }}>🔍</span>
          <input style={s.searchInput} placeholder="Search by todo title…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <input type="date" style={s.filterInput} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" style={s.filterInput} value={to} onChange={(e) => setTo(e.target.value)} />
        <select style={s.filterInput} value={moodFilter} onChange={(e) => setMoodFilter(e.target.value)}>
          <option value="">All moods</option>
          {Object.entries(MOOD_OPTIONS).map(([k, v]) => (
            <option key={k} value={k}>{v.emoji} {v.label}</option>
          ))}
        </select>
        <button style={s.filterBtn} onClick={load}>Filter</button>
        {(from || to || moodFilter || search) && (
          <button style={s.clearBtn} onClick={() => { setFrom(''); setTo(''); setMoodFilter(''); setSearch(''); }}>Clear</button>
        )}
      </div>

      {loading ? (
        <p style={{ color: '#9ca3af', textAlign: 'center', marginTop: 40 }}>Loading…</p>
      ) : filtered.length === 0 ? (
        <div style={s.empty}>
          <p style={{ color: '#9ca3af', fontSize: 14 }}>No history found for the selected filters.</p>
        </div>
      ) : (
        <div style={s.list}>
          {filtered.map((item) => {
            const expected = getExpected(item.todo_id, item.date);
            const isExpanded = expanded === item.id;
            return (
              <div key={item.id} style={s.card}>
                {/* Header row */}
                <div style={s.cardHeader}>
                  <div style={{ flex: 1 }}>
                    <Link to={`/todos/${item.todo_id}`} style={s.todoLink}>{item.todo_title}</Link>
                    <span style={s.chip}>{item.goal_type}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: '#9ca3af' }}>{fmtDate(item.date)}</span>
                    <span style={{ ...s.stateBadge, background: STATE_COLOR[item.state] + '22', color: STATE_COLOR[item.state] }}>
                      {item.state}
                    </span>
                    {item.state === 'submitted' && (
                      <button style={s.expandBtn} onClick={() => setExpanded(isExpanded ? null : item.id)}>
                        {isExpanded ? '▲' : '▼'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick stats */}
                {item.state === 'submitted' && (
                  <div style={s.quickStats}>
                    <span>{MOOD_OPTIONS[item.daily_status as keyof typeof MOOD_OPTIONS]?.emoji} {MOOD_OPTIONS[item.daily_status as keyof typeof MOOD_OPTIONS]?.label}</span>
                    <span>Progress: <strong>{item.actual_progress}%</strong></span>
                    <span>Points: <strong>{item.progress_points}/10</strong></span>
                  </div>
                )}

                {/* HIST-02: actual vs expected — expanded */}
                {isExpanded && (
                  <div style={s.expanded}>
                    {expected ? (
                      <div style={s.avseRow}>
                        <div style={s.avseBox}>
                          <div style={s.avseLabel}>📋 Expected</div>
                          <div style={s.avseTask}>{expected.daily_todo}</div>
                          <div style={s.avseResult}>{expected.expected_result}</div>
                        </div>
                        <div style={s.avseBox}>
                          <div style={{ ...s.avseLabel, color: '#10b981' }}>✅ Actual</div>
                          <div style={s.avseTask}>{item.actual_progress}% progress · {item.progress_points}/10 pts</div>
                          {item.daily_note && <div style={s.avseResult}>"{item.daily_note}"</div>}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>
                          Actual: {item.actual_progress}% · {item.progress_points}/10 pts
                        </div>
                        {item.daily_note && <div style={{ fontSize: 13, color: '#374151', fontStyle: 'italic' }}>"{item.daily_note}"</div>}
                        <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>No day plan set for this date.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* HIST-12: pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 20 }}>
          <button style={{ padding: '8px 16px', background: '#f3f4f6', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
            onClick={() => { setPage(p => Math.max(1, p - 1)); load(Math.max(1, page - 1)); }} disabled={page === 1}>
            ← Prev
          </button>
          <span style={{ fontSize: 13, color: '#6b7280' }}>Page {page} of {totalPages}</span>
          <button style={{ padding: '8px 16px', background: '#f3f4f6', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
            onClick={() => { setPage(p => Math.min(totalPages, p + 1)); load(Math.min(totalPages, page + 1)); }} disabled={page === totalPages}>
            Next →
          </button>
        </div>
      )}

      {/* HIST-11: free plan restriction notice */}
      {planRestricted && historyDays !== null && (
        <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 10, padding: '12px 16px', marginTop: 16, fontSize: 13, color: '#92400e', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>⚠️ Free plan shows the last <strong>{historyDays} days</strong> only. Upgrade to Pro for full history.</span>
          <a href="/pricing" style={{ padding: '6px 14px', background: '#4f46e5', color: '#fff', borderRadius: 7, textDecoration: 'none', fontSize: 12, fontWeight: 600 }}>Upgrade</a>
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  title: { fontSize: 24, fontWeight: 700, color: '#1a1a2e', margin: '0 0 20px' },
  filterBar: { display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' },
  searchWrap: { display: 'flex', alignItems: 'center', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8, padding: '0 10px', flex: 1, minWidth: 180 },
  searchInput: { border: 'none', outline: 'none', fontSize: 13, padding: '8px 0', width: '100%', background: 'transparent' },
  filterInput: { padding: '7px 10px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 13, background: '#fff' },
  filterBtn: { padding: '8px 16px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  clearBtn: { padding: '7px 14px', background: '#f3f4f6', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, color: '#6b7280' },
  empty: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: 32, textAlign: 'center' },
  list: { display: 'flex', flexDirection: 'column', gap: 10 },
  card: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '14px 16px' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 },
  todoLink: { fontSize: 14, fontWeight: 600, color: '#1a1a2e', textDecoration: 'none', marginRight: 8 },
  chip: { background: '#f3f4f6', color: '#6b7280', borderRadius: 20, padding: '2px 8px', fontSize: 11 },
  stateBadge: { fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20 },
  expandBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 12 },
  quickStats: { display: 'flex', gap: 14, fontSize: 13, color: '#6b7280', marginBottom: 4 },
  expanded: { marginTop: 10, paddingTop: 10, borderTop: '1px solid #f3f4f6' },
  avseRow: { display: 'flex', gap: 12 },
  avseBox: { flex: 1, background: '#f9fafb', borderRadius: 8, padding: '10px 12px' },
  avseLabel: { fontSize: 12, fontWeight: 700, color: '#4f46e5', marginBottom: 4 },
  avseTask: { fontSize: 13, fontWeight: 600, color: '#1a1a2e', marginBottom: 4 },
  avseResult: { fontSize: 12, color: '#6b7280', fontStyle: 'italic' },
};
