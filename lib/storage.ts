import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  USER: '@nestled_user',
  CHECKINS: '@nestled_checkins',
  ROOMS: '@nestled_rooms',
  MESSAGES: '@nestled_messages',
  NOTIFICATIONS: '@nestled_notifications',
  CONSENTS: '@nestled_consents',
  BLOCKS: '@nestled_blocks',
  SUPPORT_REQUESTS: '@nestled_support_requests',
  THERAPIST_QUEUE: '@nestled_therapist_queue',
  REPUTATION: '@nestled_reputation',
  STREAK: '@nestled_streak',
  JOURNAL: '@nestled_journal',
  SAFETY_PLAN: '@nestled_safety_plan',
  THEME: '@nestled_theme',
  GRATITUDES: '@nestled_gratitudes',
  MOOD_SESSIONS: '@nestled_mood_sessions',
  HELPFUL_MARKS_GIVEN: '@nestled_helpful_marks',
};

export async function getData<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

export async function setData<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export { KEYS };
