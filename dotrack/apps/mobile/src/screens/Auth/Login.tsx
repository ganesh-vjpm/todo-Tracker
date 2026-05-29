import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../services/api';
import { useAppDispatch } from '../../store';
import { setCredentials } from '../../store';

export default function Login() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation<any>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) { Alert.alert('Error', 'Email and password are required'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      dispatch(setCredentials({
        user: data.data.user,
        accessToken: data.data.tokens.accessToken,
        refreshToken: data.data.tokens.refreshToken,
      }));
    } catch (err: any) {
      Alert.alert('Login failed', err.response?.data?.error ?? 'Please try again');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={s.container}>
      <Text style={s.logo}>DoTrack</Text>
      <Text style={s.subtitle}>Track your goals, daily.</Text>

      <TextInput style={s.input} placeholder="Email" value={email} onChangeText={setEmail}
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <TextInput style={s.input} placeholder="Password" value={password} onChangeText={setPassword}
        secureTextEntry autoComplete="password" />

      <TouchableOpacity style={s.btn} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Sign in</Text>}
      </TouchableOpacity>

      <View style={s.links}>
        <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
          <Text style={s.link}>Forgot password?</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
          <Text style={s.link}>Create account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 28, justifyContent: 'center', backgroundColor: '#f5f6fa' },
  logo: { fontSize: 34, fontWeight: '800', color: '#4f46e5', textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#9ca3af', textAlign: 'center', marginBottom: 36 },
  input: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#e5e7eb', borderRadius: 10, padding: 13, fontSize: 15, marginBottom: 12 },
  btn: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24 },
  link: { color: '#4f46e5', fontSize: 14 },
});
