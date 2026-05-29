import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import api from '../services/api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export function usePushNotifications() {
  async function registerToken(): Promise<string | null> {
    if (!Device.isDevice) {
      console.log('[Push] Must use physical device for push notifications');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Push] Permission not granted');
      return null;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'DoTrack',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4f46e5',
      });
    }

    const token = (await Notifications.getExpoPushTokenAsync()).data;

    // Register with backend
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    try {
      await api.post('/notifications/token', { token, platform });
    } catch (err) {
      console.error('[Push] Failed to register token:', err);
    }

    return token;
  }

  useEffect(() => {
    registerToken().catch(console.error);

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      console.log('[Push] Notification tapped:', data);
      // TODO: navigate to relevant screen based on data.type / data.todoId
    });

    return () => subscription.remove();
  }, []);

  return { registerToken };
}
