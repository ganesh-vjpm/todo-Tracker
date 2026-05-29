import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { fmtDate } from '../../utils/format';

interface Result {
  id: string; title: string; goal_type: string; status: string;
  priority: string; due_date: string; category?: string;
  tags?: Array<{ name: string; colour: string }>;
}

// SRCH-07: highlight matching keyword
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  return (
    <span>
      {text.slice(0, idx)}
      <mark style={{ background: '#fde68a', color: '#92400e', borderRadius: 2, padding: '0 2px' }}>
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </span>
  );
}

const RECENT_KEY = 'dotrack_recent_searches';

function getRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); } catch { return []; }
}
function addRecent(q: string) {
  const prev = getRecent().filter((s) => s !== q);
  localStorage.setItem(RECENT_KEY, JSON.stringify([q, ...prev].slice(0, 8)));
}
function clearRecent() { localStorage.removeItem(RECENT_KEY); }

const STATUS_COLOR: Record<string, string> = {
  draft: '#9ca3af', active: '#3b82f6', in_progress: '#8b5cf6',
  completed: '#10b981', overdue: '#ef4444', extended: '#f59e0b', abandoned: '#6b7280',
};

export default function Search() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>(getRecent);
  const [sort, setSort] = useState('created_at');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/todos?search=${encodeURIComponent(query)}&sort=${sort}&limit=50`);
        setResults(data.data ?? []);
      } catch { setResults([]); }
      finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, sort]);

  function handleSearch(q: string) {
    setQuery(q);
    if (q.trim()) { addRecent(q.trim()); setRecent(getRecent()); }
  }

  function useRecent(q: string) { setQuery(q); }

  return (
    <div style={s.page}>
      {/* Search bar */}
      <div style={s.searchRow}>
        <div style={s.searchBox}>
          <span style={s.icon}>🔍</span>
          <input
            ref={inputRef}
            style={s.input}
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search todos by title, category, tags, notes…"
          />
          {query && <button style={s.clearBtn} onClick={() => setQuery('')}>✕</button>}
        </div>
        {/* SRCH-06: sort */}
        <select style={s.sortSelect} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="created_at">Sort: Newest</option>
          <option value="due_date">Sort: Due date</option>
          <option value="priority">Sort: Priority</option>
          <option value="title">Sort: Title</option>
        </select>
      </div>

      {/* SRCH-08: recent searches */}
      {!query && recent.length > 0 && (
        <div style={s.recentSection}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={s.recentTitle}>Recent searches</span>
            <button style={s.clearRecentBtn} onClick={() => { clearRecent(); setRecent([]); }}>Clear</button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {recent.map((r) => (
              <button key={r} style={s.recentChip} onClick={() => useRecent(r)}>
                🕐 {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {loading && <p style={s.status}>Searching…</p>}
      {!loading && query && results.length === 0 && (
        <p style={s.status}>No todos found for "{query}"</p>
      )}
      {!loading && results.length > 0 && (
        <div>
          <p style={s.resultCount}>{results.length} result{results.length !== 1 ? 's' : ''} for "{query}"</p>
          <div style={s.list}>
            {results.map((r) => (
              <div key={r.id} style={s.card} onClick={() => navigate(`/todos/${r.id}`)}>
                <div style={s.cardTop}>
                  <span style={s.cardTitle}>
                    <Highlight text={r.title} query={query} />
                  </span>
                  <span style={{ ...s.badge, background: STATUS_COLOR[r.status] + '22', color: STATUS_COLOR[r.status] }}>
                    {r.status.replace('_', ' ')}
                  </span>
                </div>
                <div style={s.cardMeta}>
                  <span style={s.chip}>{r.goal_type}</span>
                  <span style={{ ...s.chip, color: r.priority === 'high' ? '#dc2626' : r.priority === 'medium' ? '#d97706' : '#16a34a' }}>
                    {r.priority}
                  </span>
                  {r.category && (
                    <span style={s.chip}>
                      <Highlight text={r.category} query={query} />
                    </span>
                  )}
                  {r.tags?.map((tag) => (
                    <span key={tag.name} style={{ ...s.chip, background: tag.colour + '22', color: tag.colour }}>
                      {tag.name}
                    </span>
                  ))}
                  <span style={s.due}>Due {fmtDate(r.due_date)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!query && recent.length === 0 && (
        <div style={s.emptyState}>
          <span style={{ fontSize: 40 }}>🔍</span>
          <p style={{ fontSize: 15, color: '#6b7280', marginTop: 12 }}>Search across all your todos, tags, and categories</p>
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  searchRow: { display: 'flex', gap: 10, marginBottom: 20, alignItems: 'center' },
  searchBox: { flex: 1, display: 'flex', alignItems: 'center', background: '#fff', border: '2px solid #4f46e5', borderRadius: 12, padding: '0 14px', gap: 10 },
  icon: { fontSize: 16, color: '#9ca3af', flexShrink: 0 },
  input: { flex: 1, border: 'none', outline: 'none', fontSize: 16, padding: '13px 0', background: 'transparent' },
  clearBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 18 },
  sortSelect: { padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 13, background: '#fff', cursor: 'pointer', whiteSpace: 'nowrap' },
  recentSection: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '14px 16px', marginBottom: 16 },
  recentTitle: { fontSize: 12, fontWeight: 700, color: '#374151' },
  clearRecentBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#9ca3af' },
  recentChip: { padding: '6px 12px', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 20, cursor: 'pointer', fontSize: 13, color: '#374151' },
  status: { color: '#9ca3af', textAlign: 'center', marginTop: 40, fontSize: 14 },
  resultCount: { fontSize: 13, color: '#6b7280', margin: '0 0 12px' },
  list: { display: 'flex', flexDirection: 'column', gap: 10 },
  card: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '14px 16px', cursor: 'pointer' },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 15, fontWeight: 600, color: '#1a1a2e' },
  badge: { fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20, whiteSpace: 'nowrap' },
  cardMeta: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' },
  chip: { background: '#f3f4f6', color: '#6b7280', borderRadius: 20, padding: '2px 8px', fontSize: 11 },
  due: { color: '#9ca3af', fontSize: 12, marginLeft: 'auto' },
  emptyState: { textAlign: 'center', marginTop: 60 },
};
