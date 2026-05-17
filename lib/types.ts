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
  minDays: number;
}

export const BADGES: Badge[] = [
  { key: 'listener', label: 'Listener', emoji: '\u{1F442}', description: 'Received 3 helpful tags', threshold: 3, minDays: 0 },
  { key: 'supporter', label: 'Supporter', emoji: '\u{1F49A}', description: 'Received 10 helpful tags', threshold: 10, minDays: 7 },
  { key: 'guardian', label: 'Guardian', emoji: '\u{1F6E1}\uFE0F', description: 'Received 25 helpful tags', threshold: 25, minDays: 14 },
  { key: 'healer', label: 'Healer', emoji: '\u2728', description: 'Received 50 helpful tags', threshold: 50, minDays: 30 },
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

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  body: string;
  moodTag?: MoodType;
  createdAt: number;
  updatedAt: number;
}

export interface SafetyPlan {
  userId: string;
  crisisContacts: { name: string; phone: string }[];
  groundingSteps: string[];
  reasonsToStay: string[];
  updatedAt: number;
}

export const DISTRESSED_MOODS: MoodType[] = ['anxious', 'overwhelmed', 'sad', 'lonely', 'angry'];

export interface GratitudeEntry {
  id: string;
  userId: string;
  username: string;
  text: string;
  createdAt: number;
  dayKey: string;
  isSimulated?: boolean;
}

export interface MoodSession {
  id: string;
  userId: string;
  sessionType: 'breathe' | 'meditate';
  sessionName: string;
  preMood: MoodType;
  postMood: MoodType;
  createdAt: number;
}

export const MEDITATION_SESSIONS = [
  {
    key: 'body-scan',
    nameEn: 'Body Scan',
    nameAr: 'مسح الجسد',
    descEn: 'Release tension from head to toe with gentle awareness.',
    descAr: 'حرر التوتر من الرأس إلى أخمص القدمين بوعي لطيف.',
    durationMin: 5,
    icon: 'body' as const,
    color: '#7A90B0',
    steps: [
      { durationS: 30, en: 'Find a comfortable position. Close your eyes and take three slow, deep breaths.', ar: 'اجد وضعاً مريحاً. أغمض عينيك وخذ ثلاثة أنفاس عميقة وهادئة.' },
      { durationS: 40, en: 'Bring awareness to the top of your head. Notice any sensations without judgment.', ar: 'أحضر وعيك إلى قمة رأسك. لاحظ أي إحساسات دون حكم.' },
      { durationS: 40, en: 'Slowly move your attention to your face and jaw. Let them soften and relax.', ar: 'انقل انتباهك ببطء إلى وجهك وفكك. دعهما يلينان ويسترخيان.' },
      { durationS: 40, en: 'Move to your shoulders and neck. Breathe out any tension held there.', ar: 'انتقل إلى كتفيك ورقبتك. تنفس التوتر الموجود هناك.' },
      { durationS: 40, en: 'Bring awareness to your chest and belly. Notice the natural rise and fall.', ar: 'أحضر الوعي إلى صدرك وبطنك. لاحظ الصعود والهبوط الطبيعي.' },
      { durationS: 40, en: 'Scan your arms, hands, and fingers. Release any tightness with each exhale.', ar: 'امسح ذراعيك ويديك وأصابعك. أطلق أي توتر مع كل زفير.' },
      { durationS: 40, en: 'Move attention to your lower back, hips, and legs. Let the floor support you completely.', ar: 'انقل الانتباه إلى أسفل ظهرك وفخذيك وساقيك. دع الأرض تحملك كاملاً.' },
      { durationS: 30, en: 'Take a final deep breath and gently return your awareness to the room.', ar: 'خذ نفساً عميقاً أخيراً وعد بلطف بوعيك إلى الغرفة.' },
    ],
  },
  {
    key: 'gratitude',
    nameEn: 'Gratitude',
    nameAr: 'الامتنان',
    descEn: 'Shift your perspective by recognizing what is good right now.',
    descAr: 'غير منظورك بالتعرف على ما هو جيد الآن.',
    durationMin: 5,
    icon: 'heart' as const,
    color: '#B85C6E',
    steps: [
      { durationS: 30, en: 'Sit comfortably and take three deep breaths. Let your shoulders drop.', ar: 'اجلس بشكل مريح وخذ ثلاثة أنفاس عميقة. دع كتفيك ينزلان.' },
      { durationS: 45, en: 'Think of one person in your life who has supported you. Feel genuine appreciation for them.', ar: 'فكر في شخص واحد في حياتك دعمك. اشعر بامتنان حقيقي تجاهه.' },
      { durationS: 45, en: 'Think of one small thing that went well today — even something tiny counts.', ar: 'فكر في شيء صغير واحد سار بشكل جيد اليوم، حتى الأشياء الصغيرة تُحسب.' },
      { durationS: 45, en: 'Think of one thing about your body that you are grateful for. Maybe it carried you today.', ar: 'فكر في شيء واحد في جسدك تشعر بالامتنان له. ربما حملك اليوم.' },
      { durationS: 45, en: 'Notice how your body feels right now. Does gratitude feel different from worry?', ar: 'لاحظ كيف يشعر جسدك الآن. هل يشعر الامتنان بشكل مختلف عن القلق؟' },
      { durationS: 30, en: 'Carry one of these grateful thoughts with you as you return to your day.', ar: 'احمل إحدى أفكار الامتنان هذه معك وأنت تعود إلى يومك.' },
    ],
  },
  {
    key: 'loving-kindness',
    nameEn: 'Loving Kindness',
    nameAr: 'المحبة اللطيفة',
    descEn: 'Grow compassion for yourself and those around you.',
    descAr: 'نمِّ التعاطف مع نفسك ومن حولك.',
    durationMin: 6,
    icon: 'rose' as const,
    color: '#C87A4E',
    steps: [
      { durationS: 30, en: 'Close your eyes. Place a hand on your heart and take a few slow breaths.', ar: 'أغمض عينيك. ضع يدك على قلبك وخذ بضعة أنفاس هادئة.' },
      { durationS: 50, en: 'Say to yourself: "May I be safe. May I be healthy. May I be happy. May I live with ease."', ar: 'قل لنفسك: أن أكون آمناً. أن أكون بصحة جيدة. أن أكون سعيداً. أن أعيش بيسر.' },
      { durationS: 50, en: 'Picture someone you love. Send them the same wishes: "May you be safe, healthy, happy, at ease."', ar: 'تخيل شخصاً تحبه. أرسل له نفس الأمنيات: أن تكون آمناً، صحيحاً، سعيداً، مرتاحاً.' },
      { durationS: 50, en: 'Think of someone neutral — a neighbor or colleague. Wish them the same safety and peace.', ar: 'فكر في شخص محايد، جار أو زميل. تمنَّ له نفس الأمان والسلام.' },
      { durationS: 50, en: 'Expand your kindness to include all beings everywhere — every person carrying their own burdens.', ar: 'وسّع لطفك ليشمل جميع الكائنات في كل مكان، كل شخص يحمل أعباءه الخاصة.' },
      { durationS: 30, en: 'Return to yourself. You deserve the same kindness you just gave to others.', ar: 'عد إلى نفسك. أنت تستحق نفس اللطف الذي أعطيته للآخرين.' },
    ],
  },
  {
    key: 'grounding',
    nameEn: '5-4-3-2-1 Grounding',
    nameAr: 'التأريض ٥-٤-٣-٢-١',
    descEn: 'Reconnect with the present moment using your five senses.',
    descAr: 'تواصل مع اللحظة الحالية باستخدام حواسك الخمس.',
    durationMin: 4,
    icon: 'leaf' as const,
    color: '#6B9467',
    steps: [
      { durationS: 20, en: 'Take a slow breath. You are safe right now. Let your body start to settle.', ar: 'خذ نفساً هادئاً. أنت في أمان الآن. دع جسدك يبدأ في الاستقرار.' },
      { durationS: 50, en: 'Notice 5 things you can SEE. Look around slowly and name them in your mind.', ar: 'لاحظ ٥ أشياء يمكنك رؤيتها. انظر حولك ببطء وسمّها في ذهنك.' },
      { durationS: 45, en: 'Notice 4 things you can TOUCH. Feel textures around you — your clothes, the chair, the air.', ar: 'لاحظ ٤ أشياء يمكنك لمسها. اشعر بالقوام من حولك، ملابسك، الكرسي، الهواء.' },
      { durationS: 40, en: 'Notice 3 things you can HEAR. Listen beyond the obvious — distant sounds, your own breath.', ar: 'لاحظ ٣ أشياء يمكنك سماعها. استمع إلى ما هو أبعد من الواضح، أصوات بعيدة، نفسك.' },
      { durationS: 35, en: 'Notice 2 things you can SMELL. Even the scent of the air or your clothes counts.', ar: 'لاحظ شيئين يمكنك شمهما. حتى رائحة الهواء أو ملابسك تُحسب.' },
      { durationS: 30, en: 'Notice 1 thing you can TASTE. Take a moment with this final sense.', ar: 'لاحظ شيئاً واحداً يمكنك تذوقه. خذ لحظة مع هذه الحاسة الأخيرة.' },
      { durationS: 20, en: 'You are here. You are present. Take one final deep breath.', ar: 'أنت هنا. أنت حاضر. خذ نفساً عميقاً أخيراً.' },
    ],
  },
  {
    key: 'mindful-breathing',
    nameEn: 'Mindful Breathing',
    nameAr: 'التنفس اليقظ',
    descEn: 'Anchor your attention in the breath for calm and clarity.',
    descAr: 'ارسِّخ انتباهك في التنفس للهدوء والوضوح.',
    durationMin: 5,
    icon: 'cloud' as const,
    color: '#8878B8',
    steps: [
      { durationS: 30, en: 'Find a comfortable seat. Close your eyes or soften your gaze downward.', ar: 'اجد مقعداً مريحاً. أغمض عينيك أو خفف نظرتك للأسفل.' },
      { durationS: 50, en: 'Simply notice your breath — the sensation of air entering and leaving. You don\'t need to change it.', ar: 'لاحظ ببساطة تنفسك، إحساس الهواء يدخل ويخرج. لا تحتاج إلى تغييره.' },
      { durationS: 50, en: 'When your mind wanders (it will), gently guide it back to the breath. No judgment.', ar: 'عندما يشرد عقلك (وسيفعل)، أعده بلطف إلى التنفس. دون حكم.' },
      { durationS: 50, en: 'Count each exhale: 1, 2, 3... up to 10, then start again. If you lose count, start at 1.', ar: 'عد كل زفير: ١، ٢، ٣... حتى ١٠، ثم ابدأ من جديد. إن أضعت العدد، ابدأ من ١.' },
      { durationS: 50, en: 'You don\'t have to empty your mind. Just keep returning to the breath, again and again.', ar: 'لا يجب أن تفرغ عقلك. فقط استمر في العودة إلى التنفس، مراراً وتكراراً.' },
      { durationS: 30, en: 'Slowly open your eyes. Carry this quiet awareness with you.', ar: 'افتح عينيك ببطء. احمل معك هذا الوعي الهادئ.' },
    ],
  },
  {
    key: 'sleep',
    nameEn: 'Sleep Wind-Down',
    nameAr: 'الاسترخاء قبل النوم',
    descEn: 'Quiet your mind and prepare your body for restful sleep.',
    descAr: 'اهدئ عقلك وأعد جسدك للنوم المريح.',
    durationMin: 7,
    icon: 'moon' as const,
    color: '#5A6E90',
    steps: [
      { durationS: 30, en: 'Lie down comfortably. Let your body sink into the bed. Take three slow, deep breaths.', ar: 'استلقِ بشكل مريح. دع جسدك يغوص في السرير. خذ ثلاثة أنفاس عميقة وهادئة.' },
      { durationS: 50, en: 'Tighten all your muscles for 5 seconds — feet, legs, hands, face — then release everything at once.', ar: 'شد كل عضلاتك لـ٥ ثوانٍ، قدميك، ساقيك، يديك، وجهك، ثم أطلق كل شيء دفعة واحدة.' },
      { durationS: 60, en: 'Imagine you are floating on warm, still water. Your body is completely supported. Nothing to do.', ar: 'تخيل أنك تطفو على مياه دافئة وهادئة. جسدك مدعوم تماماً. لا شيء عليك فعله.' },
      { durationS: 60, en: 'Let go of today. Whatever happened is done. You did what you could. Tomorrow is new.', ar: 'اترك اليوم. مهما حدث فقد انتهى. فعلت ما بوسعك. الغد جديد.' },
      { durationS: 60, en: 'Count down slowly from 10 to 1. With each number, feel yourself drifting deeper into rest.', ar: 'عد ببطء من ١٠ إلى ١. مع كل رقم، اشعر بنفسك تغوص أعمق في الراحة.' },
      { durationS: 30, en: 'You are safe. You are cared for. Let your eyes stay closed and simply rest.', ar: 'أنت في أمان. أنت محاط بالاهتمام. دع عينيك تبقيان مغلقتين واسترح.' },
    ],
  },
] as const;
