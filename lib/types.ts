export type MoodType = 'great' | 'good' | 'okay' | 'low' | 'struggling';

export interface User {
  id: string;
  username: string;
  lang: 'ar' | 'en';
  roomPref: 'mixed' | 'women' | 'men';
  optInNotifications: boolean;
  quietHoursStart: number | null;
  quietHoursEnd: number | null;
  createdAt: number;
}

export interface CheckIn {
  id: string;
  userId: string;
  mood: MoodType;
  topic: string;
  intensity: number;
  reflection: string;
  createdAt: number;
  dayKey: string;
}

export interface Room {
  id: string;
  category: string;
  roomType: 'group' | 'support_thread' | 'private';
  createdAt: number;
  expiresAt?: number;
  memberCount: number;
  activeNow: number;
}

export interface Message {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: number;
  flagged: boolean;
  hidden: boolean;
  isSystem?: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  linkRoomId?: string;
  createdAt: number;
  read: boolean;
}

export interface SupportRequest {
  id: string;
  requesterId: string;
  mood: MoodType;
  topic: string;
  createdAt: number;
  status: 'open' | 'closed';
}

export const ROOM_CATEGORIES = [
  { key: 'anxiety', label: 'Anxiety', labelAr: 'القلق', icon: 'cloud' as const },
  { key: 'work_stress', label: 'Work Stress', labelAr: 'ضغط العمل', icon: 'briefcase' as const },
  { key: 'marriage', label: 'Marriage & Relationships', labelAr: 'الزواج والعلاقات', icon: 'heart' as const },
  { key: 'loneliness', label: 'Loneliness', labelAr: 'الوحدة', icon: 'person' as const },
  { key: 'family', label: 'Family Issues', labelAr: 'قضايا عائلية', icon: 'people' as const },
  { key: 'university', label: 'University Stress', labelAr: 'ضغط الجامعة', icon: 'school' as const },
  { key: 'bullying', label: 'Bullying', labelAr: 'التنمر', icon: 'shield' as const },
  { key: 'grief', label: 'Grief', labelAr: 'الحزن', icon: 'leaf' as const },
] as const;

export const MOODS: { key: MoodType; label: string; icon: string }[] = [
  { key: 'great', label: 'Great', icon: 'sunny' },
  { key: 'good', label: 'Good', icon: 'partly-sunny' },
  { key: 'okay', label: 'Okay', icon: 'cloudy' },
  { key: 'low', label: 'Low', icon: 'rainy' },
  { key: 'struggling', label: 'Struggling', icon: 'thunderstorm' },
];
