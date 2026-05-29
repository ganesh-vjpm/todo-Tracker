import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import type { Todo, DailyCheckIn } from '@dotrack/shared';
import { TODO_STATUS_LABELS, MOOD_OPTIONS } from '@dotrack/shared';

const STATUS_COLOR: Record<string, string> = {
  draft: '#9ca3af', active: '#3b82f6', in_progress: '#8b5cf6',
  completed: '#10b981', overdue: '#ef4444', extended: '#f59e0b', abandoned: '#6b7280',
};

type Tab = 'overview' | 'checkin' | 'progress';

export default function TodoDetail() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { id } = route.params as { id: string };
  const [todo, setTodo] = useState<Todo | null>(null);
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([]);
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [checkInForm, setCheckInForm] = useState({
    date: new Date().toISOString().split('T')[0],
    actual_progress: 50,
    progress_points: 5,
    daily_status: 'good' as DailyCheckIn['daily_status'],
    daily_note: '',
  });
  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/todos/${id}`),
      api.get(`/check-ins/todo/${id}`),
    ]).then(([todoRes, ciRes]) => {
      setTodo(todoRes.data.data);
      setCheckIns(ciRes.data.data);
    }).catch(() => navigation.goBack())
      .finally(() => setLoading(false));
  }, [id]);

  async function submitCheckIn() {
    setSaving(true);
    try {
      const { data } = await api.post('/check-ins', { todo_id: id, ...checkInForm });
      setCheckIns((prev) => {
        const idx = prev.findIndex((c) => c.date === data.data.date);
        if (idx !== -1) { const next = [...prev]; next[idx] = data.data; return next; }
        return [...prev, data.data];
      });
      setShowCheckInForm(false);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error ?? 'Check-in failed');
    } finally { setSaving(false); }
  }

  async function handleOverdue(action: 'extend' | 'give_up', newDate?: string) {
    try {
      const { data } = await api.post(`/todos/${id}/overdue`, { action, new_due_date: newDate });
      setTodo(data.data);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error ?? 'Action failed');
    }
  }

  if (loading) return <View style={s.center}><ActivityIndicator color="#4f46e5" size="large" /></View>;
  if (!todo) return null;

  const submitted = checkIns.filter((c) => c.state === 'submitted');
  const totalPoints = submitted.reduce((a, c) => a + c.progress_points, 0);
  const completionPct = submitted.length > 0 ? Math.round(totalPoints / (submitted.length * 10) * 100) : 0;

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>{todo.title}</Text>
        <View style={[s.badge, { backgroundColor: STATUS_COLOR[todo.status] + '22' }]}>
          <Text style={[s.badgeText, { color: STATUS_COLOR[todo.status] }]}>{TODO_STATUS_LABELS[todo.status]}</Text>
        </View>
      </View>
      {todo.description ? <Text style={s.desc}>{todo.description}</Text> : null}
      <View style={s.metaRow}>
        <Text style={s.chip}>{todo.goal_type}</Text>
        <Text style={s.chip}>{todo.priority}</Text>
        {todo.category ? <Text style={s.chip}>{todo.category}</Text> : null}
        <Text style={s.dueText}>Due {todo.due_date}</Text>
      </View>

      {/* Overdue action */}
      {todo.status === 'overdue' && (
        <View style={s.overdueBar}>
          <Text style={s.overdueText}>This todo is overdue. What would you like to do?</Text>
          <View style={s.overdueRow}>
            <TouchableOpacity style={s.extendBtn} onPress={() => {
              Alert.prompt('Extend', 'New due date (YYYY-MM-DD):', (d) => { if (d) handleOverdue('extend', d); });
            }}>
              <Text style={s.extendBtnText}>Extend</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.giveUpBtn} onPress={() => handleOverdue('give_up')}>
              <Text style={s.giveUpBtnText}>Give up</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Tabs */}
      <View style={s.tabs}>
        {(['overview', 'checkin', 'progress'] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabTextActive]}>
              {t === 'checkin' ? 'Check-in' : t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab content */}
      {tab === 'overview' && (
        <View>
          <Text style={s.meta2}>Created {new Date(todo.created_at).toLocaleDateString()}</Text>
          <Text style={s.meta2}>{checkIns.length} check-ins recorded</Text>
        </View>
      )}

      {tab === 'checkin' && (
        <View>
          <TouchableOpacity style={s.addBtn} onPress={() => setShowCheckInForm((v) => !v)}>
            <Text style={s.addBtnText}>{showCheckInForm ? 'Cancel' : '+ Check in today'}</Text>
          </TouchableOpacity>

          {showCheckInForm && (
            <View style={s.form}>
              <Text style={s.label}>Progress: {checkInForm.actual_progress}%</Text>
              <Text style={{ fontSize: 12, color: '#9ca3af', marginBottom: 2 }}>0 ─────────────────────── 100</Text>
              <View style={s.sliderRow}>
                {[0, 25, 50, 75, 100].map((v) => (
                  <TouchableOpacity key={v} style={[s.sliderBtn, checkInForm.actual_progress === v && s.sliderBtnActive]} onPress={() => setCheckInForm((f) => ({ ...f, actual_progress: v }))}>
                    <Text style={{ fontSize: 12, color: checkInForm.actual_progress === v ? '#fff' : '#6b7280' }}>{v}%</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.label}>Points: {checkInForm.progress_points}/10</Text>
              <View style={s.sliderRow}>
                {[1,2,3,4,5,6,7,8,9,10].map((v) => (
                  <TouchableOpacity key={v} style={[s.sliderBtn, checkInForm.progress_points === v && s.sliderBtnActive]} onPress={() => setCheckInForm((f) => ({ ...f, progress_points: v }))}>
                    <Text style={{ fontSize: 12, color: checkInForm.progress_points === v ? '#fff' : '#6b7280' }}>{v}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.label}>Mood</Text>
              <View style={s.moodRow}>
                {(Object.keys(MOOD_OPTIONS) as (keyof typeof MOOD_OPTIONS)[]).map((mood) => (
                  <TouchableOpacity key={mood} style={[s.moodBtn, checkInForm.daily_status === mood && s.moodBtnActive]} onPress={() => setCheckInForm((f) => ({ ...f, daily_status: mood as DailyCheckIn['daily_status'] }))}>
                    <Text style={{ fontSize: 20 }}>{MOOD_OPTIONS[mood].emoji}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput style={s.noteInput} value={checkInForm.daily_note} onChangeText={(v) => setCheckInForm((f) => ({ ...f, daily_note: v }))} placeholder="Note (optional)…" multiline />
              <TouchableOpacity style={s.submitBtn} onPress={submitCheckIn} disabled={saving}>
                <Text style={s.submitBtnText}>{saving ? 'Saving…' : 'Submit'}</Text>
              </TouchableOpacity>
            </View>
          )}

          {[...checkIns].reverse().slice(0, 7).map((ci) => (
            <View key={ci.id} style={s.ciCard}>
              <View style={s.ciRow}>
                <Text style={s.ciDate}>{ci.date}</Text>
                <Text style={{ fontSize: 12, color: ci.state === 'submitted' ? '#10b981' : ci.state === 'missed' ? '#ef4444' : '#f59e0b', fontWeight: '600' }}>{ci.state}</Text>
              </View>
              {ci.state === 'submitted' && (
                <View style={s.ciMeta}>
                  <Text style={s.ciMetaText}>{MOOD_OPTIONS[ci.daily_status]?.emoji} {ci.actual_progress}% · {ci.progress_points}/10 pts</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {tab === 'progress' && (
        <View>
          <View style={s.progressCards}>
            <View style={s.progressCard}><Text style={[s.bigNum, { color: '#4f46e5' }]}>{completionPct}%</Text><Text style={s.bigLabel}>Completion</Text></View>
            <View style={s.progressCard}><Text style={[s.bigNum, { color: '#f59e0b' }]}>{totalPoints}</Text><Text style={s.bigLabel}>Points</Text></View>
            <View style={s.progressCard}><Text style={[s.bigNum, { color: '#10b981' }]}>{submitted.length}</Text><Text style={s.bigLabel}>Days done</Text></View>
          </View>
          <View style={s.barBg}>
            <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: '#4f46e5', borderRadius: 8, width: `${completionPct}%` as any }} />
          </View>
          <Text style={{ textAlign: 'center', color: '#9ca3af', fontSize: 13, marginTop: 6 }}>{completionPct}% overall progress</Text>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1, backgroundColor: '#f5f6fa' },
  container: { padding: 18 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '700', color: '#1a1a2e', flex: 1, marginRight: 10 },
  badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  desc: { color: '#6b7280', fontSize: 13, marginBottom: 10 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14, flexWrap: 'wrap' },
  chip: { backgroundColor: '#f3f4f6', color: '#6b7280', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11 },
  dueText: { color: '#9ca3af', fontSize: 11 },
  overdueBar: { backgroundColor: '#fef2f2', borderRadius: 10, padding: 12, marginBottom: 14 },
  overdueText: { color: '#991b1b', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  overdueRow: { flexDirection: 'row', gap: 10 },
  extendBtn: { backgroundColor: '#fef3c7', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 7 },
  extendBtnText: { color: '#d97706', fontWeight: '600', fontSize: 13 },
  giveUpBtn: { backgroundColor: '#fef2f2', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 7 },
  giveUpBtnText: { color: '#dc2626', fontWeight: '600', fontSize: 13 },
  tabs: { flexDirection: 'row', gap: 6, marginBottom: 16 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f3f4f6' },
  tabActive: { backgroundColor: '#4f46e5' },
  tabText: { fontSize: 13, color: '#6b7280' },
  tabTextActive: { color: '#fff', fontWeight: '600' },
  meta2: { fontSize: 13, color: '#9ca3af', marginBottom: 6 },
  addBtn: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 12, alignItems: 'center', marginBottom: 14 },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  form: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 8 },
  sliderRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 4 },
  sliderBtn: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#f3f4f6' },
  sliderBtnActive: { backgroundColor: '#4f46e5' },
  moodRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  moodBtn: { borderRadius: 8, padding: 8, backgroundColor: '#f3f4f6' },
  moodBtnActive: { backgroundColor: '#eef2ff' },
  noteInput: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 10, fontSize: 13, marginBottom: 10 },
  submitBtn: { backgroundColor: '#4f46e5', borderRadius: 8, padding: 12, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  ciCard: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 8 },
  ciRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ciDate: { fontSize: 13, fontWeight: '600', color: '#1a1a2e' },
  ciMeta: { marginTop: 4 },
  ciMetaText: { fontSize: 12, color: '#6b7280' },
  progressCards: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  progressCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14, alignItems: 'center' },
  bigNum: { fontSize: 28, fontWeight: '700' },
  bigLabel: { fontSize: 11, color: '#9ca3af', marginTop: 3 },
  barBg: { height: 12, backgroundColor: '#f3f4f6', borderRadius: 8, overflow: 'hidden' },
});
