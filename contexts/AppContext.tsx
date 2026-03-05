import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import * as Crypto from 'expo-crypto';
import { getData, setData, KEYS } from '@/lib/storage';
import type {
  User, CheckIn, Room, Message, AppNotification, MoodType,
  SupportRequest, TherapistQueueItem, Report,
} from '@/lib/types';
import { ROOM_CATEGORIES, SUPPORT_THREAD_TTL_HOURS } from '@/lib/types';

interface AppContextValue {
  user: User | null;
  setUser: (u: User | null) => void;
  createUser: (username: string) => Promise<User>;
  updateUser: (updates: Partial<User>) => Promise<void>;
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
  requestTherapist: (category: string) => Promise<TherapistQueueItem>;
  reports: Report[];
  reportContent: (targetUserId?: string, messageId?: string, roomId?: string, reason?: string) => Promise<void>;
  isLoading: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function getDayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [u, c, n, con, bl, sr] = await Promise.all([
        getData<User>(KEYS.USER),
        getData<CheckIn[]>(KEYS.CHECKINS),
        getData<AppNotification[]>(KEYS.NOTIFICATIONS),
        getData<string[]>(KEYS.CONSENTS),
        getData<string[]>(KEYS.BLOCKS),
        getData<SupportRequest[]>(KEYS.SUPPORT_REQUESTS),
      ]);

      if (u) setUserState(u);
      if (c) setCheckins(c);
      if (con) setConsents(con);
      if (bl) setBlockedUsers(bl);
      if (sr) setSupportRequests(sr);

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

  const createUser = useCallback(async (username: string): Promise<User> => {
    const newUser: User = {
      id: generateId(),
      username,
      lang: 'en',
      roomPref: 'mixed',
      optInNotifications: true,
      quietHoursStart: null,
      quietHoursEnd: null,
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
    const ttlMs = SUPPORT_THREAD_TTL_HOURS * 60 * 60 * 1000;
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
      body: 'Support circle created. This is a safe space to share and connect. This thread will be available for 48 hours.',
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

  const requestTherapist = useCallback(async (category: string): Promise<TherapistQueueItem> => {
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
      createdAt: Date.now(),
      status: 'waiting',
      privateRoomId,
    };
    const updatedQueue = [queueItem, ...therapistQueue];
    setTherapistQueue(updatedQueue);

    const systemMsg: Message = {
      id: generateId(),
      roomId: privateRoomId,
      senderId: 'system',
      senderName: 'Sukoon',
      body: 'You have been added to the therapist queue. A verified therapist will join this private session shortly.',
      createdAt: Date.now(),
      flagged: false,
      hidden: false,
      isSystem: true,
    };
    setMessages((prev) => ({
      ...prev,
      [privateRoomId]: [systemMsg],
    }));

    const notif: AppNotification = {
      id: generateId(),
      userId: user?.id || '',
      title: 'Private support requested',
      body: 'You are in the therapist queue. A therapist will be matched shortly.',
      linkRoomId: privateRoomId,
      createdAt: Date.now(),
      read: false,
    };
    const updatedNotifs = [notif, ...notifications];
    setNotifications(updatedNotifs);
    await setData(KEYS.NOTIFICATIONS, updatedNotifs);

    giveConsent(privateRoomId);

    return queueItem;
  }, [user, therapistQueue, notifications, giveConsent]);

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
    reports,
    reportContent,
    isLoading,
  }), [
    user, setUser, createUser, updateUser, checkins, addCheckin, todayCheckin,
    rooms, messages, addMessage, notifications, unreadCount,
    markNotificationRead, markAllRead, consents, giveConsent,
    blockedUsers, blockUser, supportRequests, requestSupport,
    therapistQueue, requestTherapist, reports, reportContent, isLoading,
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
