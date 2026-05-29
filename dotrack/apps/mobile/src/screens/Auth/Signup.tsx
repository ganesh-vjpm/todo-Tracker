import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import { useAppDispatch } from '../../store';
import { setCredentials } from '../../store';

export default function Signup() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation<any>();
  const [form, setForm] = useState({ name: '', email: '', password: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  const [loading, setLoading] = useState(false);

  const set = (field: string) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  async function handleSignup() {
    if (!form.name || !form.email || !form.password) { Alert.alert('Error', 'All fields are required'); return; }
    if (form.password.length < 8) { Alert.alert('Error', 'Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/signup', { ...form, acceptedTerms: true });
      dispatch(setCredentials({
        user: data.data.user,
        accessToken: data.data.tokens.accessToken,
        refreshToken: data.data.tokens.refreshToken,
      }));
    } catch (err: any) {
      Alert.alert('Signup failed', err.response?.data?.error ?? 'Please try again');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.logo}>DoTrack</Text>
      <Text style={s.subtitle}>Create your account</Text>
      <TextInput style={s.input} placeholder="Full name" value={form.name} onChangeText={set('name')} autoCapitalize="words" />
      <TextInput style={s.input} placeholder="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={s.input} placeholder="Password (8+ characters)" value={form.password} onChangeText={set('password')} secureTextEntry />
      <TouchableOpacity style={s.btn} onPress={handleSignup} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Create account</Text>}
      </TouchableOpacity>
      <TouchableOpacity style={s.secondaryBtn} onPress={() => navigation.navigate('Login')}>
        <Text style={s.secondaryBtnText}>Already have an account? Sign in</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 28, justifyContent: 'center', backgroundColor: '#f5f6fa' },
  logo: { fontSize: 34, fontWeight: '800', color: '#4f46e5', textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#9ca3af', textAlign: 'center', marginBottom: 32 },
  input: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#e5e7eb', borderRadius: 10, padding: 13, fontSize: 15, marginBottom: 12 },
  btn: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondaryBtn: { marginTop: 16, alignItems: 'center' },
  secondaryBtnText: { color: '#4f46e5', fontSize: 14 },
});
