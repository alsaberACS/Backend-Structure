import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  USER: '@noor_user',
  CHECKINS: '@noor_checkins',
  ROOMS: '@noor_rooms',
  MESSAGES: '@noor_messages',
  NOTIFICATIONS: '@noor_notifications',
  CONSENTS: '@noor_consents',
  BLOCKS: '@noor_blocks',
  SUPPORT_REQUESTS: '@noor_support_requests',
  THERAPIST_QUEUE: '@noor_therapist_queue',
  REPUTATION: '@noor_reputation',
  STREAK: '@noor_streak',
};

export async function getData<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

export async function setData<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export { KEYS };
