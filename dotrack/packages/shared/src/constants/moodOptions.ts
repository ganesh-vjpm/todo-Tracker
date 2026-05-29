import type { DailyStatus } from '../types/checkin.types';

export const MOOD_OPTIONS: Record<DailyStatus, { label: string; emoji: string; score: number }> = {
  great: { label: 'Great', emoji: '🚀', score: 5 },
  good: { label: 'Good', emoji: '😊', score: 4 },
  nice: { label: 'Nice', emoji: '🙂', score: 3 },
  bad: { label: 'Bad', emoji: '😞', score: 2 },
  worse: { label: 'Worse', emoji: '😣', score: 1 },
};
