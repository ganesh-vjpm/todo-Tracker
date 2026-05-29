import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = process.env.API_URL ?? 'http://localhost:4000/api/v1';

const api = axios.create({ baseURL: BASE_URL });

// Inject access token from AsyncStorage on every request
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch { /* ignore */ }
  return config;
});

let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

// Handle 401 — attempt token refresh before redirecting
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status !== 401 || original._retry) {
      return Promise.reject(err);
    }

    const refreshToken = await AsyncStorage.getItem('refreshToken');
    if (!refreshToken) {
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
      return Promise.reject(err);
    }

    if (isRefreshing) {
      return new Promise((resolve) => {
        refreshQueue.push((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          resolve(api(original));
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
      const newToken = data.data.accessToken;
      const newRefresh = data.data.refreshToken;

      await AsyncStorage.setItem('accessToken', newToken);
      await AsyncStorage.setItem('refreshToken', newRefresh);

      refreshQueue.forEach((cb) => cb(newToken));
      refreshQueue = [];

      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch {
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
