import { useEffect, useRef, useState } from 'react';
import api from '../../services/api';

interface Props { todoId: string; }

type Phase = 'idle' | 'work' | 'break';

export default function FocusTimer({ todoId }: Props) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [workMins, setWorkMins] = useState(25);
  const [breakMins, setBreakMins] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [points, setPoints] = useState(5);
  const [showPoints, setShowPoints] = useState(false);
  const [history, setHistory] = useState<Array<{ id: string; duration_minutes: number; points_earned: number; started_at: string }>>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    api.get('/focus/active').then((r) => {
      if (r.data.data) {
        const s = r.data.data;
        setSessionId(s.id);
        setPhase('work');
        const elapsed = Math.floor((Date.now() - new Date(s.started_at).getTime()) / 1000);
        setSecondsLeft(Math.max(0, s.work_minutes * 60 - elapsed));
      }
    }).catch(() => {});
    api.get('/focus/history').then((r) => setHistory(r.data.data.slice(0, 5))).catch(() => {});
  }, []);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if ((phase === 'work' || phase === 'break') && !paused) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current!);
            if (phase === 'work') {
              setPhase('break');
              setSecondsLeft(breakMins * 60);
              setShowPoints(true);
            } else {
              setPhase('idle');
            }
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [phase, paused, breakMins]);

  function fmt(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  async function start() {
    const { data } = await api.post('/focus/start', { todo_id: todoId, work_minutes: workMins, break_minutes: breakMins });
    setSessionId(data.data.id);
    setPhase('work');
    setSecondsLeft(workMins * 60);
    setPaused(false);
  }

  async function pause() {
    if (!sessionId) return;
    await api.post(`/focus/${sessionId}/pause`);
    setPaused(true);
  }

  async function resume() {
    if (!sessionId) return;
    await api.post(`/focus/${sessionId}/resume`);
    setPaused(false);
  }

  async function cancel() {
    if (sessionId) await api.post(`/focus/${sessionId}/cancel`);
    reset();
  }

  async function complete() {
    if (!sessionId) return;
    const { data } = await api.post(`/focus/${sessionId}/complete`, { points_earned: points });
    setHistory((prev) => [data.data, ...prev].slice(0, 5));
    setShowPoints(false);
    reset();
  }

  function reset() {
    setSessionId(null);
    setPhase('idle');
    setSecondsLeft(0);
    setPaused(false);
    setShowPoints(false);
  }

  const pct = phase === 'work'
    ? ((workMins * 60 - secondsLeft) / (workMins * 60)) * 100
    : phase === 'break'
    ? ((breakMins * 60 - secondsLeft) / (breakMins * 60)) * 100
    : 0;

  return (
    <div>
      <h3 style={s.heading}>Focus Timer</h3>
      <p style={s.sub}>25-minute Pomodoro timer for deep work. Silences non-critical notifications.</p>

      {/* Timer display */}
      <div style={s.timerWrap}>
        <svg width={160} height={160} style={{ display: 'block', margin: '0 auto' }}>
          <circle cx={80} cy={80} r={70} fill="none" stroke="#f3f4f6" strokeWidth={10} />
          <circle cx={80} cy={80} r={70} fill="none"
            stroke={phase === 'work' ? '#4f46e5' : phase === 'break' ? '#10b981' : '#e5e7eb'}
            strokeWidth={10}
            strokeDasharray={`${2 * Math.PI * 70}`}
            strokeDashoffset={`${2 * Math.PI * 70 * (1 - pct / 100)}`}
            strokeLinecap="round"
            style={{ transform: 'rotate(-90deg)', transformOrigin: 'center', transition: 'stroke-dashoffset 1s linear' }}
          />
          <text x={80} y={76} textAnchor="middle" fill="#1a1a2e" fontSize={28} fontWeight={700} fontFamily="monospace">
            {phase === 'idle' ? `${workMins}:00` : fmt(secondsLeft)}
          </text>
          <text x={80} y={98} textAnchor="middle" fill="#9ca3af" fontSize={12}>
            {phase === 'idle' ? 'Ready' : phase === 'work' ? 'Focus' : 'Break'}
          </text>
        </svg>
      </div>

      {/* Controls */}
      {phase === 'idle' && (
        <div>
          <div style={s.configRow}>
            <div style={s.configField}>
              <label style={s.configLabel}>Work (min)</label>
              <input type="number" min={1} max={90} style={s.configInput} value={workMins}
                onChange={(e) => setWorkMins(Number(e.target.value))} />
            </div>
            <div style={s.configField}>
              <label style={s.configLabel}>Break (min)</label>
              <input type="number" min={1} max={30} style={s.configInput} value={breakMins}
                onChange={(e) => setBreakMins(Number(e.target.value))} />
            </div>
          </div>
          <button style={s.startBtn} onClick={start}>▶ Start focus session</button>
        </div>
      )}

      {phase === 'work' && (
        <div style={s.btnRow}>
          {!paused
            ? <button style={s.secondaryBtn} onClick={pause}>⏸ Pause</button>
            : <button style={s.startBtn} onClick={resume}>▶ Resume</button>}
          <button style={s.cancelBtn} onClick={cancel}>✕ Cancel</button>
        </div>
      )}

      {phase === 'break' && !showPoints && (
        <div style={s.btnRow}>
          <button style={s.secondaryBtn} onClick={() => { setPhase('idle'); reset(); }}>Skip break</button>
          <button style={s.cancelBtn} onClick={cancel}>End session</button>
        </div>
      )}

      {/* FOCUS-04: Points prompt after work phase */}
      {showPoints && (
        <div style={s.pointsPrompt}>
          <p style={{ fontWeight: 600, fontSize: 14, color: '#1a1a2e', margin: '0 0 10px' }}>
            🎉 Work session complete! How many points did you earn? (0–10)
          </p>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            {[0,1,2,3,4,5,6,7,8,9,10].map((v) => (
              <button key={v} style={{ ...s.pointBtn, ...(points === v ? s.pointBtnActive : {}) }}
                onClick={() => setPoints(v)}>{v}</button>
            ))}
          </div>
          <button style={s.startBtn} onClick={complete}>Save & take break</button>
        </div>
      )}

      {/* FOCUS-05: Session history */}
      {history.length > 0 && (
        <div style={s.historySection}>
          <h4 style={s.historyTitle}>Recent sessions</h4>
          {history.map((h) => (
            <div key={h.id} style={s.historyRow}>
              <span style={{ fontSize: 12, color: '#6b7280' }}>{new Date(h.started_at).toLocaleDateString()}</span>
              <span style={{ fontSize: 12, color: '#374151' }}>{h.duration_minutes} min</span>
              <span style={{ fontSize: 12, color: '#4f46e5', fontWeight: 600 }}>{h.points_earned ?? 0} pts</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  heading: { fontSize: 16, fontWeight: 700, color: '#1a1a2e', margin: '0 0 4px' },
  sub: { fontSize: 13, color: '#9ca3af', margin: '0 0 20px' },
  timerWrap: { marginBottom: 20 },
  configRow: { display: 'flex', gap: 16, marginBottom: 16, justifyContent: 'center' },
  configField: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 },
  configLabel: { fontSize: 12, fontWeight: 600, color: '#374151' },
  configInput: { width: 64, padding: '6px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 14, textAlign: 'center' },
  startBtn: { width: '100%', padding: '12px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: 700 },
  btnRow: { display: 'flex', gap: 10 },
  secondaryBtn: { flex: 1, padding: '11px', background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  cancelBtn: { flex: 1, padding: '11px', background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  pointsPrompt: { background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 12, padding: '16px', marginTop: 16 },
  pointBtn: { width: 34, height: 34, border: '1.5px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13 },
  pointBtnActive: { background: '#4f46e5', color: '#fff', borderColor: '#4f46e5', fontWeight: 700 },
  historySection: { marginTop: 20, borderTop: '1px solid #f3f4f6', paddingTop: 14 },
  historyTitle: { fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 10px' },
  historyRow: { display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f9fafb' },
};
