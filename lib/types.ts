export type MoodType = 'calm' | 'anxious' | 'overwhelmed' | 'lonely' | 'sad' | 'hopeful' | 'angry';

export type SubscriptionTier = 'free' | 'basic' | 'premium';

export interface User {
  id: string;
  username: string;
  lang: 'ar' | 'en';
  roomPref: 'mixed' | 'women' | 'men';
  optInNotifications: boolean;
  quietHoursStart: number | null;
  quietHoursEnd: number | null;
  subscription: SubscriptionTier;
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
  createdBy?: string;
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
  { key: 'grief', label: 'Grief', labelAr: 'الحزن', icon: 'leaf' as const },
] as const;

export const MOODS: { key: MoodType; label: string; labelAr: string; icon: string; color: string }[] = [
  { key: 'calm', label: 'Calm', labelAr: 'هادئ', icon: 'water', color: '#4CAF7D' },
  { key: 'hopeful', label: 'Hopeful', labelAr: 'متفائل', icon: 'sunny', color: '#7BC67E' },
  { key: 'anxious', label: 'Anxious', labelAr: 'قلق', icon: 'pulse', color: '#F5C842' },
  { key: 'overwhelmed', label: 'Overwhelmed', labelAr: 'مرهق', icon: 'thunderstorm', color: '#F5A623' },
  { key: 'lonely', label: 'Lonely', labelAr: 'وحيد', icon: 'rainy', color: '#9BB8D3' },
  { key: 'sad', label: 'Sad', labelAr: 'حزين', icon: 'cloudy', color: '#8B8FC7' },
  { key: 'angry', label: 'Angry', labelAr: 'غاضب', icon: 'flame', color: '#E05757' },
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

export const SUPPORT_THREAD_TTL_HOURS = 48;
export const PREMIUM_THREAD_TTL_HOURS = 72;
export const MAX_NOTIFICATIONS_PER_DAY = 2;
export const DEFAULT_CHECKIN_HOUR = 21;
export const DEFAULT_CHECKIN_MINUTE = 0;
