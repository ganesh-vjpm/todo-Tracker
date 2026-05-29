interface Props { onNext: () => void; }

const STEPS = [
  {
    icon: '📝',
    title: 'Create a todo',
    desc: 'Set a goal with a due date. Add a day-by-day plan with what you\'ll do each day and what result you expect.',
  },
  {
    icon: '✅',
    title: 'Check in every evening',
    desc: 'Each evening, log your actual progress, rate yourself 0–10 points, and note your mood (Great → Worse).',
  },
  {
    icon: '📊',
    title: 'Progress points (0–10)',
    desc: 'Points are entirely self-reported. Completion % = points earned ÷ max possible points × 100. Be honest — the data is only for you.',
  },
  {
    icon: '🎯',
    title: 'Actual vs Expected',
    desc: 'Each day has an expected result you set upfront. After check-in, DoTrack shows whether you hit it, helping you spot patterns.',
  },
  {
    icon: '🔥',
    title: 'Build streaks',
    desc: 'For habit todos, each consecutive check-in grows your streak. Skipping a day resets it — but you get a grace period until 6 AM.',
  },
];

export default function HowItWorksStep({ onNext }: Props) {
  return (
    <div style={s.wrap}>
      <div style={s.icon}>💡</div>
      <h2 style={s.heading}>How DoTrack works</h2>
      <p style={s.sub}>5 concepts to know before you start:</p>

      <div style={s.steps}>
        {STEPS.map((step, i) => (
          <div key={i} style={s.step}>
            <div style={s.stepIcon}>{step.icon}</div>
            <div>
              <div style={s.stepTitle}>{step.title}</div>
              <div style={s.stepDesc}>{step.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <button style={s.btn} onClick={onNext}>Got it — let's start!</button>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { textAlign: 'center' },
  icon: { fontSize: 40, marginBottom: 12 },
  heading: { fontSize: 22, fontWeight: 700, color: '#1a1a2e', margin: '0 0 6px' },
  sub: { fontSize: 14, color: '#6b7280', margin: '0 0 18px' },
  steps: { display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left', marginBottom: 24 },
  step: { display: 'flex', gap: 12, background: '#f9fafb', borderRadius: 10, padding: '12px 14px', alignItems: 'flex-start' },
  stepIcon: { fontSize: 22, flexShrink: 0, marginTop: 1 },
  stepTitle: { fontSize: 14, fontWeight: 700, color: '#1a1a2e', marginBottom: 3 },
  stepDesc: { fontSize: 13, color: '#6b7280', lineHeight: 1.5 },
  btn: { width: '100%', padding: '14px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 600, cursor: 'pointer' },
};
