import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import * as Crypto from 'expo-crypto';
import { getData, setData, KEYS } from '@/lib/storage';
import type {
  User, CheckIn, Room, Message, AppNotification, MoodType,
  SupportRequest, TherapistQueueItem, Report, SubscriptionTier, BadgeKey,
} from '@/lib/types';
import { ROOM_CATEGORIES, SUPPORT_THREAD_TTL_HOURS, PREMIUM_THREAD_TTL_HOURS, THERAPIST_MESSAGE_LIMITS, BADGES } from '@/lib/types';

interface AppContextValue {
  user: User | null;
  setUser: (u: User | null) => void;
  createUser: (username: string) => Promise<User>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  updateSubscription: (tier: SubscriptionTier) => Promise<void>;
  checkins: CheckIn[];
  addCheckin: (mood: MoodType, topic: string, intensity: number, reflection: string) => Promise<CheckIn>;
  todayCheckin: CheckIn | null;
  rooms: Room[];
  messages: Record<string, Message[]>;
  addMessage: (roomId: string, body: string) => Promise<Message | null>;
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
  isLoading: boolean;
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
  'Noor', 'Layla', 'Ahmed', 'Sara', 'Omar', 'Hana', 'Yusuf', 'Dina',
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
  return ROOM_CATEGORIES.map((cat) => ({
    id: cat.key,
    category: cat.label,
    roomType: 'group' as const,
    createdAt: Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000),
    memberCount: Math.floor(Math.random() * 40) + 10,
    activeNow: Math.floor(Math.random() * 8) + 1,
  }));
}

const SAMPLE_MESSAGES: Record<string, string[]> = {
  anxiety: [
    "Breathing exercises have really helped me lately. Has anyone tried the 4-7-8 technique?",
    "I've been feeling this way for a while now. It helps to know I'm not alone.",
    "My therapist suggested grounding techniques. They work better than I expected.",
    "Thank you for sharing. I relate to this so much.",
    "Small steps every day. That's what keeps me going.",
  ],
  work_stress: [
    "Setting boundaries with my manager was the hardest thing but so worth it.",
    "Does anyone else struggle with switching off after work?",
    "I started journaling about work frustrations. Surprisingly calming.",
    "Remember: your worth isn't defined by your productivity.",
    "Sending you all strength. We're in this together.",
  ],
  marriage: [
    "Communication is everything. We started having weekly check-ins.",
    "It's okay to seek couples counseling. It saved our relationship.",
    "Has anyone tried writing letters to their partner instead of texting?",
    "Boundaries with in-laws are so important. Don't feel guilty about it.",
  ],
  loneliness: [
    "Even being surrounded by people, the feeling doesn't always go away.",
    "I found that volunteering helped me connect with others meaningfully.",
    "This community has been such a safe space for me.",
    "One day at a time. That's what I keep telling myself.",
    "Your feelings are valid. Don't let anyone tell you otherwise.",
  ],
  family: [
    "Setting boundaries with family is one of the hardest things to do.",
    "I spoke to a counselor recently and it made a big difference.",
    "Remember that you can love your family and still protect your peace.",
    "Has anyone dealt with generational trauma? How did you start healing?",
  ],
  university: [
    "Exam season is tough. Remember to take breaks.",
    "I found study groups really help with the isolation.",
    "It's okay to not have everything figured out.",
    "Mental health days are valid. Take them when you need to.",
  ],
  bullying: [
    "You are not what they say about you. Remember that.",
    "Documenting everything helped me when I needed to report it.",
    "Finding one supportive person makes all the difference.",
    "Healing takes time. Be patient with yourself.",
  ],
  grief: [
    "Grief isn't linear. Some days are harder than others.",
    "I found comfort in keeping a memory journal.",
    "It's okay to still feel their absence years later.",
    "Talking about them keeps their memory alive. Share when you're ready.",
  ],
};

function generateMessages(roomId: string): Message[] {
  const msgs: Message[] = [];
  const roomMsgs = SAMPLE_MESSAGES[roomId] || SAMPLE_MESSAGES.anxiety;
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
      title: 'Welcome to Sukoon',
      body: 'Your safe space for support and healing. Start with a daily check-in.',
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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [u, c, n, con, bl, sr, tq, rep] = await Promise.all([
        getData<User>(KEYS.USER),
        getData<CheckIn[]>(KEYS.CHECKINS),
        getData<AppNotification[]>(KEYS.NOTIFICATIONS),
        getData<string[]>(KEYS.CONSENTS),
        getData<string[]>(KEYS.BLOCKS),
        getData<SupportRequest[]>(KEYS.SUPPORT_REQUESTS),
        getData<TherapistQueueItem[]>(KEYS.THERAPIST_QUEUE),
        getData<Record<string, number>>(KEYS.REPUTATION),
      ]);

      if (u) {
        if (!u.subscription) u.subscription = 'free';
        setUserState(u);
      }
      if (c) setCheckins(c);
      if (con) setConsents(con);
      if (bl) setBlockedUsers(bl);
      if (sr) setSupportRequests(sr);
      if (tq) setTherapistQueue(tq);
      if (rep) setReputation(rep);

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

    const notif: AppNotification = {
      id: generateId(),
      userId: user.id,
      title: tier === 'free' ? 'Plan updated' : `Upgraded to ${tier.charAt(0).toUpperCase() + tier.slice(1)}`,
      body: tier === 'free'
        ? 'You are now on the Free plan.'
        : `Welcome to the ${tier.charAt(0).toUpperCase() + tier.slice(1)} plan. Enjoy your new features!`,
      createdAt: Date.now(),
      read: false,
    };
    const updatedNotifs = [notif, ...notifications];
    setNotifications(updatedNotifs);
    await setData(KEYS.NOTIFICATIONS, updatedNotifs);
  }, [user, notifications]);

  const createUser = useCallback(async (username: string): Promise<User> => {
    const newUser: User = {
      id: generateId(),
      username,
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
    const checkin: CheckIn = {
      id: generateId(),
      userId: user?.id || '',
      mood,
      topic,
      intensity,
      reflection,
      createdAt: Date.now(),
      dayKey: getDayKey(),
    };
    const updated = [checkin, ...checkins];
    setCheckins(updated);
    await setData(KEYS.CHECKINS, updated);

    const engagementMessages = [
      { title: 'Others feel this way too', body: `People in the ${topic || 'support'} room are sharing right now. Your words could help someone.`, delay: 3000 },
      { title: 'Your support matters', body: 'Someone in the community could use encouragement today. Join a room and share a kind word.', delay: 15000 },
    ];
    const msg = engagementMessages[Math.floor(Math.random() * engagementMessages.length)];
    const matchingRoom = ROOM_CATEGORIES.find((r) => r.key === topic);
    setTimeout(() => {
      const engNotif: AppNotification = {
        id: generateId(),
        userId: user?.id || '',
        title: msg.title,
        body: msg.body,
        linkRoomId: matchingRoom?.key,
        createdAt: Date.now(),
        read: false,
      };
      setNotifications((prev) => {
        const updated = [engNotif, ...prev];
        setData(KEYS.NOTIFICATIONS, updated);
        return updated;
      });
    }, msg.delay);

    return checkin;
  }, [user, checkins]);

  const todayCheckin = useMemo(() => {
    const today = getDayKey();
    return checkins.find((c) => c.dayKey === today) || null;
  }, [checkins]);

  const addMessage = useCallback(async (roomId: string, body: string): Promise<Message | null> => {
    if (!user) return null;
    const msg: Message = {
      id: generateId(),
      roomId,
      senderId: user.id,
      senderName: user.username,
      body,
      createdAt: Date.now(),
      flagged: false,
      hidden: false,
    };
    setMessages((prev) => ({
      ...prev,
      [roomId]: [...(prev[roomId] || []), msg],
    }));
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
      senderName: 'Sukoon',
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
      senderName: 'Sukoon',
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

  const earnedBadges = useMemo((): BadgeKey[] => {
    if (!user) return [];
    const myScore = reputation[user.id] || 0;
    return BADGES.filter((b) => myScore >= b.threshold).map((b) => b.key);
  }, [user, reputation]);

  const markMessageHelpful = useCallback(async (messageId: string, roomId: string) => {
    if (!user) return;
    const roomMsgs = messages[roomId] || [];
    const msg = roomMsgs.find((m) => m.id === messageId);
    if (!msg || msg.senderId === user.id || msg.senderId === 'system' || msg.senderId === 'therapist_default') return;
    if (msg.markedHelpfulBy?.includes(user.id)) return;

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

    const newScore = newReputation[msg.senderId];
    const newBadge = BADGES.find((b) => b.threshold === newScore);
    const newNotifs: AppNotification[] = [];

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
  }, [user, messages, reputation]);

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
    isLoading,
  }), [
    user, setUser, createUser, updateUser, updateSubscription, checkins, addCheckin, todayCheckin,
    rooms, messages, addMessage, notifications, unreadCount,
    markNotificationRead, markAllRead, consents, giveConsent,
    blockedUsers, blockUser, supportRequests, requestSupport,
    therapistQueue, requestTherapist, canMessageTherapist, therapistMessagesUsed,
    reports, reportContent, reputation, earnedBadges, markMessageHelpful, isLoading,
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
