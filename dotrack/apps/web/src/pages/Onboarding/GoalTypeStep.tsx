import { useState } from 'react';
import { GOAL_TYPES } from '@dotrack/shared';
import type { GoalType } from '@dotrack/shared';

interface Props { onNext: (goalType: GoalType) => void; }

export default function GoalTypeStep({ onNext }: Props) {
  const [selected, setSelected] = useState<GoalType | null>(null);

  return (
    <div style={s.wrap}>
      <div style={s.icon}>🚀</div>
      <h2 style={s.heading}>What's your first goal?</h2>
      <p style={s.sub}>Choose a goal type to create your first todo. You can add more later.</p>
      <div style={s.cards}>
        {(Object.entries(GOAL_TYPES) as [GoalType, { label: string; description: string }][]).map(([type, info]) => (
          <button
            key={type}
            style={{ ...s.card, ...(selected === type ? s.cardActive : {}) }}
            onClick={() => setSelected(type)}
          >
            <strong style={{ fontSize: 15 }}>{info.label}</strong>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#6b7280', lineHeight: 1.5 }}>{info.description}</p>
          </button>
        ))}
      </div>
      <button
        style={{ ...s.btn, opacity: selected ? 1 : 0.5 }}
        onClick={() => selected && onNext(selected)}
        disabled={!selected}
      >
        Continue
      </button>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { textAlign: 'center', padding: '0 8px' },
  icon: { fontSize: 48, marginBottom: 16 },
  heading: { fontSize: 22, fontWeight: 700, color: '#1a1a2e', margin: '0 0 10px' },
  sub: { color: '#6b7280', lineHeight: 1.6, margin: '0 0 20px', fontSize: 14 },
  cards: { display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 },
  card: { textAlign: 'left', padding: 14, border: '2px solid #e5e7eb', borderRadius: 10, background: '#fff', cursor: 'pointer' },
  cardActive: { borderColor: '#4f46e5', background: '#eef2ff' },
  btn: { width: '100%', padding: '14px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 600, cursor: 'pointer' },
};
