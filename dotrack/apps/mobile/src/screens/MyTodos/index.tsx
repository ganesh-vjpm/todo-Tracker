import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput, Modal, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import type { Todo } from '@dotrack/shared';
import { TODO_STATUS_LABELS } from '@dotrack/shared';

const STATUS_COLOR: Record<string, string> = {
  draft: '#9ca3af', active: '#3b82f6', in_progress: '#8b5cf6',
  completed: '#10b981', overdue: '#ef4444', extended: '#f59e0b', abandoned: '#6b7280',
};

type Tab = 'active' | 'completed' | 'archived';

export default function MyTodos() {
  const navigation = useNavigation<any>();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [tab, setTab] = useState<Tab>('active');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', goal_type: 'habit', priority: 'medium', due_date: '', category: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/todos').then((r) => setTodos(r.data.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = todos.filter((t) => {
    if (tab === 'active') return ['draft', 'active', 'in_progress', 'overdue', 'extended'].includes(t.status);
    if (tab === 'completed') return t.status === 'completed';
    return t.status === 'abandoned';
  });

  async function createTodo() {
    if (!form.title || !form.due_date) { Alert.alert('Error', 'Title and due date are required'); return; }
    setSaving(true);
    try {
      const { data } = await api.post('/todos', form);
      setTodos((prev) => [data.data, ...prev]);
      setShowModal(false);
      setForm({ title: '', goal_type: 'habit', priority: 'medium', due_date: '', category: '' });
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error ?? 'Failed to create todo');
    } finally { setSaving(false); }
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>My Todos</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => setShowModal(true)}>
          <Text style={s.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {(['active', 'completed', 'archived'] as Tab[]).map((t) => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabTextActive]}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? <ActivityIndicator style={{ marginTop: 40 }} color="#4f46e5" /> : (
        <ScrollView>
          {filtered.length === 0 ? (
            <Text style={s.empty}>No {tab} todos.</Text>
          ) : filtered.map((t) => (
            <TouchableOpacity key={t.id} style={s.card} onPress={() => navigation.navigate('TodoDetail', { id: t.id })}>
              <View style={s.cardRow}>
                <Text style={s.cardTitle} numberOfLines={2}>{t.title}</Text>
                <View style={[s.badge, { backgroundColor: STATUS_COLOR[t.status] + '22' }]}>
                  <Text style={[s.badgeText, { color: STATUS_COLOR[t.status] }]}>{TODO_STATUS_LABELS[t.status]}</Text>
                </View>
              </View>
              <View style={s.chipRow}>
                <Text style={s.chip}>{t.goal_type}</Text>
                <Text style={s.chip}>{t.priority}</Text>
                {t.category ? <Text style={s.chip}>{t.category}</Text> : null}
                <Text style={s.dueText}>Due {t.due_date}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Create modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowModal(false)}>
        <View style={s.modal}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>New Todo</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}><Text style={s.closeBtn}>✕</Text></TouchableOpacity>
          </View>
          <ScrollView>
            <Text style={s.label}>Title</Text>
            <TextInput style={s.input} value={form.title} onChangeText={(v) => setForm((f) => ({ ...f, title: v }))} placeholder="What's your goal?" />
            <Text style={s.label}>Due date (YYYY-MM-DD)</Text>
            <TextInput style={s.input} value={form.due_date} onChangeText={(v) => setForm((f) => ({ ...f, due_date: v }))} placeholder="2025-12-31" />
            <Text style={s.label}>Category (optional)</Text>
            <TextInput style={s.input} value={form.category} onChangeText={(v) => setForm((f) => ({ ...f, category: v }))} placeholder="e.g. Health, Work" />
            <TouchableOpacity style={s.submitBtn} onPress={createTodo} disabled={saving}>
              <Text style={s.submitBtnText}>{saving ? 'Creating…' : 'Create Todo'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, paddingBottom: 10 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e' },
  addBtn: { backgroundColor: '#4f46e5', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 7 },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  tabs: { flexDirection: 'row', paddingHorizontal: 18, gap: 4, marginBottom: 10 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f3f4f6' },
  tabActive: { backgroundColor: '#4f46e5' },
  tabText: { fontSize: 13, color: '#6b7280' },
  tabTextActive: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginHorizontal: 18, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', flex: 1, marginRight: 8 },
  badge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: '600' },
  chipRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  chip: { backgroundColor: '#f3f4f6', color: '#6b7280', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, fontSize: 11 },
  dueText: { color: '#9ca3af', fontSize: 11 },
  empty: { textAlign: 'center', color: '#9ca3af', fontSize: 14, marginTop: 40 },
  modal: { flex: 1, padding: 20, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a2e' },
  closeBtn: { fontSize: 20, color: '#9ca3af' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 5, marginTop: 12 },
  input: { borderWidth: 1.5, borderColor: '#e5e7eb', borderRadius: 9, padding: 11, fontSize: 14, backgroundColor: '#fff' },
  submitBtn: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 20 },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
