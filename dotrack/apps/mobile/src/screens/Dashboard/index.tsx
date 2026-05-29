import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import { useAppSelector } from '../../store';
import type { Todo } from '@dotrack/shared';
import { TODO_STATUS_LABELS } from '@dotrack/shared';

const STATUS_COLOR: Record<string, string> = {
  draft: '#9ca3af', active: '#3b82f6', in_progress: '#8b5cf6',
  completed: '#10b981', overdue: '#ef4444', extended: '#f59e0b', abandoned: '#6b7280',
};

export default function Dashboard() {
  const user = useAppSelector((s) => s.auth.user);
  const navigation = useNavigation<any>();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/todos'), api.get('/analytics')])
      .then(([todosRes, analyticsRes]) => {
        setTodos(todosRes.data.data);
        setAnalytics(analyticsRes.data.data);
      }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const activeTodos = todos.filter((t) => ['active', 'in_progress'].includes(t.status));
  const overdueTodos = todos.filter((t) => t.status === 'overdue');
  const name = user?.name?.split(' ')[0] ?? 'there';

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#4f46e5" /></View>;

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container}>
      <Text style={s.greeting}>Good day, {name} 👋</Text>

      {/* Stats */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.statsRow}>
        {[
          { label: 'Todos', value: analytics.total_todos ?? todos.length, color: '#4f46e5' },
          { label: 'Completed', value: analytics.completed_todos ?? 0, color: '#10b981' },
          { label: 'Progress', value: `${analytics.avg_completion_pct ?? 0}%`, color: '#8b5cf6' },
          { label: 'Points', value: analytics.total_points_earned ?? 0, color: '#f59e0b' },
        ].map((stat) => (
          <View key={stat.label} style={s.statCard}>
            <Text style={[s.statVal, { color: stat.color }]}>{stat.value}</Text>
            <Text style={s.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </ScrollView>

      {overdueTodos.length > 0 && (
        <View style={s.alert}>
          <Text style={s.alertText}>⚠ {overdueTodos.length} overdue {overdueTodos.length === 1 ? 'todo' : 'todos'}</Text>
          {overdueTodos.map((t) => (
            <TouchableOpacity key={t.id} onPress={() => navigation.navigate('TodoDetail', { id: t.id })}>
              <Text style={s.alertLink}>{t.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>Active ({activeTodos.length})</Text>
      </View>

      {activeTodos.length === 0 ? (
        <Text style={s.empty}>No active todos. Create one in My Todos!</Text>
      ) : (
        activeTodos.map((t) => (
          <TouchableOpacity key={t.id} style={s.card} onPress={() => navigation.navigate('TodoDetail', { id: t.id })}>
            <View style={s.cardRow}>
              <Text style={s.cardTitle} numberOfLines={1}>{t.title}</Text>
              <View style={[s.badge, { backgroundColor: STATUS_COLOR[t.status] + '22' }]}>
                <Text style={[s.badgeText, { color: STATUS_COLOR[t.status] }]}>{TODO_STATUS_LABELS[t.status]}</Text>
              </View>
            </View>
            <View style={s.chipRow}>
              <Text style={s.chip}>{t.goal_type}</Text>
              <Text style={s.chip}>{t.priority}</Text>
              <Text style={s.dueText}>Due {t.due_date}</Text>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1, backgroundColor: '#f5f6fa' },
  container: { padding: 18 },
  greeting: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 16 },
  statsRow: { flexDirection: 'row', marginBottom: 16 },
  statCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginRight: 10, alignItems: 'center', minWidth: 80, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 2 },
  statVal: { fontSize: 22, fontWeight: '700' },
  statLabel: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  alert: { backgroundColor: '#fef2f2', borderRadius: 10, padding: 12, marginBottom: 14 },
  alertText: { color: '#991b1b', fontWeight: '600', fontSize: 13, marginBottom: 6 },
  alertLink: { color: '#dc2626', fontSize: 13, marginBottom: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#374151' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', flex: 1, marginRight: 8 },
  badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: '600' },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chip: { backgroundColor: '#f3f4f6', color: '#6b7280', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11 },
  dueText: { color: '#9ca3af', fontSize: 11, marginLeft: 'auto' },
  empty: { color: '#9ca3af', fontSize: 14, textAlign: 'center', paddingVertical: 20 },
});
