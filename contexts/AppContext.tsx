import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import * as Crypto from 'expo-crypto';
import { getData, setData, KEYS } from '@/lib/storage';
import type {
  User, CheckIn, Room, Message, AppNotification, MoodType,
  SupportRequest, TherapistQueueItem, Report, SubscriptionTier, BadgeKey, StreakData, Badge,
  JournalEntry, SafetyPlan, GratitudeEntry, MoodSession,
} from '@/lib/types';
import { ROOM_CATEGORIES, SUPPORT_THREAD_TTL_HOURS, PREMIUM_THREAD_TTL_HOURS, THERAPIST_MESSAGE_LIMITS, BADGES, STREAK_MILESTONES, DISTRESSED_MOODS } from '@/lib/types';

interface AppContextValue {
  user: User | null;
  setUser: (u: User | null) => void;
  createUser: (username: string, language?: 'en' | 'ar') => Promise<User>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  updateSubscription: (tier: SubscriptionTier) => Promise<void>;
  checkins: CheckIn[];
  addCheckin: (mood: MoodType, topic: string, intensity: number, reflection: string) => Promise<CheckIn>;
  todayCheckin: CheckIn | null;
  rooms: Room[];
  messages: Record<string, Message[]>;
  addMessage: (roomId: string, body: string) => Promise<Message | null>;
  helpfulMarksGiven: Record<string, string[]>;
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
  consents: string[];
  giveConsent: (roomId: string) => void;
  blockedUsers: string[];
  blockUser: (userId: string) => void;
  supportRequests: SupportRequest[];
  requestSupport: (mood: MoodType, topic: string) => Promise<string>;
  therapistQueue: TherapistQueueItem[];
  requestTherapist: (category: string, initialMessage: string) => Promise<TherapistQueueItem>;
  canMessageTherapist: () => boolean;
  therapistMessagesUsed: number;
  reports: Report[];
  reportContent: (targetUserId?: string, messageId?: string, roomId?: string, reason?: string) => Promise<void>;
  reputation: Record<string, number>;
  earnedBadges: BadgeKey[];
  markMessageHelpful: (messageId: string, roomId: string) => void;
  addReaction: (messageId: string, roomId: string, emoji: string) => void;
  streakData: StreakData;
  isLoading: boolean;
  pendingMilestone: number | null;
  clearPendingMilestone: () => void;
  pendingBadge: Badge | null;
  clearPendingBadge: () => void;
  setAvatar: (emoji: string) => Promise<void>;
  useStreakFreeze: () => Promise<void>;
  journalEntries: JournalEntry[];
  addJournalEntry: (title: string, body: string, moodTag?: MoodType) => Promise<JournalEntry>;
  updateJournalEntry: (id: string, title: string, body: string, moodTag?: MoodType) => Promise<void>;
  deleteJournalEntry: (id: string) => Promise<void>;
  safetyPlan: SafetyPlan | null;
  saveSafetyPlan: (plan: Omit<SafetyPlan, 'userId' | 'updatedAt'>) => Promise<void>;
  pendingSuggestion: MoodType | null;
  clearPendingSuggestion: () => void;
  gratitudes: GratitudeEntry[];
  addGratitude: (text: string) => Promise<void>;
  canPostGratitudeToday: boolean;
  moodSessions: MoodSession[];
  addMoodSession: (sessionType: 'breathe' | 'meditate', sessionName: string, preMood: MoodType, postMood: MoodType) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function getDayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function generateId(): string {
  return Crypto.randomUUID();
}

const SIMULATED_USERS = [
  'Layla', 'Ahmed', 'Sara', 'Omar', 'Hana', 'Yusuf', 'Dina', 'Reem',
  'Khalid', 'Maryam', 'Rami', 'Fatima', 'Ali', 'Zahra', 'Tariq',
];

function randomUser(): string {
  return SIMULATED_USERS[Math.floor(Math.random() * SIMULATED_USERS.length)];
}

const THERAPIST_REPLIES: Record<string, string[]> = {
  default: [
    "Thank you for reaching out and sharing this with me. It takes courage to express what you're going through. I want you to know that your feelings are completely valid, and it's important that you're taking this step. Let's explore this together at your pace. What do you think has been the main trigger recently?",
    "I appreciate you opening up about this. What you're describing is more common than you might think, and the fact that you're seeking support shows real strength. I'd like to understand more about your experience. Can you tell me when you first started noticing these feelings?",
    "Thank you for trusting me with this. I can hear how much this is weighing on you, and I want to assure you that there's no judgment here. Let's work through this together. Would you feel comfortable sharing a bit more about how this has been affecting your daily life?",
  ],
  anxiety: [
    "Thank you for sharing this with me. Anxiety can feel overwhelming, but it's important to remember that what you're experiencing is your body's natural response. Let's work on some strategies together. Have you tried any grounding techniques before, like deep breathing or the 5-4-3-2-1 sensory method?",
  ],
  work_stress: [
    "I hear you, and work-related stress is something many people struggle with. It's important to set healthy boundaries. Let's explore what specific aspects of work are causing the most pressure, and we can develop some coping strategies together. What does a typical stressful day look like for you?",
  ],
  family: [
    "Family dynamics can be really challenging, and it's understandable that this is affecting you. Your feelings about this situation are valid. Let's talk about what specific aspects of the family situation are most difficult for you right now, and we can work on setting healthy boundaries together.",
  ],
};

function getTherapistReply(category: string, _message: string): string {
  const categoryReplies = THERAPIST_REPLIES[category] || THERAPIST_REPLIES.default;
  return categoryReplies[Math.floor(Math.random() * categoryReplies.length)];
}

function generateRooms(): Room[] {
  const rooms: Room[] = [];
  for (const cat of ROOM_CATEGORIES) {
    for (const lang of ['en', 'ar'] as const) {
      rooms.push({
        id: `${cat.key}_${lang}`,
        category: lang === 'ar' ? cat.labelAr : cat.label,
        categoryKey: cat.key,
        roomLanguage: lang,
        roomType: 'group' as const,
        createdAt: Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000),
        memberCount: Math.floor(Math.random() * 60) + 20,
        activeNow: Math.floor(Math.random() * 12) + 2,
      });
    }
  }
  return rooms;
}

const SAMPLE_MESSAGES: Record<string, string[]> = {
  anxiety_en: [
    "Breathing exercises have really helped me lately. Has anyone tried the 4-7-8 technique?",
    "I've been feeling this way for a while now. It helps to know I'm not alone.",
    "My therapist suggested grounding techniques. They work better than I expected.",
    "Thank you for sharing. I relate to this so much.",
    "Small steps every day. That's what keeps me going.",
  ],
  work_stress_en: [
    "Setting boundaries with my manager was the hardest thing but so worth it.",
    "Does anyone else struggle with switching off after work?",
    "I started journaling about work frustrations. Surprisingly calming.",
    "Remember: your worth isn't defined by your productivity.",
    "Sending you all strength. We're in this together.",
  ],
  marriage_en: [
    "Communication is everything. We started having weekly check-ins.",
    "It's okay to seek couples counseling. It saved our relationship.",
    "Has anyone tried writing letters to their partner instead of texting?",
    "Boundaries with in-laws are so important. Don't feel guilty about it.",
  ],
  loneliness_en: [
    "Even being surrounded by people, the feeling doesn't always go away.",
    "I found that volunteering helped me connect with others meaningfully.",
    "This community has been such a safe space for me.",
    "One day at a time. That's what I keep telling myself.",
    "Your feelings are valid. Don't let anyone tell you otherwise.",
  ],
  family_en: [
    "Setting boundaries with family is one of the hardest things to do.",
    "I spoke to a counselor recently and it made a big difference.",
    "Remember that you can love your family and still protect your peace.",
    "Has anyone dealt with generational trauma? How did you start healing?",
  ],
  university_en: [
    "Exam season is tough. Remember to take breaks.",
    "I found study groups really help with the isolation.",
    "It's okay to not have everything figured out.",
    "Mental health days are valid. Take them when you need to.",
  ],
  bullying_en: [
    "You are not what they say about you. Remember that.",
    "Documenting everything helped me when I needed to report it.",
    "Finding one supportive person makes all the difference.",
    "Healing takes time. Be patient with yourself.",
  ],
  grief_en: [
    "Grief isn't linear. Some days are harder than others.",
    "I found comfort in keeping a memory journal.",
    "It's okay to still feel their absence years later.",
    "Talking about them keeps their memory alive. Share when you're ready.",
  ],
  anxiety_ar: [
    "تمارين التنفس ساعدتني كثيراً مؤخراً. هل جرّب أحدكم تقنية ٤-٧-٨؟",
    "أشعر بهذا الشعور منذ فترة. يسعدني أن أعرف أنني لست وحدي.",
    "اقترح معالجي تقنيات التأريض. نجحت أكثر مما توقعت.",
    "شكراً على مشاركتك. أتماهى مع هذا كثيراً.",
    "خطوات صغيرة كل يوم. هذا ما يبقيني أمضي قُدُماً.",
  ],
  work_stress_ar: [
    "وضع حدود مع مديري كان أصعب شيء، لكنه كان يستحق كل لحظة.",
    "هل يعاني أحد آخر من صعوبة الانفصال عن العمل بعد الدوام؟",
    "بدأت بتدوين إحباطاتي المهنية. مريح بشكل مدهش!",
    "تذكّر: قيمتك لا تُحدَّد بإنتاجيتك.",
    "أبعث لكم جميعاً القوة. نحن في هذا معاً.",
  ],
  marriage_ar: [
    "التواصل هو كل شيء. بدأنا بجلسات أسبوعية بيننا.",
    "لا بأس في طلب إرشاد للأزواج. لقد أنقذ علاقتنا.",
    "هل جرّب أحد كتابة رسائل لشريكه بدلاً من المراسلة الفورية؟",
    "الحدود مع أهل الزوج أو الزوجة ضرورية جداً. لا تشعر بالذنب على ذلك.",
  ],
  loneliness_ar: [
    "حتى وأنا محاط بالناس، الشعور لا يختفي دائماً.",
    "وجدت أن التطوع ساعدني على التواصل مع الآخرين بشكل حقيقي ومعنوي.",
    "هذا المجتمع كان مكاناً آمناً جداً بالنسبة لي.",
    "يوماً بيوم. هذا ما أكرره على نفسي.",
    "مشاعرك حقيقية وصادقة. لا تدع أحداً يخبرك بعكس ذلك.",
  ],
  family_ar: [
    "وضع الحدود مع الأسرة من أصعب الأمور التي مررت بها.",
    "تحدثت مع مستشار مؤخراً وصنع فرقاً كبيراً في حياتي.",
    "تذكر: يمكنك أن تحب عائلتك وتحمي راحتك النفسية في آن واحد.",
    "هل تعامل أحد مع الصدمات الجيلية؟ كيف بدأت رحلة الشفاء؟",
  ],
  university_ar: [
    "موسم الامتحانات صعب. لا تنسَ أن تأخذ استراحات.",
    "وجدت أن مجموعات الدراسة تساعد كثيراً في التغلب على الوحدة الأكاديمية.",
    "لا بأس ألا تكون قد رتّبت كل شيء بعد. الوقت أمامك.",
    "أيام الصحة النفسية حق مشروع. خذها عندما تحتاجها.",
  ],
  bullying_ar: [
    "أنت لست ما يقولونه عنك. هذا انعكاس لهم لا لك.",
    "توثيق كل شيء ساعدني كثيراً حين احتجت للإبلاغ.",
    "إيجاد شخص داعم واحد يصنع كل الفرق.",
    "الشفاء يستغرق وقته. كن صبوراً ورحيماً مع نفسك.",
  ],
  grief_ar: [
    "الحزن ليس خطياً. بعض الأيام أثقل من غيرها.",
    "وجدت السلام في الاحتفاظ بمذكرة الذكريات.",
    "لا بأس أن لا تزال تشعر بغيابهم حتى بعد سنوات.",
    "الحديث عنهم يُبقي ذكراهم حية. شارك عندما تكون جاهزاً.",
  ],
};

function generateMessages(roomId: string): Message[] {
  const msgs: Message[] = [];
  const roomMsgs = SAMPLE_MESSAGES[roomId] || SAMPLE_MESSAGES['anxiety_en'] || [];
  const count = Math.min(roomMsgs.length, Math.floor(Math.random() * 3) + 3);
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const name = randomUser();
    msgs.push({
      id: `${roomId}_msg_${i}`,
      roomId,
      senderId: `sim_${name.toLowerCase()}_${i}`,
      senderName: name,
      body: roomMsgs[i % roomMsgs.length],
      createdAt: now - (count - i) * 180000,
      flagged: false,
      hidden: false,
    });
  }
  return msgs;
}

function generateNotifications(): AppNotification[] {
  const now = Date.now();
  return [
    {
      id: 'notif_welcome',
      userId: '',
      title: 'Welcome to Nestled',
      body: 'Your safe space to feel held and understood. Start with a daily check-in.',
      createdAt: now - 3600000,
      read: false,
    },
    {
      id: 'notif_room',
      userId: '',
      title: 'New activity in Anxiety room',
      body: '3 new messages since your last visit.',
      linkRoomId: 'anxiety',
      createdAt: now - 7200000,
      read: false,
    },
    {
      id: 'notif_checkin',
      userId: '',
      title: 'Evening check-in reminder',
      body: "How are you feeling today? Take a moment to reflect.",
      createdAt: now - 86400000,
      read: true,
    },
  ];
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [consents, setConsents] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [therapistQueue, setTherapistQueue] = useState<TherapistQueueItem[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [reputation, setReputation] = useState<Record<string, number>>({});
  const [streakData, setStreakData] = useState<StreakData>({ currentStreak: 0, longestStreak: 0, lastCheckinDate: null });
  const [isLoading, setIsLoading] = useState(true);
  const [pendingMilestone, setPendingMilestone] = useState<number | null>(null);
  const [pendingBadge, setPendingBadge] = useState<Badge | null>(null);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [safetyPlan, setSafetyPlan] = useState<SafetyPlan | null>(null);
  const [pendingSuggestion, setPendingSuggestion] = useState<MoodType | null>(null);
  const [gratitudes, setGratitudes] = useState<GratitudeEntry[]>([]);
  const [moodSessions, setMoodSessions] = useState<MoodSession[]>([]);
  const [helpfulMarksGiven, setHelpfulMarksGiven] = useState<Record<string, string[]>>({});

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [u, c, n, con, bl, sr, tq, rep, streak, journal, sp, grats, sessions, helpfulMarks, msgs] = await Promise.all([
        getData<User>(KEYS.USER),
        getData<CheckIn[]>(KEYS.CHECKINS),
        getData<AppNotification[]>(KEYS.NOTIFICATIONS),
        getData<string[]>(KEYS.CONSENTS),
        getData<string[]>(KEYS.BLOCKS),
        getData<SupportRequest[]>(KEYS.SUPPORT_REQUESTS),
        getData<TherapistQueueItem[]>(KEYS.THERAPIST_QUEUE),
        getData<Record<string, number>>(KEYS.REPUTATION),
        getData<StreakData>(KEYS.STREAK),
        getData<JournalEntry[]>(KEYS.JOURNAL),
        getData<SafetyPlan>(KEYS.SAFETY_PLAN),
        getData<GratitudeEntry[]>(KEYS.GRATITUDES),
        getData<MoodSession[]>(KEYS.MOOD_SESSIONS),
        getData<Record<string, string[]>>(KEYS.HELPFUL_MARKS_GIVEN),
        getData<Record<string, Message[]>>(KEYS.MESSAGES),
      ]);

      if (u) {
        if (!u.subscription) u.subscription = 'free';
        if (!u.language) u.language = 'en';
        setUserState(u);
      }
      if (c) setCheckins(c);
      if (con) setConsents(con);
      if (bl) setBlockedUsers(bl);
      if (sr) setSupportRequests(sr);
      if (tq) setTherapistQueue(tq);
      if (rep) setReputation(rep);
      if (streak) setStreakData(streak);
      if (journal) setJournalEntries(journal);
      if (sp) setSafetyPlan(sp);
      if (grats) setGratitudes(grats);
      if (sessions) setMoodSessions(sessions);
      if (helpfulMarks) setHelpfulMarksGiven(helpfulMarks);
      if (msgs) setMessages(msgs);

      const generatedRooms = generateRooms();
      setRooms(generatedRooms);

      const allMessages: Record<string, Message[]> = {};
      generatedRooms.forEach((room) => {
        allMessages[room.id] = generateMessages(room.id);
      });
      setMessages(allMessages);

      setNotifications(n || generateNotifications());
    } catch (e) {
      console.error('Failed to load data:', e);
    } finally {
      setIsLoading(false);
    }
  }

  const setUser = useCallback(async (u: User | null) => {
    setUserState(u);
    if (u) {
      await setData(KEYS.USER, u);
    }
  }, []);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    setUserState(updated);
    await setData(KEYS.USER, updated);
  }, [user]);

  const updateSubscription = useCallback(async (tier: SubscriptionTier) => {
    if (!user) return;
    const updated = { ...user, subscription: tier };
    setUserState(updated);
    await setData(KEYS.USER, updated);

    const uLang = user.language || 'en';
    const tierName = tier.charAt(0).toUpperCase() + tier.slice(1);
    const notif: AppNotification = {
      id: generateId(),
      userId: user.id,
      title: tier === 'free'
        ? (uLang === 'ar' ? 'تم تحديث الخطة' : 'Plan updated')
        : (uLang === 'ar' ? `تمت الترقية إلى ${tierName}` : `Upgraded to ${tierName}`),
      body: tier === 'free'
        ? (uLang === 'ar' ? 'أنت الآن على الخطة المجانية.' : 'You are now on the Free plan.')
        : (uLang === 'ar' ? `مرحباً بك في خطة ${tierName}. استمتع بالمميزات الجديدة!` : `Welcome to the ${tierName} plan. Enjoy your new features!`),
      createdAt: Date.now(),
      read: false,
    };
    const updatedNotifs = [notif, ...notifications];
    setNotifications(updatedNotifs);
    await setData(KEYS.NOTIFICATIONS, updatedNotifs);
  }, [user, notifications]);

  const createUser = useCallback(async (username: string, language: 'en' | 'ar' = 'en'): Promise<User> => {
    const newUser: User = {
      id: generateId(),
      username,
      language,
      optInNotifications: true,
      quietHoursStart: null,
      quietHoursEnd: null,
      subscription: 'free',
      createdAt: Date.now(),
    };
    setUserState(newUser);
    await setData(KEYS.USER, newUser);
    return newUser;
  }, []);

  const addCheckin = useCallback(async (mood: MoodType, topic: string, intensity: number, reflection: string): Promise<CheckIn> => {
    const today = getDayKey();
    const checkin: CheckIn = {
      id: generateId(),
      userId: user?.id || '',
      mood,
      topic,
      intensity,
      reflection,
      createdAt: Date.now(),
      dayKey: today,
    };
    const updated = [checkin, ...checkins];
    setCheckins(updated);
    await setData(KEYS.CHECKINS, updated);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    let newStreak: number;
    if (streakData.lastCheckinDate === today) {
      newStreak = streakData.currentStreak;
    } else if (streakData.lastCheckinDate === yesterdayKey) {
      newStreak = streakData.currentStreak + 1;
    } else {
      newStreak = 1;
    }
    const newLongest = Math.max(newStreak, streakData.longestStreak);
    const updatedStreak: StreakData = {
      currentStreak: newStreak,
      longestStreak: newLongest,
      lastCheckinDate: today,
    };
    setStreakData(updatedStreak);
    await setData(KEYS.STREAK, updatedStreak);

    if (STREAK_MILESTONES.includes(newStreak) && streakData.lastCheckinDate !== today) {
      setPendingMilestone(newStreak);
      const lang = user?.language || 'en';
      const milestoneNotif: AppNotification = {
        id: generateId(),
        userId: user?.id || '',
        title: lang === 'ar' ? `${newStreak} يوم متتالي!` : `${newStreak}-day streak!`,
        body: lang === 'ar'
          ? `لقد سجلت ${newStreak} أيام متتالية. استمر، ثباتك ملهم!`
          : `You've checked in ${newStreak} days in a row. Keep going, your consistency is inspiring!`,
        createdAt: Date.now(),
        read: false,
      };
      setNotifications((prev) => {
        const n = [milestoneNotif, ...prev];
        setData(KEYS.NOTIFICATIONS, n);
        return n;
      });
    }

    const engLang = user?.language || 'en';
    const engagementMessages = engLang === 'ar' ? [
      { title: 'آخرون يشعرون بنفس الشعور', body: `أشخاص في غرفة ${topic || 'الدعم'} يشاركون الآن. كلماتك قد تساعد شخصاً ما.`, delay: 3000 },
      { title: 'دعمك مهم', body: 'شخص في المجتمع يحتاج تشجيعاً اليوم. انضم لغرفة وشارك كلمة طيبة.', delay: 15000 },
    ] : [
      { title: 'Others feel this way too', body: `People in the ${topic || 'support'} room are sharing right now. Your words could help someone.`, delay: 3000 },
      { title: 'Your support matters', body: 'Someone in the community could use encouragement today. Join a room and share a kind word.', delay: 15000 },
    ];
    const msg = engagementMessages[Math.floor(Math.random() * engagementMessages.length)];
    const matchingRoom = ROOM_CATEGORIES.find((r) => r.key === topic);
    const userLang = user?.language || 'en';
    setTimeout(() => {
      const engNotif: AppNotification = {
        id: generateId(),
        userId: user?.id || '',
        title: msg.title,
        body: msg.body,
        linkRoomId: matchingRoom?.key ? `${matchingRoom.key}_${userLang}` : undefined,
        createdAt: Date.now(),
        read: false,
      };
      setNotifications((prev) => {
        const updated = [engNotif, ...prev];
        setData(KEYS.NOTIFICATIONS, updated);
        return updated;
      });
    }, msg.delay);

    if (DISTRESSED_MOODS.includes(mood)) {
      setTimeout(() => setPendingSuggestion(mood), 800);
    }

    return checkin;
  }, [user, checkins, streakData]);

  const todayCheckin = useMemo(() => {
    const today = getDayKey();
    return checkins.find((c) => c.dayKey === today) || null;
  }, [checkins]);

  const addMessage = useCallback(async (roomId: string, body: string): Promise<Message | null> => {
    if (!user) return null;
    const MAX_MSG_LENGTH = 1000;
    const trimmed = body.trim().slice(0, MAX_MSG_LENGTH);
    if (!trimmed) return null;

    const msg: Message = {
      id: generateId(),
      roomId,
      senderId: user.id,
      senderName: user.username,
      body: trimmed,
      createdAt: Date.now(),
      flagged: false,
      hidden: false,
    };
    setMessages((prev) => {
      const existing = prev[roomId] || [];
      const updated = [...existing, msg];
      // Keep last 200 messages per room to prevent storage bloat
      const pruned = updated.length > 200 ? updated.slice(-200) : updated;
      const next = { ...prev, [roomId]: pruned };
      setData(KEYS.MESSAGES, next);
      return next;
    });
    return msg;
  }, [user]);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const markNotificationRead = useCallback(async (id: string) => {
    const updated = notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    setNotifications(updated);
    await setData(KEYS.NOTIFICATIONS, updated);
  }, [notifications]);

  const markAllRead = useCallback(async () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    await setData(KEYS.NOTIFICATIONS, updated);
  }, [notifications]);

  const giveConsent = useCallback(async (roomId: string) => {
    const updated = [...consents, roomId];
    setConsents(updated);
    await setData(KEYS.CONSENTS, updated);
  }, [consents]);

  const blockUser = useCallback(async (userId: string) => {
    const updated = [...blockedUsers, userId];
    setBlockedUsers(updated);
    await setData(KEYS.BLOCKS, updated);
  }, [blockedUsers]);

  const requestSupport = useCallback(async (mood: MoodType, topic: string): Promise<string> => {
    const ttlHours = user?.subscription === 'premium' ? PREMIUM_THREAD_TTL_HOURS : SUPPORT_THREAD_TTL_HOURS;
    const ttlMs = ttlHours * 60 * 60 * 1000;
    const supportRoomId = `support_${generateId().slice(0, 8)}`;

    const supportRoom: Room = {
      id: supportRoomId,
      category: topic || mood,
      roomType: 'support_thread',
      createdAt: Date.now(),
      expiresAt: Date.now() + ttlMs,
      memberCount: 0,
      activeNow: 0,
      createdBy: user?.id,
    };

    setRooms((prev) => [supportRoom, ...prev]);

    const req: SupportRequest = {
      id: generateId(),
      requesterId: user?.id || '',
      mood,
      topic,
      createdAt: Date.now(),
      dayKey: getDayKey(),
      status: 'open',
    };
    const updatedRequests = [req, ...supportRequests];
    setSupportRequests(updatedRequests);
    await setData(KEYS.SUPPORT_REQUESTS, updatedRequests);

    const systemMsg: Message = {
      id: generateId(),
      roomId: supportRoomId,
      senderId: 'system',
      senderName: 'Nestled',
      body: `Support circle created. This is a safe space to share and connect. This thread will be available for ${ttlHours} hours.`,
      createdAt: Date.now(),
      flagged: false,
      hidden: false,
      isSystem: true,
    };
    setMessages((prev) => ({
      ...prev,
      [supportRoomId]: [systemMsg],
    }));

    const notif: AppNotification = {
      id: generateId(),
      userId: user?.id || '',
      title: 'Support circle created',
      body: 'We found people who may relate to you. You can start sharing safely.',
      linkRoomId: supportRoomId,
      createdAt: Date.now(),
      read: false,
    };
    const updatedNotifs = [notif, ...notifications];
    setNotifications(updatedNotifs);
    await setData(KEYS.NOTIFICATIONS, updatedNotifs);

    giveConsent(supportRoomId);

    return supportRoomId;
  }, [user, supportRequests, notifications, giveConsent]);

  const therapistMessagesUsed = useMemo(() => {
    const currentMonth = getMonthKey();
    return therapistQueue.filter(
      (q) => q.userId === user?.id && q.createdAt > new Date(currentMonth + '-01').getTime()
    ).length;
  }, [therapistQueue, user]);

  const canMessageTherapist = useCallback(() => {
    if (!user) return false;
    const limit = THERAPIST_MESSAGE_LIMITS[user.subscription];
    if (limit === -1) return true;
    return therapistMessagesUsed < limit;
  }, [user, therapistMessagesUsed]);

  const requestTherapist = useCallback(async (category: string, initialMessage: string): Promise<TherapistQueueItem> => {
    if (!user) throw new Error('Not authenticated');
    const limit = THERAPIST_MESSAGE_LIMITS[user.subscription];
    if (limit === 0) throw new Error('Therapist messaging requires a paid subscription');
    if (limit > 0) {
      const currentMonth = getMonthKey();
      const monthUsage = therapistQueue.filter(
        (q) => q.userId === user.id && q.createdAt > new Date(currentMonth + '-01').getTime()
      ).length;
      if (monthUsage >= limit) throw new Error('Monthly therapist message limit reached');
    }

    const privateRoomId = `private_${generateId().slice(0, 8)}`;

    const privateRoom: Room = {
      id: privateRoomId,
      category: category || 'Private Support',
      roomType: 'private',
      createdAt: Date.now(),
      memberCount: 2,
      activeNow: 1,
      createdBy: user?.id,
    };
    setRooms((prev) => [privateRoom, ...prev]);

    const queueItem: TherapistQueueItem = {
      id: generateId(),
      userId: user?.id || '',
      therapistId: 'therapist_default',
      category,
      initialMessage,
      createdAt: Date.now(),
      status: 'pending',
      privateRoomId,
    };
    const updatedQueue = [queueItem, ...therapistQueue];
    setTherapistQueue(updatedQueue);
    await setData(KEYS.THERAPIST_QUEUE, updatedQueue);

    const userMsg: Message = {
      id: generateId(),
      roomId: privateRoomId,
      senderId: user?.id || '',
      senderName: user?.username || '',
      body: initialMessage,
      createdAt: Date.now(),
      flagged: false,
      hidden: false,
    };

    const systemMsg: Message = {
      id: generateId(),
      roomId: privateRoomId,
      senderId: 'system',
      senderName: 'Nestled',
      body: 'Your message has been sent to the therapist. You will receive a reply at the earliest convenience. This is an asynchronous conversation \u2014 you do not need to stay online.',
      createdAt: Date.now() + 1,
      flagged: false,
      hidden: false,
      isSystem: true,
    };
    setMessages((prev) => ({
      ...prev,
      [privateRoomId]: [userMsg, systemMsg],
    }));

    const notif: AppNotification = {
      id: generateId(),
      userId: user?.id || '',
      title: 'Message sent to therapist',
      body: 'Your message has been delivered. A therapist will respond at their earliest convenience.',
      linkRoomId: privateRoomId,
      createdAt: Date.now(),
      read: false,
    };
    const updatedNotifs = [notif, ...notifications];
    setNotifications(updatedNotifs);
    await setData(KEYS.NOTIFICATIONS, updatedNotifs);

    giveConsent(privateRoomId);

    setTimeout(() => {
      const therapistReply: Message = {
        id: generateId(),
        roomId: privateRoomId,
        senderId: 'therapist_default',
        senderName: 'Dr. Amina',
        body: getTherapistReply(category, initialMessage),
        createdAt: Date.now(),
        flagged: false,
        hidden: false,
      };
      setMessages((prev) => ({
        ...prev,
        [privateRoomId]: [...(prev[privateRoomId] || []), therapistReply],
      }));

      const replyNotif: AppNotification = {
        id: generateId(),
        userId: user.id,
        title: 'Therapist replied',
        body: 'Dr. Amina has responded to your message.',
        linkRoomId: privateRoomId,
        createdAt: Date.now(),
        read: false,
      };
      setNotifications((prev) => [replyNotif, ...prev]);

      setTherapistQueue((prev) =>
        prev.map((q) =>
          q.id === queueItem.id ? { ...q, status: 'active' as const } : q
        )
      );
    }, 8000 + Math.random() * 7000);

    return queueItem;
  }, [user, therapistQueue, notifications, giveConsent]);

  const clearPendingMilestone = useCallback(() => {
    setPendingMilestone(null);
  }, []);

  const clearPendingBadge = useCallback(() => {
    setPendingBadge(null);
  }, []);

  const clearPendingSuggestion = useCallback(() => {
    setPendingSuggestion(null);
  }, []);

  const canPostGratitudeToday = useMemo(() => {
    if (!user) return false;
    const today = getDayKey();
    return !gratitudes.some(g => g.userId === user.id && g.dayKey === today);
  }, [gratitudes, user]);

  const addMoodSession = useCallback(async (sessionType: 'breathe' | 'meditate', sessionName: string, preMood: MoodType, postMood: MoodType) => {
    if (!user) return;
    const session: MoodSession = {
      id: generateId(),
      userId: user.id,
      sessionType,
      sessionName,
      preMood,
      postMood,
      createdAt: Date.now(),
    };
    const updated = [session, ...moodSessions];
    setMoodSessions(updated);
    await setData(KEYS.MOOD_SESSIONS, updated);
  }, [user, moodSessions]);

  const addGratitude = useCallback(async (text: string) => {
    if (!user) return;
    const today = getDayKey();
    if (gratitudes.some(g => g.userId === user.id && g.dayKey === today)) return;
    const entry: GratitudeEntry = {
      id: generateId(),
      userId: user.id,
      username: user.username,
      text: text.trim(),
      createdAt: Date.now(),
      dayKey: today,
    };
    const updated = [entry, ...gratitudes];
    setGratitudes(updated);
    await setData(KEYS.GRATITUDES, updated);
  }, [user, gratitudes]);

  const addJournalEntry = useCallback(async (title: string, body: string, moodTag?: MoodType): Promise<JournalEntry> => {
    const entry: JournalEntry = {
      id: generateId(),
      userId: user?.id || '',
      title: title.trim(),
      body: body.trim(),
      moodTag,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setJournalEntries((prev) => {
      const updated = [entry, ...prev];
      setData(KEYS.JOURNAL, updated);
      return updated;
    });
    return entry;
  }, [user]);

  const updateJournalEntry = useCallback(async (id: string, title: string, body: string, moodTag?: MoodType) => {
    setJournalEntries((prev) => {
      const updated = prev.map((e) =>
        e.id === id ? { ...e, title: title.trim(), body: body.trim(), moodTag, updatedAt: Date.now() } : e
      );
      setData(KEYS.JOURNAL, updated);
      return updated;
    });
  }, []);

  const deleteJournalEntry = useCallback(async (id: string) => {
    setJournalEntries((prev) => {
      const updated = prev.filter((e) => e.id !== id);
      setData(KEYS.JOURNAL, updated);
      return updated;
    });
  }, []);

  const saveSafetyPlan = useCallback(async (plan: Omit<SafetyPlan, 'userId' | 'updatedAt'>) => {
    const full: SafetyPlan = {
      ...plan,
      userId: user?.id || '',
      updatedAt: Date.now(),
    };
    setSafetyPlan(full);
    await setData(KEYS.SAFETY_PLAN, full);
  }, [user]);

  const setAvatar = useCallback(async (emoji: string) => {
    if (!user) return;
    const updated = { ...user, avatarEmoji: emoji };
    setUserState(updated);
    await setData(KEYS.USER, updated);
  }, [user]);

  const useStreakFreezeCallback = useCallback(async () => {
    if (!user) return;
    const freezes = user.streakFreezes ?? 0;
    if (freezes <= 0) return;
    const today = getDayKey();
    const updated = { ...user, streakFreezes: freezes - 1 };
    setUserState(updated);
    await setData(KEYS.USER, updated);
    const updatedStreak: StreakData = { ...streakData, lastCheckinDate: today };
    setStreakData(updatedStreak);
    await setData(KEYS.STREAK, updatedStreak);
  }, [user, streakData]);

  const earnedBadges = useMemo((): BadgeKey[] => {
    if (!user) return [];
    const myScore = reputation[user.id] || 0;
    const accountAgeDays = Math.floor((Date.now() - user.createdAt) / (24 * 60 * 60 * 1000));
    return BADGES.filter((b) => myScore >= b.threshold && accountAgeDays >= b.minDays).map((b) => b.key);
  }, [user, reputation]);

  const markMessageHelpful = useCallback(async (messageId: string, roomId: string) => {
    if (!user) return;
    const roomMsgs = messages[roomId] || [];
    const msg = roomMsgs.find((m) => m.id === messageId);
    if (!msg || msg.senderId === user.id || msg.senderId === 'system' || msg.senderId === 'therapist_default') return;
    if (msg.markedHelpfulBy?.includes(user.id)) return;

    // Per-sender daily limit: one helpful mark per sender per day prevents coordinated boosting
    const today = getDayKey();
    const todayMarks = helpfulMarksGiven[today] || [];
    if (todayMarks.includes(msg.senderId)) return;

    const updatedMsg: Message = {
      ...msg,
      helpfulCount: (msg.helpfulCount || 0) + 1,
      markedHelpfulBy: [...(msg.markedHelpfulBy || []), user.id],
    };

    setMessages((prev) => ({
      ...prev,
      [roomId]: prev[roomId].map((m) => (m.id === messageId ? updatedMsg : m)),
    }));

    const newReputation = { ...reputation };
    newReputation[msg.senderId] = (newReputation[msg.senderId] || 0) + 1;
    setReputation(newReputation);
    await setData(KEYS.REPUTATION, newReputation);

    // Update and persist daily marks — keep only last 3 days to prevent storage bloat
    const updatedTodayMarks = [...todayMarks, msg.senderId];
    const prunedMarks: Record<string, string[]> = {};
    for (let i = 0; i < 3; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (helpfulMarksGiven[dk]) prunedMarks[dk] = helpfulMarksGiven[dk];
    }
    prunedMarks[today] = updatedTodayMarks;
    setHelpfulMarksGiven(prunedMarks);
    await setData(KEYS.HELPFUL_MARKS_GIVEN, prunedMarks);

    const newScore = newReputation[msg.senderId];
    const newBadge = BADGES.find((b) => b.threshold === newScore);
    const newNotifs: AppNotification[] = [];

    if (newBadge && msg.senderId === user.id) {
      setPendingBadge(newBadge);
    }

    if (newBadge) {
      newNotifs.push({
        id: generateId(),
        userId: msg.senderId,
        title: `Badge earned: ${newBadge.emoji} ${newBadge.label}`,
        body: newBadge.description,
        createdAt: Date.now(),
        read: false,
      });
    }

    newNotifs.push({
      id: generateId(),
      userId: msg.senderId,
      title: `${user.username} found your message helpful`,
      body: 'Your support is making a difference. Keep being there for others.',
      linkRoomId: roomId,
      createdAt: Date.now(),
      read: false,
    });

    setNotifications((prev) => {
      const updated = [...newNotifs, ...prev];
      setData(KEYS.NOTIFICATIONS, updated);
      return updated;
    });
  }, [user, messages, reputation, helpfulMarksGiven]);

  const addReaction = useCallback((messageId: string, roomId: string, emoji: string) => {
    if (!user) return;
    setMessages((prev) => {
      const roomMsgs = prev[roomId] || [];
      const updated = {
        ...prev,
        [roomId]: roomMsgs.map((m) => {
          if (m.id !== messageId) return m;
          const reactions = { ...(m.reactions || {}) };
          const users = reactions[emoji] || [];
          if (users.includes(user.id)) {
            reactions[emoji] = users.filter((uid) => uid !== user.id);
            if (reactions[emoji].length === 0) delete reactions[emoji];
          } else {
            reactions[emoji] = [...users, user.id];
          }
          return { ...m, reactions };
        }),
      };
      setData(KEYS.MESSAGES, updated);
      return updated;
    });
  }, [user]);

  const reportContent = useCallback(async (
    targetUserId?: string, messageId?: string, roomId?: string, reason?: string
  ) => {
    const report: Report = {
      id: generateId(),
      reporterId: user?.id || '',
      targetUserId,
      messageId,
      roomId,
      reason: reason || 'Inappropriate content',
      createdAt: Date.now(),
    };
    const updated = [report, ...reports];
    setReports(updated);

    const notif: AppNotification = {
      id: generateId(),
      userId: user?.id || '',
      title: 'Report submitted',
      body: 'Thank you for helping keep our community safe. We will review this shortly.',
      createdAt: Date.now(),
      read: false,
    };
    const updatedNotifs = [notif, ...notifications];
    setNotifications(updatedNotifs);
    await setData(KEYS.NOTIFICATIONS, updatedNotifs);
  }, [user, reports, notifications]);

  const value = useMemo(() => ({
    user,
    setUser,
    createUser,
    updateUser,
    updateSubscription,
    checkins,
    addCheckin,
    todayCheckin,
    rooms,
    messages,
    addMessage,
    helpfulMarksGiven,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllRead,
    consents,
    giveConsent,
    blockedUsers,
    blockUser,
    supportRequests,
    requestSupport,
    therapistQueue,
    requestTherapist,
    canMessageTherapist,
    therapistMessagesUsed,
    reports,
    reportContent,
    reputation,
    earnedBadges,
    markMessageHelpful,
    addReaction,
    streakData,
    isLoading,
    pendingMilestone,
    clearPendingMilestone,
    pendingBadge,
    clearPendingBadge,
    setAvatar,
    useStreakFreeze: useStreakFreezeCallback,
    journalEntries,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    safetyPlan,
    saveSafetyPlan,
    pendingSuggestion,
    clearPendingSuggestion,
    gratitudes,
    addGratitude,
    canPostGratitudeToday,
    moodSessions,
    addMoodSession,
  }), [
    user, setUser, createUser, updateUser, updateSubscription, checkins, addCheckin, todayCheckin,
    rooms, messages, addMessage, helpfulMarksGiven, notifications, unreadCount,
    markNotificationRead, markAllRead, consents, giveConsent,
    blockedUsers, blockUser, supportRequests, requestSupport,
    therapistQueue, requestTherapist, canMessageTherapist, therapistMessagesUsed,
    reports, reportContent, reputation, earnedBadges, markMessageHelpful, addReaction, streakData, isLoading,
    pendingMilestone, clearPendingMilestone, pendingBadge, clearPendingBadge, setAvatar, useStreakFreezeCallback,
    journalEntries, addJournalEntry, updateJournalEntry, deleteJournalEntry,
    safetyPlan, saveSafetyPlan, pendingSuggestion, clearPendingSuggestion,
    gratitudes, addGratitude, canPostGratitudeToday,
    moodSessions, addMoodSession,
  ]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
