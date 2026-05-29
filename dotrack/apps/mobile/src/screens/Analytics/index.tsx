import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import api from '../../services/api';
import type { OverallAnalytics } from '@dotrack/shared';

export default function Analytics() {
  const [data, setData] = useState<OverallAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics').then((r) => setData(r.data.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <View style={s.center}><ActivityIndicator color="#4f46e5" size="large" /></View>;

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container}>
      <Text style={s.title}>Analytics</Text>

      {data ? (
        <>
          <View style={s.grid}>
            {[
              { label: 'Total', value: data.total_todos, color: '#4f46e5' },
              { label: 'Done', value: data.completed_todos, color: '#10b981' },
              { label: 'Dropped', value: data.abandoned_todos, color: '#9ca3af' },
              { label: 'Avg %', value: `${data.avg_completion_pct}%`, color: '#8b5cf6' },
            ].map((s2) => (
              <View key={s2.label} style={s.statCard}>
                <Text style={[s.statVal, { color: s2.color }]}>{s2.value}</Text>
                <Text style={s.statLabel}>{s2.label}</Text>
              </View>
            ))}
          </View>

          <View style={s.pointsCard}>
            <Text style={s.pointsLabel}>Total points earned</Text>
            <Text style={[s.pointsVal, { color: '#f59e0b' }]}>{data.total_points_earned}</Text>
          </View>

          {(data.best_day || data.worst_day) && (
            <View style={s.daysRow}>
              {data.best_day ? (
                <View style={[s.dayCard, { borderColor: '#bbf7d0' }]}>
                  <Text style={{ fontSize: 20 }}>🏆</Text>
                  <Text style={s.dayLabel}>Best day</Text>
                  <Text style={s.dayDate}>{data.best_day}</Text>
                </View>
              ) : null}
              {data.worst_day ? (
                <View style={[s.dayCard, { borderColor: '#fecaca' }]}>
                  <Text style={{ fontSize: 20 }}>📉</Text>
                  <Text style={s.dayLabel}>Worst day</Text>
                  <Text style={s.dayDate}>{data.worst_day}</Text>
                </View>
              ) : null}
            </View>
          )}
        </>
      ) : (
        <Text style={s.empty}>No data yet. Start tracking your goals!</Text>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1, backgroundColor: '#f5f6fa' },
  container: { padding: 18 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  statVal: { fontSize: 24, fontWeight: '700' },
  statLabel: { fontSize: 11, color: '#9ca3af', marginTop: 3 },
  pointsCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  pointsLabel: { fontSize: 14, fontWeight: '600', color: '#374151' },
  pointsVal: { fontSize: 26, fontWeight: '700' },
  daysRow: { flexDirection: 'row', gap: 10 },
  dayCard: { flex: 1, backgroundColor: '#fff', borderWidth: 1.5, borderRadius: 12, padding: 14, alignItems: 'center', gap: 4 },
  dayLabel: { fontSize: 12, fontWeight: '600', color: '#374151' },
  dayDate: { fontSize: 12, color: '#6b7280' },
  empty: { textAlign: 'center', color: '#9ca3af', fontSize: 14, marginTop: 40 },
});
