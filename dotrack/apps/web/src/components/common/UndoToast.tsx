import { useEffect } from 'react';

interface Props {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  duration?: number;
  index?: number; // UNDO-07: stack position (0 = bottom)
}

export default function UndoToast({ message, onUndo, onDismiss, duration = 5000, index = 0 }: Props) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [onDismiss, duration]);

  return (
    <div style={{ ...s.toast, bottom: 28 + index * 58 }}>
      <span style={s.msg}>{message}</span>
      <button style={s.undoBtn} onClick={onUndo}>Undo</button>
      <button style={s.closeBtn} onClick={onDismiss}>✕</button>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  toast: {
    position: 'fixed', left: '50%', transform: 'translateX(-50%)',
    background: '#1a1a2e', color: '#fff', borderRadius: 10, padding: '12px 16px',
    display: 'flex', alignItems: 'center', gap: 12, zIndex: 9999,
    boxShadow: '0 4px 20px rgba(0,0,0,0.25)', fontSize: 14, whiteSpace: 'nowrap',
    transition: 'bottom 0.2s ease',
  },
  msg: { flex: 1 },
  undoBtn: { padding: '5px 12px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 700 },
  closeBtn: { background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 16 },
};
