import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import api from '../../services/api';
import { MOOD_OPTIONS } from '@dotrack/shared';

interface HistoryEntry {
  id: string; date: string; todo_title: string; goal_type: string;
  daily_status: string; actual_progress: number; progress_points: number;
  state: string; daily_note?: string;
}

const STATE_COLOR: Record<string, string> = {
  submitted: '#10b981', skipped: '#f59e0b', missed: '#ef4444', pending: '#9ca3af',
};

export default function History() {
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/history').then((r) => setItems(r.data.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <View style={s.center}><ActivityIndicator color="#4f46e5" size="large" /></View>;

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container}>
      <Text style={s.title}>History</Text>
      {items.length === 0 ? (
        <Text style={s.empty}>No history yet. Submit your first check-in!</Text>
      ) : items.map((item) => (
        <View key={item.id} style={s.card}>
          <View style={s.cardRow}>
            <Text style={s.todoTitle} numberOfLines={1}>{item.todo_title}</Text>
            <View style={[s.badge, { backgroundColor: STATE_COLOR[item.state] + '22' }]}>
              <Text style={[s.badgeText, { color: STATE_COLOR[item.state] }]}>{item.state}</Text>
            </View>
          </View>
          <Text style={s.date}>{item.date}</Text>
          {item.state === 'submitted' && (
            <View style={s.row}>
              <Text style={s.meta}>{MOOD_OPTIONS[item.daily_status as keyof typeof MOOD_OPTIONS]?.emoji} {MOOD_OPTIONS[item.daily_status as keyof typeof MOOD_OPTIONS]?.label}</Text>
              <Text style={s.meta}>{item.actual_progress}%</Text>
              <Text style={s.meta}>{item.progress_points}/10 pts</Text>
            </View>
          )}
          {item.daily_note ? <Text style={s.note}>"{item.daily_note}"</Text> : null}
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1, backgroundColor: '#f5f6fa' },
  container: { padding: 18 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 18 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  todoTitle: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', flex: 1, marginRight: 8 },
  badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: '600' },
  date: { fontSize: 12, color: '#9ca3af', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 12 },
  meta: { fontSize: 12, color: '#6b7280' },
  note: { fontSize: 12, color: '#374151', fontStyle: 'italic', marginTop: 4 },
  empty: { textAlign: 'center', color: '#9ca3af', fontSize: 14, marginTop: 40 },
});
