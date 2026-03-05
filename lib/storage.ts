import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  USER: '@sukoon_user',
  CHECKINS: '@sukoon_checkins',
  ROOMS: '@sukoon_rooms',
  MESSAGES: '@sukoon_messages',
  NOTIFICATIONS: '@sukoon_notifications',
  CONSENTS: '@sukoon_consents',
  BLOCKS: '@sukoon_blocks',
  SUPPORT_REQUESTS: '@sukoon_support_requests',
  THERAPIST_QUEUE: '@sukoon_therapist_queue',
  REPUTATION: '@sukoon_reputation',
  STREAK: '@sukoon_streak',
};

export async function getData<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

export async function setData<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export { KEYS };
