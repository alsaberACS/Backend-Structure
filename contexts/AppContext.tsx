import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import * as Crypto from 'expo-crypto';
import { getData, setData, KEYS } from '@/lib/storage';
import type { User, CheckIn, Room, Message, AppNotification, MoodType, SupportRequest } from '@/lib/types';
import { ROOM_CATEGORIES } from '@/lib/types';

interface AppContextValue {
  user: User | null;
  setUser: (u: User | null) => void;
  createUser: (username: string) => Promise<User>;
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
  requestSupport: (mood: MoodType, topic: string) => Promise<void>;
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

function generateMessages(roomId: string): Message[] {
  const msgs: Message[] = [];
  const count = Math.floor(Math.random() * 6) + 3;
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const name = randomUser();
    msgs.push({
      id: `${roomId}_msg_${i}`,
      roomId,
      senderId: `sim_${name.toLowerCase()}`,
      senderName: name,
      body: getSimulatedMessage(roomId, i),
      createdAt: now - (count - i) * 120000,
      flagged: false,
      hidden: false,
    });
  }
  return msgs;
}

function getSimulatedMessage(roomId: string, index: number): string {
  const general = [
    "I've been feeling this way for a while now. It helps to know I'm not alone.",
    "Thank you for sharing. I relate to this so much.",
    "Has anyone tried journaling? It helped me process similar feelings.",
    "Sending you all strength. We're in this together.",
    "I found that taking small walks really calms my mind.",
    "Remember: it's okay to not be okay sometimes.",
    "This community has been such a safe space for me.",
    "I spoke to a counselor recently and it made a big difference.",
    "One day at a time. That's what I keep telling myself.",
    "Your feelings are valid. Don't let anyone tell you otherwise.",
  ];
  return general[index % general.length];
}

function generateNotifications(): AppNotification[] {
  const now = Date.now();
  return [
    {
      id: 'notif_1',
      userId: '',
      title: 'Welcome to Sukoon',
      body: 'Your safe space for support and healing. Start with a daily check-in.',
      createdAt: now - 3600000,
      read: false,
    },
    {
      id: 'notif_2',
      userId: '',
      title: 'New activity in Anxiety room',
      body: '3 new messages since your last visit.',
      linkRoomId: 'anxiety',
      createdAt: now - 7200000,
      read: false,
    },
    {
      id: 'notif_3',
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

  const requestSupport = useCallback(async (mood: MoodType, topic: string) => {
    const req: SupportRequest = {
      id: generateId(),
      requesterId: user?.id || '',
      mood,
      topic,
      createdAt: Date.now(),
      status: 'open',
    };
    const updated = [req, ...supportRequests];
    setSupportRequests(updated);
    await setData(KEYS.SUPPORT_REQUESTS, updated);

    const notif: AppNotification = {
      id: generateId(),
      userId: user?.id || '',
      title: 'Support request submitted',
      body: 'A therapist will be matched with you shortly.',
      createdAt: Date.now(),
      read: false,
    };
    const updatedNotifs = [notif, ...notifications];
    setNotifications(updatedNotifs);
    await setData(KEYS.NOTIFICATIONS, updatedNotifs);
  }, [user, supportRequests, notifications]);

  const value = useMemo(() => ({
    user,
    setUser,
    createUser,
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
    isLoading,
  }), [
    user, setUser, createUser, checkins, addCheckin, todayCheckin,
    rooms, messages, addMessage, notifications, unreadCount,
    markNotificationRead, markAllRead, consents, giveConsent,
    blockedUsers, blockUser, supportRequests, requestSupport, isLoading,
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
