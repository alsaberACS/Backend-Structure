import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const STREAK_REMINDER_ID = 'nestled-streak-reminder';

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleStreakReminder(hour = 20, minute = 0): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(STREAK_REMINDER_ID);
    const granted = await requestNotificationPermission();
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({
      identifier: STREAK_REMINDER_ID,
      content: {
        title: 'How are you feeling today? 💙',
        body: 'Take a moment to check in with yourself.',
        data: { type: 'streak_reminder' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
  } catch {
  }
}

export async function cancelStreakReminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(STREAK_REMINDER_ID);
  } catch {
  }
}

export async function scheduleStreakReminderIfNeeded(hasCheckinToday: boolean): Promise<void> {
  if (hasCheckinToday) {
    await cancelStreakReminder();
  } else {
    await scheduleStreakReminder();
  }
}
