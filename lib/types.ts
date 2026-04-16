export type MoodType = 'calm' | 'anxious' | 'overwhelmed' | 'lonely' | 'sad' | 'hopeful' | 'angry';

export type SubscriptionTier = 'free' | 'basic' | 'premium';

export const AVATAR_OPTIONS = [
  '🐻', '🦊', '🐼', '🦁', '🐬', '🦋', '🌙', '⭐', '🌺', '🦅',
  '🌿', '🌊', '🐾', '🌸', '🦌', '🌻', '🐢', '🦜', '🌈', '🍃',
  '🦩', '🐙', '🌷', '🦚', '🐦', '🌾', '🦋', '🍀', '🌝', '🐠',
] as const;

export interface User {
  id: string;
  username: string;
  language: 'en' | 'ar';
  optInNotifications: boolean;
  quietHoursStart: number | null;
  quietHoursEnd: number | null;
  subscription: SubscriptionTier;
  createdAt: number;
  avatarEmoji?: string;
  streakFreezes?: number;
  streakFreezeMonth?: string;
  trialUsed?: boolean;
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
  categoryKey?: string;
  roomLanguage?: 'en' | 'ar';
  roomType: 'group' | 'support_thread' | 'private';
  createdAt: number;
  expiresAt?: number;
  memberCount: number;
  activeNow: number;
  createdBy?: string;
}

export const REACTION_EMOJIS = [
  { key: 'heart', emoji: '\u2764\uFE0F' },
  { key: 'prayer', emoji: '\u{1F932}' },
  { key: 'hug', emoji: '\u{1F917}' },
  { key: 'strength', emoji: '\u{1F4AA}' },
] as const;

export type ReactionKey = typeof REACTION_EMOJIS[number]['key'];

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
  helpfulCount?: number;
  markedHelpfulBy?: string[];
  reactions?: Record<string, string[]>;
}

export type BadgeKey = 'listener' | 'supporter' | 'guardian' | 'healer';

export interface Badge {
  key: BadgeKey;
  label: string;
  emoji: string;
  description: string;
  threshold: number;
}

export const BADGES: Badge[] = [
  { key: 'listener', label: 'Listener', emoji: '\u{1F442}', description: 'Received 3 helpful tags', threshold: 3 },
  { key: 'supporter', label: 'Supporter', emoji: '\u{1F49A}', description: 'Received 10 helpful tags', threshold: 10 },
  { key: 'guardian', label: 'Guardian', emoji: '\u{1F6E1}\uFE0F', description: 'Received 25 helpful tags', threshold: 25 },
  { key: 'healer', label: 'Healer', emoji: '\u2728', description: 'Received 50 helpful tags', threshold: 50 },
];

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
  dayKey: string;
  status: 'open' | 'closed';
}

export interface TherapistQueueItem {
  id: string;
  userId: string;
  therapistId: string;
  category: string;
  initialMessage: string;
  createdAt: number;
  status: 'pending' | 'active' | 'closed';
  privateRoomId?: string;
}

export interface Report {
  id: string;
  reporterId: string;
  targetUserId?: string;
  messageId?: string;
  roomId?: string;
  reason: string;
  createdAt: number;
}

export const SUBSCRIPTION_PLANS: {
  tier: SubscriptionTier;
  name: string;
  nameAr: string;
  price: string;
  priceAr: string;
  features: string[];
  featuresAr: string[];
}[] = [
  {
    tier: 'free',
    name: 'Free',
    nameAr: 'مجاني',
    price: '$0/mo',
    priceAr: 'مجاني',
    features: [
      'Access all 8 group support rooms',
      'Daily mood check-ins',
      'Community peer support',
      'Content moderation & safety',
    ],
    featuresAr: [
      'الوصول لجميع غرف الدعم الثمانية',
      'تسجيل المزاج اليومي',
      'دعم الأقران المجتمعي',
      'إشراف على المحتوى والسلامة',
    ],
  },
  {
    tier: 'basic',
    name: 'Basic',
    nameAr: 'أساسي',
    price: '$9/mo',
    priceAr: '٩ دولار/شهر',
    features: [
      'Everything in Free plan',
      '3 therapist messages per month',
      '48-hour support threads',
      'Priority community support',
    ],
    featuresAr: [
      'كل مميزات الخطة المجانية',
      '٣ رسائل للمعالج شهريا',
      'خيوط دعم لمدة ٤٨ ساعة',
      'أولوية الدعم المجتمعي',
    ],
  },
  {
    tier: 'premium',
    name: 'Premium',
    nameAr: 'متميز',
    price: '$20/mo',
    priceAr: '٢٠ دولار/شهر',
    features: [
      'Everything in Basic plan',
      'Unlimited therapist messages',
      'Priority therapist matching',
      'Extended support threads (72h)',
      'Detailed mood analytics',
    ],
    featuresAr: [
      'كل مميزات الخطة الأساسية',
      'رسائل غير محدودة للمعالج',
      'أولوية التوصيل بالمعالج',
      'خيوط دعم ممتدة (٧٢ ساعة)',
      'تحليلات مزاج مفصلة',
    ],
  },
];

export const THERAPIST_MESSAGE_LIMITS: Record<SubscriptionTier, number> = {
  free: 0,
  basic: 3,
  premium: -1,
};

export const ROOM_CATEGORIES = [
  { key: 'anxiety', label: 'Anxiety', labelAr: 'القلق', icon: 'cloud' as const },
  { key: 'work_stress', label: 'Work Stress', labelAr: 'ضغط العمل', icon: 'briefcase' as const },
  { key: 'marriage', label: 'Marriage & Relationships', labelAr: 'الزواج والعلاقات', icon: 'heart' as const },
  { key: 'loneliness', label: 'Loneliness', labelAr: 'الوحدة', icon: 'person' as const },
  { key: 'family', label: 'Family Issues', labelAr: 'قضايا عائلية', icon: 'people' as const },
  { key: 'university', label: 'University Stress', labelAr: 'ضغط الجامعة', icon: 'school' as const },
  { key: 'bullying', label: 'Bullying', labelAr: 'التنمر', icon: 'shield' as const },
  { key: 'grief', label: 'Grief', labelAr: 'الحزن', icon: 'heart-half' as const },
] as const;

export const MOODS: { key: MoodType; label: string; labelAr: string; emoji: string; color: string }[] = [
  { key: 'calm', label: 'Calm', labelAr: '\u0647\u0627\u062F\u0626', emoji: '\u{1F60C}', color: '#4CAF7D' },
  { key: 'hopeful', label: 'Hopeful', labelAr: '\u0645\u062A\u0641\u0627\u0626\u0644', emoji: '\u{1F60A}', color: '#7BC67E' },
  { key: 'anxious', label: 'Anxious', labelAr: '\u0642\u0644\u0642', emoji: '\u{1F630}', color: '#F5C842' },
  { key: 'overwhelmed', label: 'Overwhelmed', labelAr: '\u0645\u0631\u0647\u0642', emoji: '\u{1F616}', color: '#F5A623' },
  { key: 'lonely', label: 'Lonely', labelAr: '\u0648\u062D\u064A\u062F', emoji: '\u{1F614}', color: '#9BB8D3' },
  { key: 'sad', label: 'Sad', labelAr: '\u062D\u0632\u064A\u0646', emoji: '\u{1F622}', color: '#8B8FC7' },
  { key: 'angry', label: 'Angry', labelAr: '\u063A\u0627\u0636\u0628', emoji: '\u{1F621}', color: '#E05757' },
];

export const CHECKIN_TOPICS = [
  { key: 'work_stress', label: 'Work Stress', labelAr: 'ضغط العمل' },
  { key: 'marriage', label: 'Marriage & Relationships', labelAr: 'الزواج والعلاقات' },
  { key: 'family', label: 'Family Issues', labelAr: 'قضايا عائلية' },
  { key: 'university', label: 'University Stress', labelAr: 'ضغط الجامعة' },
  { key: 'bullying', label: 'Bullying', labelAr: 'التنمر' },
  { key: 'grief', label: 'Grief', labelAr: 'الحزن' },
  { key: 'loneliness', label: 'Loneliness', labelAr: 'الوحدة' },
  { key: 'anxiety', label: 'Anxiety', labelAr: 'القلق' },
  { key: 'sleep', label: 'Sleep', labelAr: 'النوم' },
];

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastCheckinDate: string | null;
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

export const ROOM_PINNED_RESOURCES: Record<string, string[]> = {
  anxiety: [
    '💨 4-7-8 breathing: inhale 4s, hold 7s, exhale 8s',
    '🖐️ Grounding: name 5 things you see, 4 you hear, 3 you touch',
    '💛 Anxiety is temporary — your body is trying to protect you',
  ],
  work_stress: [
    '⏸️ Set clear work hours and protect your off-time',
    '📝 Write down 3 wins from today, however small',
    '🚶 A 10-minute walk changes your mental state more than you think',
  ],
  marriage: [
    '💬 Use "I feel" statements instead of "You always"',
    '📆 Schedule weekly check-ins with your partner',
    '🤝 Couples counseling is a sign of strength, not failure',
  ],
  loneliness: [
    '🌱 Connection starts with one conversation — even here counts',
    '🙌 Volunteering is one of the fastest ways to build community',
    '💌 Reaching out to one person today can change both your days',
  ],
  family: [
    '🛡️ Protecting your peace is not the same as rejecting your family',
    '🗣️ "No" is a complete sentence — you can set limits with love',
    '💚 You can love someone and still need distance from them',
  ],
  university: [
    '⏱️ Study in 25-minute focused blocks with 5-minute breaks (Pomodoro)',
    '🛌 Sleep is studying — consolidates memory better than cramming',
    '🤗 One trusted classmate makes the whole experience easier',
  ],
  bullying: [
    '📋 Document everything — dates, words, witnesses',
    '🗣️ You are not what they say — their words reflect them, not you',
    '🤝 Finding one supportive person changes everything',
  ],
  grief: [
    '🌊 Grief is not linear — waves come and go, and that is normal',
    '📔 Writing about them keeps their memory alive and helps healing',
    '💛 There is no timeline for grief — be patient with yourself',
  ],
};

export const SUPPORT_THREAD_TTL_HOURS = 48;
export const PREMIUM_THREAD_TTL_HOURS = 72;
export const MAX_NOTIFICATIONS_PER_DAY = 2;
export const DEFAULT_CHECKIN_HOUR = 21;
export const DEFAULT_CHECKIN_MINUTE = 0;
