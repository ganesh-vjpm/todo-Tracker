import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import { useAppDispatch, useAppSelector } from '../../store';
import { clearCredentials } from '../../store';

export default function Settings() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation<any>();
  const user = useAppSelector((s) => s.auth.user);

  async function logout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    dispatch(clearCredentials());
  }

  async function logoutAll() {
    try { await api.post('/auth/logout-all'); } catch { /* ignore */ }
    dispatch(clearCredentials());
  }

  async function deleteAccount() {
    Alert.alert('Delete account', 'Your account will be deleted within 30 days. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await api.delete('/users/me');
        dispatch(clearCredentials());
      }},
    ]);
  }

  const rows: Array<{ label: string; onPress: () => void; destructive?: boolean }> = [
    { label: 'Sign out', onPress: logout },
    { label: 'Sign out all devices', onPress: logoutAll },
    { label: 'Delete account', onPress: deleteAccount, destructive: true },
  ];

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container}>
      <Text style={s.title}>Settings</Text>

      {/* Profile card */}
      <View style={s.profileCard}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{user?.name?.charAt(0) ?? '?'}</Text>
        </View>
        <View>
          <Text style={s.name}>{user?.name}</Text>
          <Text style={s.email}>{user?.email}</Text>
          <Text style={s.tz}>{user?.timezone}</Text>
        </View>
      </View>

      {/* Actions */}
      <View style={s.section}>
        {rows.map((row) => (
          <TouchableOpacity key={row.label} style={s.row} onPress={row.onPress}>
            <Text style={[s.rowLabel, row.destructive && { color: '#dc2626' }]}>{row.label}</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#f5f6fa' },
  container: { padding: 18 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 18 },
  profileCard: { backgroundColor: '#fff', borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#4f46e5', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  name: { fontSize: 16, fontWeight: '600', color: '#1a1a2e' },
  email: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  tz: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  section: { backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f9fafb' },
  rowLabel: { fontSize: 15, color: '#1a1a2e' },
  chevron: { fontSize: 20, color: '#9ca3af' },
});
