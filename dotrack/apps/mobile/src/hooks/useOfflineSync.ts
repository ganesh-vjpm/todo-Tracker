// Offline queue: write operations are stored while offline and replayed on reconnect (NFR-06, ERR-05)
import { useEffect, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

const QUEUE_KEY = 'dotrack_offline_queue';

interface QueueItem {
  id: string;
  method: 'post' | 'patch' | 'delete';
  url: string;
  data?: unknown;
  addedAt: string;
}

async function loadQueue(): Promise<QueueItem[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveQueue(queue: QueueItem[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export async function enqueueRequest(method: QueueItem['method'], url: string, data?: unknown): Promise<void> {
  const queue = await loadQueue();
  queue.push({ id: `${Date.now()}_${Math.random()}`, method, url, data, addedAt: new Date().toISOString() });
  await saveQueue(queue);
}

async function flushQueue(): Promise<void> {
  const queue = await loadQueue();
  if (queue.length === 0) return;

  const failed: QueueItem[] = [];
  for (const item of queue) {
    try {
      await api[item.method](item.url, item.data);
    } catch {
      // Keep items that failed (e.g. still offline for that endpoint)
      failed.push(item);
    }
  }

  await saveQueue(failed);
  console.log(`[OfflineSync] Flushed ${queue.length - failed.length} items, ${failed.length} failed`);
}

export function useOfflineSync() {
  const wasOffline = useRef(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const isOnline = state.isConnected === true && state.isInternetReachable !== false;

      if (!isOnline) {
        wasOffline.current = true;
        return;
      }

      if (wasOffline.current) {
        wasOffline.current = false;
        flushQueue().catch(console.error);
      }
    });

    return unsub;
  }, []);
}
