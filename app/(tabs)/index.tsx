import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Modal, Alert, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
import { useTheme } from '@/contexts/ThemeContext';
import { NMark } from '@/components/NMark';
import { useApp } from '@/contexts/AppContext';
import { CheckInCard } from '@/components/CheckInCard';
import { ConsentSheet } from '@/components/ConsentSheet';
import { MOODS, THERAPIST_MESSAGE_LIMITS, DISTRESSED_MOODS } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';
import { getDailyAffirmation } from '@/lib/affirmations';
import { scheduleStreakReminderIfNeeded } from '@/lib/notifications';

const Colors = StaticColors;

const SIMULATED_GRATITUDES = (() => {
  const now = Date.now();
  return [
    { id: 'sg1', text: 'Grateful for the sunlight through my window this morning.', username: 'Layla', createdAt: now - 7 * 60000 },
    { id: 'sg2', text: 'Today I am thankful for a friend who checked in on me.', username: 'Omar', createdAt: now - 22 * 60000 },
    { id: 'sg3', text: 'My body carried me through another hard day. I am grateful for that.', username: 'Sara', createdAt: now - 65 * 60000 },
    { id: 'sg4', text: 'Grateful for the small moments of quiet before the day starts.', username: 'Ahmed', createdAt: now - 2 * 3600000 },
    { id: 'sg5', text: 'This community makes me feel less alone. Thank you.', username: 'Hana', createdAt: now - 3 * 3600000 },
    { id: 'sg6', text: 'Grateful for music that says what I cannot put into words.', username: 'Reem', createdAt: now - 5 * 3600000 },
    { id: 'sg7', text: 'Thankful that hard days do not last forever.', username: 'Yusuf', createdAt: now - 7 * 3600000 },
    { id: 'sg8', text: 'امتنان لكل لحظة هادئة في يوم مزدحم.', username: 'مريم', createdAt: now - 9 * 3600000 },
    { id: 'sg9', text: 'I am grateful for a kind stranger who smiled at me today.', username: 'Dina', createdAt: now - 12 * 3600000 },
    { id: 'sg10', text: 'Grateful for fresh air and a short walk that cleared my head.', username: 'Khalid', createdAt: now - 16 * 3600000 },
    { id: 'sg11', text: 'أنا ممتنة لكل شخص دعمني بصمت دون أن يطلب شيئاً.', username: 'فاطمة', createdAt: now - 20 * 3600000 },
    { id: 'sg12', text: 'Grateful for my own resilience — I did not give up today.', username: 'Rami', createdAt: now - 23 * 3600000 },
  ];
})();

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const Colors = useColors();
  const { isDark } = useTheme();
  const { user, todayCheckin, checkins, rooms, requestTherapist, canMessageTherapist, therapistMessagesUsed, streakData, pendingMilestone, clearPendingMilestone, pendingBadge, clearPendingBadge, pendingSuggestion, clearPendingSuggestion, gratitudes, addGratitude, canPostGratitudeToday } = useApp();
  const { language, t, isRTL } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const affirmation = getDailyAffirmation();
  const [showMonthlyMood, setShowMonthlyMood] = useState(false);
  const [showMoodSuggestion, setShowMoodSuggestion] = useState(false);

  React.useEffect(() => {
    if (pendingSuggestion) {
      setShowMoodSuggestion(true);
    }
  }, [pendingSuggestion]);

  React.useEffect(() => {
    if (user) {
      scheduleStreakReminderIfNeeded(!!todayCheckin);
    }
  }, [user?.id, !!todayCheckin]);

  React.useEffect(() => {
    if (!user) {
      router.replace('/onboarding');
    }
  }, [user]);

  if (!user) return null;

  const greeting = getGreeting();
  const recentCheckins = checkins.slice(0, 5);
  const groupRooms = rooms.filter(r => r.roomType === 'group' && (r.roomLanguage === language || !r.roomLanguage));
  const now = Date.now();
  const supportThreads = rooms.filter(r =>
    r.roomType === 'support_thread' &&
    r.createdBy === user.id &&
    (!r.expiresAt || r.expiresAt > now)
  );
  const privateChats = rooms.filter(r =>
    r.roomType === 'private' && r.createdBy === user.id
  );

  const totalActive = groupRooms.reduce((sum, r) => sum + (r.activeNow || 0), 0);

  const last7 = checkins.slice(0, 7).reverse();

  const last30 = checkins.slice(0, 30).reverse();

  function getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return tr(t.home.goodMorning, language);
    if (h < 17) return tr(t.home.goodAfternoon, language);
    return tr(t.home.goodEvening, language);
  }

  function getMonthlyGrid() {
    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const grid: Array<{ day: number; mood: typeof MOODS[number] | null }> = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const checkin = checkins.find(c => {
        const cDate = new Date(c.createdAt);
        return cDate.getFullYear() === today.getFullYear() &&
          cDate.getMonth() === today.getMonth() &&
          cDate.getDate() === d;
      });
      const moodInfo = checkin ? MOODS.find(m => m.key === checkin.mood) || null : null;
      grid.push({ day: d, mood: moodInfo });
    }
    return { grid, monthName: today.toLocaleDateString(language === 'ar' ? 'ar' : 'en', { month: 'long', year: 'numeric' }) };
  }

  const [gratitudeText, setGratitudeText] = useState('');
  const [gratitudePosting, setGratitudePosting] = useState(false);

  const handlePostGratitude = async () => {
    if (!gratitudeText.trim() || !canPostGratitudeToday || gratitudePosting) return;
    setGratitudePosting(true);
    try {
      await addGratitude(gratitudeText.trim());
      setGratitudeText('');
    } finally {
      setGratitudePosting(false);
    }
  };

  const allGratitudes = React.useMemo(() => {
    const real = gratitudes.map(g => ({ id: g.id, text: g.text, username: g.username, createdAt: g.createdAt }));
    return [...real, ...SIMULATED_GRATITUDES].sort((a, b) => b.createdAt - a.createdAt);
  }, [gratitudes]);

  const [showTherapistConsent, setShowTherapistConsent] = useState(false);
  const [showMessageForm, setShowMessageForm] = useState(false);
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [showBadgeModal, setShowBadgeModal] = useState(false);

  React.useEffect(() => {
    if (pendingMilestone) {
      setShowMilestoneModal(true);
    }
  }, [pendingMilestone]);

  React.useEffect(() => {
    if (pendingBadge) {
      setShowBadgeModal(true);
    }
  }, [pendingBadge]);

  function getWeeklyInsight() {
    const now = new Date();
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    const weekCheckins = checkins.filter(c => c.createdAt >= sevenDaysAgo);
    if (weekCheckins.length < 3) return null;
    const moodCounts: Record<string, number> = {};
    weekCheckins.forEach(c => { moodCounts[c.mood] = (moodCounts[c.mood] || 0) + 1; });
    const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const moodInfo = MOODS.find(m => m.key === topMood);
    return { count: weekCheckins.length, moodInfo };
  }

  const weeklyInsight = getWeeklyInsight();
  const [therapistMessage, setTherapistMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  const handleRequestTherapist = () => {
    if (user.subscription === 'free') {
      const msg = tr(t.home.upgradeRequiredMsg, language);
      if (Platform.OS === 'web') {
        if (confirm(msg)) {
          router.push('/plans');
        }
      } else {
        Alert.alert(tr(t.home.upgradeRequiredTitle, language), msg, [
          { text: tr(t.home.cancel, language), style: 'cancel' },
          { text: tr(t.home.viewPlans, language), onPress: () => router.push('/plans') },
        ]);
      }
      return;
    }

    if (!canMessageTherapist()) {
      const msg = `${tr(t.home.messageLimitMsg, language)}`;
      if (Platform.OS === 'web') {
        if (confirm(msg)) {
          router.push('/plans');
        }
      } else {
        Alert.alert(tr(t.home.messageLimitReached, language), msg, [
          { text: tr(t.home.ok, language), style: 'cancel' },
          { text: tr(t.home.upgrade, language), onPress: () => router.push('/plans') },
        ]);
      }
      return;
    }

    setShowTherapistConsent(true);
  };

  const handleConsentAccepted = () => {
    setShowTherapistConsent(false);
    setShowMessageForm(true);
  };

  const handleSendTherapistMessage = async () => {
    const trimmed = therapistMessage.trim();
    if (!trimmed || sendingMessage) return;

    setSendingMessage(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const item = await requestTherapist(todayCheckin?.topic || 'General', trimmed);
    setSendingMessage(false);
    setTherapistMessage('');
    setShowMessageForm(false);

    if (item.privateRoomId) {
      router.push({ pathname: '/room/[id]', params: { id: item.privateRoomId } });
    }
  };

  const handleOpenSupportThread = (roomId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/room/[id]', params: { id: roomId } });
  };

  const subscriptionLabel = user.subscription === 'free'
    ? tr(t.common.free, language)
    : user.subscription === 'basic'
      ? tr(t.common.basic, language)
      : tr(t.common.premium, language);

  const rtlText = isRTL ? { textAlign: 'right' as const } : {};

  const { grid: monthlyGrid, monthName } = getMonthlyGrid();

  const moodSuggestionData = React.useMemo(() => {
    if (!pendingSuggestion) return null;
    const moodInfo = MOODS.find(m => m.key === pendingSuggestion);
    const isDistressed = DISTRESSED_MOODS.includes(pendingSuggestion);
    return {
      moodInfo,
      suggestions: isDistressed ? [
        {
          icon: 'leaf-outline' as const,
          color: Colors.sky,
          titleEn: 'Breathe',
          titleAr: 'تنفس',
          descEn: 'A 4-7-8 breathing exercise',
          descAr: 'تمرين تنفس ٤-٧-٨',
          onPress: () => { setShowMoodSuggestion(false); clearPendingSuggestion(); router.push('/breathe' as any); },
        },
        {
          icon: 'moon-outline' as const,
          color: Colors.primary,
          titleEn: 'Meditate',
          titleAr: 'تأمل',
          descEn: 'A guided session for you',
          descAr: 'جلسة تأمل موجّهة',
          onPress: () => { setShowMoodSuggestion(false); clearPendingSuggestion(); router.push('/meditate' as any); },
        },
        {
          icon: 'book-outline' as const,
          color: Colors.accent,
          titleEn: 'Journal',
          titleAr: 'دوّن أفكارك',
          descEn: 'Write out your feelings',
          descAr: 'اكتب مشاعرك',
          onPress: () => { setShowMoodSuggestion(false); clearPendingSuggestion(); router.push('/(tabs)/journal' as any); },
        },
      ] : [],
    };
  }, [pendingSuggestion, Colors, clearPendingSuggestion]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset, backgroundColor: Colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >

        {/* ─── DARK HERO HEADER ─── */}
        <LinearGradient
          colors={[Colors.hero, Colors.heroMid, Colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerDecorCircle} />
          <View style={styles.headerDecorCircle2} />
          <View style={[styles.brandRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.brandLeft, isRTL && { flexDirection: 'row-reverse' }]}>
              <NMark size="sm" />
              <Text style={styles.brandName}>Nestled</Text>
            </View>
            <View style={styles.headerRight}>
              {streakData.currentStreak > 0 && (
                <View style={[styles.streakPill, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="flame" size={14} color="rgba(255,255,255,0.9)" />
                  <Text style={styles.streakText}>{streakData.currentStreak}</Text>
                </View>
              )}
              <Pressable
                onPress={() => router.push('/(tabs)/profile' as any)}
                style={styles.avatarBtn}
              >
                <Text style={user.avatarEmoji ? styles.avatarEmoji : styles.avatarText}>
                  {user.avatarEmoji || user.username.charAt(0).toUpperCase()}
                </Text>
              </Pressable>
            </View>
          </View>
          <Text style={[styles.greeting, rtlText]}>{greeting},</Text>
          <Text style={[styles.username, rtlText]}>{user.username}</Text>

          {/* Live activity pill — sits inside header so it feels attached */}
          {totalActive > 0 && (
            <View style={[styles.pulseRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.pulseDot} />
              <Text style={styles.pulseText}>
                {totalActive} {tr(t.home.peopleSharing, language)}
              </Text>
            </View>
          )}
        </LinearGradient>

        {/* ─── SECTION 1: WELCOME GUIDE (new users only) ─── */}
        {checkins.length === 0 && (
          <View style={styles.card}>
            <View style={[styles.cardHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.cardIconWrap}>
                <Ionicons name="sparkles" size={16} color={Colors.primary} />
              </View>
              <Text style={[styles.cardTitle, rtlText]}>
                {language === 'ar' ? 'مرحباً، ابدأ رحلتك' : 'Welcome — here\'s where to start'}
              </Text>
            </View>
            <View style={styles.guidedSteps}>
              {[
                { ionicon: 'heart' as const, color: Colors.primary, text: language === 'ar' ? 'سجّل مزاجك اليوم' : 'Log how you feel today', done: !!todayCheckin },
                { ionicon: 'chatbubbles' as const, color: Colors.secondary, text: language === 'ar' ? 'تصفح غرف الدعم' : 'Browse a support room', done: false },
                { ionicon: 'star' as const, color: Colors.accent, text: language === 'ar' ? 'اقرأ التأكيد اليومي' : 'Read your daily affirmation', done: false },
              ].map((step, i) => (
                <View key={i} style={[styles.guidedStep, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={[styles.guidedStepDot, step.done && { backgroundColor: Colors.success + '20', borderColor: Colors.success }]}>
                    {step.done
                      ? <Ionicons name="checkmark" size={14} color={Colors.success} />
                      : <Ionicons name={step.ionicon} size={14} color={step.color} />
                    }
                  </View>
                  <Text style={[
                    styles.guidedStepText,
                    step.done && { textDecorationLine: 'line-through', color: Colors.textTertiary },
                    isRTL && { textAlign: 'right' },
                  ]}>{step.text}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ─── SECTION 2: TODAY'S MOOD ─── */}
        {!todayCheckin ? (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push('/checkin');
            }}
            style={({ pressed }) => [
              styles.checkinCta,
              isRTL && { flexDirection: 'row-reverse' as const },
              pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] },
            ]}
            testID="checkin-cta"
          >
            <View style={styles.ctaIconWrap}>
              <Ionicons name="heart" size={26} color="#FFF" />
            </View>
            <View style={styles.ctaContent}>
              <Text style={[styles.ctaTitle, rtlText]}>{tr(t.home.howAreYouFeeling, language)}</Text>
              <Text style={[styles.ctaSubtitle, rtlText]}>{tr(t.home.takeAMoment, language)}</Text>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={20} color="rgba(255,255,255,0.55)" />
          </Pressable>
        ) : (
          <View style={styles.card}>
            <View style={[styles.cardHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
              <Text style={[styles.cardTitle, rtlText]}>{tr(t.home.todayCheckinComplete, language)}</Text>
            </View>
            <View style={[styles.todayMoodRow, isRTL && { flexDirection: 'row-reverse' }]}>
              {(() => {
                const moodInfo = MOODS.find(m => m.key === todayCheckin.mood);
                const moodColor = moodInfo?.color || Colors.primary;
                const moodKey = todayCheckin.mood as keyof typeof t.moods;
                return (
                  <View style={[styles.todayMoodBadge, { backgroundColor: moodColor + '18' }, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={{ fontSize: 18 }}>{moodInfo?.emoji || '\u{1F636}'}</Text>
                    <Text style={[styles.todayMoodText, { color: moodColor }]}>{tr(t.moods[moodKey], language)}</Text>
                  </View>
                );
              })()}
              {todayCheckin.topic ? (
                <Text style={[styles.todayTopic, rtlText]}>{todayCheckin.topic}</Text>
              ) : null}
            </View>
          </View>
        )}

        {/* ─── SECTION 3: DAILY AFFIRMATION ─── */}
        <View style={styles.affirmationCard}>
          <View style={[styles.affirmationHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="sparkles" size={14} color={Colors.accent} />
            <Text style={[styles.affirmationLabel, rtlText]}>
              {tr(t.home.dailyAffirmation, language)}
            </Text>
          </View>
          <Text style={[styles.affirmationText, rtlText]}>
            {isRTL ? affirmation.ar : affirmation.en}
          </Text>
        </View>

        {/* ─── SECTION 4: YOUR WEEK (mood trend + insight combined) ─── */}
        {last7.length > 1 && (
          <View style={styles.card}>
            <View style={[styles.cardHeaderRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.cardIconWrap}>
                <Ionicons name="bar-chart" size={15} color={Colors.primary} />
              </View>
              <Text style={[styles.cardTitle, rtlText]}>{tr(t.home.weeklyMood, language)}</Text>
              <Pressable onPress={() => setShowMonthlyMood(true)} style={styles.monthlyBtn}>
                <Text style={styles.monthlyBtnText}>{tr(t.home.monthlyMood, language)}</Text>
              </Pressable>
            </View>
            <View style={[styles.moodDots, isRTL && { flexDirection: 'row-reverse' }]}>
              {last7.map((c, i) => {
                const mInfo = MOODS.find(m => m.key === c.mood);
                const dayName = new Date(c.createdAt).toLocaleDateString(language === 'ar' ? 'ar' : 'en', { weekday: 'short' });
                return (
                  <View key={i} style={styles.moodDotCol}>
                    <Text style={{ fontSize: 20 }}>{mInfo?.emoji || '😶'}</Text>
                    <View style={[styles.moodDot, { backgroundColor: mInfo?.color || Colors.textTertiary }]} />
                    <Text style={styles.moodDotDay}>{dayName}</Text>
                  </View>
                );
              })}
            </View>
            {weeklyInsight && (
              <View style={[styles.insightRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={styles.insightIconWrap}>
                  <Ionicons name="bulb" size={15} color={Colors.primary} />
                </View>
                <Text style={[styles.insightText, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar'
                    ? `سجّلت ${weeklyInsight.count} مرات هذا الأسبوع. مزاجك الأكثر شيوعاً: ${weeklyInsight.moodInfo?.labelAr || ''}`
                    : `${weeklyInsight.count}× check-ins this week · Most common: ${weeklyInsight.moodInfo?.label || ''}`}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ─── SECTION 5: CONNECT & SUPPORT (quick actions) ─── */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeading, rtlText]}>{tr(t.home.quickActions, language)}</Text>
          <View style={styles.actionList}>

            {/* Join a Room */}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/(tabs)/rooms' as any);
              }}
              style={({ pressed }) => [
                styles.actionRow,
                isRTL && { flexDirection: 'row-reverse' },
                pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
              ]}
            >
              <LinearGradient
                colors={[Colors.secondary, Colors.secondary + 'CC']}
                style={styles.actionIconWrap}
              >
                <Ionicons name="chatbubbles" size={26} color="#FFF" />
              </LinearGradient>
              <View style={[styles.actionContent, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.actionLabel, rtlText]}>{tr(t.home.joinRoom, language)}</Text>
                <Text style={[styles.actionSub, rtlText]}>
                  {language === 'ar' ? `${groupRooms.length} فئات للدعم` : `${groupRooms.length} support categories`}
                </Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={Colors.textTertiary} />
            </Pressable>

            {/* Message Therapist */}
            <Pressable
              onPress={handleRequestTherapist}
              style={({ pressed }) => [
                styles.actionRow,
                isRTL && { flexDirection: 'row-reverse' },
                pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
              ]}
            >
              <LinearGradient
                colors={[Colors.accent, Colors.accent + 'CC']}
                style={styles.actionIconWrap}
              >
                <Ionicons name="mail" size={26} color="#FFF" />
              </LinearGradient>
              <View style={[styles.actionContent, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.actionLabel, rtlText]}>{tr(t.home.messageTherapist, language)}</Text>
                <Text style={[styles.actionSub, rtlText]}>
                  {user.subscription === 'free'
                    ? tr(t.home.upgradeRequired, language)
                    : user.subscription === 'basic'
                      ? `${Math.max(0, 3 - therapistMessagesUsed)} ${tr(t.home.messagesLeft, language)}`
                      : tr(t.home.unlimited, language)}
                </Text>
              </View>
              {user.subscription === 'free' && (
                <View style={styles.actionBadge}>
                  <Text style={styles.actionBadgeText}>{language === 'ar' ? 'ترقية' : 'Pro'}</Text>
                </View>
              )}
              {user.subscription !== 'free' && (
                <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={Colors.textTertiary} />
              )}
            </Pressable>

            {/* Breathe */}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/breathe' as any);
              }}
              style={({ pressed }) => [
                styles.actionRow,
                isRTL && { flexDirection: 'row-reverse' },
                pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
              ]}
            >
              <LinearGradient
                colors={[Colors.sky, Colors.sky + 'CC']}
                style={styles.actionIconWrap}
              >
                <Ionicons name="leaf" size={26} color="#FFF" />
              </LinearGradient>
              <View style={[styles.actionContent, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.actionLabel, rtlText]}>
                  {language === 'ar' ? 'تمرين التنفس' : 'Breathe'}
                </Text>
                <Text style={[styles.actionSub, rtlText]}>
                  {language === 'ar' ? '٣ تقنيات للاسترخاء' : '3 calming techniques'}
                </Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={Colors.textTertiary} />
            </Pressable>

            {/* Meditate */}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/meditate' as any);
              }}
              style={({ pressed }) => [
                styles.actionRow,
                isRTL && { flexDirection: 'row-reverse' },
                pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
              ]}
            >
              <LinearGradient
                colors={[Colors.primary, Colors.primary + 'CC']}
                style={styles.actionIconWrap}
              >
                <Ionicons name="moon" size={26} color="#FFF" />
              </LinearGradient>
              <View style={[styles.actionContent, isRTL && { alignItems: 'flex-end' }]}>
                <Text style={[styles.actionLabel, rtlText]}>
                  {language === 'ar' ? 'التأمل الموجّه' : 'Meditate'}
                </Text>
                <Text style={[styles.actionSub, rtlText]}>
                  {language === 'ar' ? '٦ جلسات مخصصة' : '6 guided sessions'}
                </Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={Colors.textTertiary} />
            </Pressable>

          </View>
        </View>

        {/* ─── SECTION 6: ACTIVE CONVERSATIONS ─── */}
        {(privateChats.length > 0 || supportThreads.length > 0) && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeading, rtlText]}>
              {language === 'ar' ? 'محادثاتك' : 'Your Conversations'}
            </Text>
            {privateChats.map((chat) => (
              <Pressable
                key={chat.id}
                onPress={() => handleOpenSupportThread(chat.id)}
                style={({ pressed }) => [
                  styles.threadCard,
                  pressed && { opacity: 0.9 },
                  isRTL && { flexDirection: 'row-reverse' },
                ]}
              >
                <View style={styles.threadIcon}>
                  <Ionicons name="mail-open" size={20} color={Colors.primary} />
                </View>
                <View style={styles.threadContent}>
                  <Text style={[styles.threadTitle, rtlText]}>{chat.category}</Text>
                  <Text style={[styles.threadMeta, rtlText]}>{tr(t.home.asyncConversation, language)}</Text>
                </View>
                <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={Colors.textTertiary} />
              </Pressable>
            ))}
            {supportThreads.map((thread) => {
              const expiresIn = thread.expiresAt ? Math.max(0, Math.ceil((thread.expiresAt - Date.now()) / 3600000)) : 0;
              return (
                <Pressable
                  key={thread.id}
                  onPress={() => handleOpenSupportThread(thread.id)}
                  style={({ pressed }) => [
                    styles.threadCard,
                    pressed && { opacity: 0.9 },
                    isRTL && { flexDirection: 'row-reverse' },
                  ]}
                >
                  <View style={[styles.threadIcon, { backgroundColor: Colors.accentMuted }]}>
                    <Ionicons name="heart-circle" size={22} color={Colors.accent} />
                  </View>
                  <View style={styles.threadContent}>
                    <Text style={[styles.threadTitle, rtlText]}>{thread.category}</Text>
                    <Text style={[styles.threadMeta, rtlText]}>
                      {expiresIn > 0 ? `${tr(t.home.expiresIn, language)} ${expiresIn}h` : tr(t.home.expired, language)}
                    </Text>
                  </View>
                  <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={Colors.textTertiary} />
                </Pressable>
              );
            })}
          </View>
        )}

        {/* ─── SECTION 7: RECENT CHECK-INS ─── */}
        {recentCheckins.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeading, rtlText]}>{tr(t.home.recentCheckins, language)}</Text>
            <View style={styles.historyList}>
              {recentCheckins.map((c) => (
                <CheckInCard key={c.id} checkin={c} />
              ))}
            </View>
          </View>
        )}

        {/* ─── SECTION 8: GRATITUDE WALL ─── */}
        <View style={styles.section}>
          <View style={[styles.sectionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.sectionHeaderLeft, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={styles.sectionIcon}>🌻</Text>
              <Text style={[styles.sectionHeading, rtlText]}>
                {language === 'ar' ? 'جدار الامتنان' : 'Gratitude Wall'}
              </Text>
            </View>
          </View>

          {canPostGratitudeToday ? (
            <View style={[styles.gratInputRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <TextInput
                style={[styles.gratInput, { backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.borderLight }, isRTL && { textAlign: 'right' }]}
                placeholder={language === 'ar' ? 'أنا ممتن لـ…' : 'I am grateful for…'}
                placeholderTextColor={Colors.textTertiary}
                value={gratitudeText}
                onChangeText={setGratitudeText}
                maxLength={120}
                returnKeyType="send"
                onSubmitEditing={handlePostGratitude}
              />
              <Pressable
                onPress={handlePostGratitude}
                disabled={!gratitudeText.trim() || gratitudePosting}
                style={({ pressed }) => [
                  styles.gratSendBtn,
                  { backgroundColor: Colors.primary },
                  (!gratitudeText.trim() || gratitudePosting) && { opacity: 0.45 },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons name="send" size={16} color="#FFF" />
              </Pressable>
            </View>
          ) : (
            <View style={[styles.gratPostedBadge, { backgroundColor: Colors.success + '18', borderColor: Colors.success + '40' }]}>
              <Ionicons name="checkmark-circle" size={15} color={Colors.success} />
              <Text style={[styles.gratPostedText, { color: Colors.success }]}>
                {language === 'ar' ? 'شاركت امتنانك اليوم ✓' : 'You shared your gratitude today ✓'}
              </Text>
            </View>
          )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.gratWallRow}>
            {allGratitudes.map((g) => (
              <View key={g.id} style={[styles.gratCard, { backgroundColor: Colors.surface, borderColor: Colors.borderLight }]}>
                <Text style={[styles.gratCardText, { color: Colors.text }]} numberOfLines={4}>{g.text}</Text>
                <Text style={[styles.gratCardUser, { color: Colors.textTertiary }]}>— {g.username}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* ─── SECTION 9: YOUR PLAN (always last) ─── */}
        <Pressable
          onPress={() => router.push('/plans')}
          style={({ pressed }) => [styles.planBanner, pressed && { opacity: 0.9 }, isRTL && { flexDirection: 'row-reverse' }]}
        >
          <View style={[styles.planBadge, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons
              name={user.subscription === 'free' ? 'home-outline' : user.subscription === 'basic' ? 'star-outline' : 'diamond-outline'}
              size={14}
              color={Colors.primary}
            />
            <Text style={styles.planBadgeText}>{subscriptionLabel} {tr(t.home.plan, language)}</Text>
          </View>
          <Text style={[styles.planCta, rtlText]}>
            {user.subscription === 'free' ? tr(t.home.upgradeForTherapist, language) : tr(t.home.managePlan, language)}
          </Text>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={14} color={Colors.textTertiary} />
        </Pressable>

      </ScrollView>

      <Modal
        visible={showMonthlyMood}
        animationType="slide"
        transparent
        onRequestClose={() => setShowMonthlyMood(false)}
      >
        <View style={styles.monthlyOverlay}>
          <View style={[styles.monthlySheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.monthlySheetHeader}>
              <Text style={styles.monthlyTitle}>{tr(t.home.monthlyMood, language)}</Text>
              <Text style={styles.monthlySubtitle}>{monthName}</Text>
            </View>
            <View style={styles.monthlyGrid}>
              {monthlyGrid.map((item, idx) => (
                <View key={idx} style={styles.monthlyCell}>
                  <Text style={styles.monthlyCellDay}>{item.day}</Text>
                  <Text style={{ fontSize: 18 }}>{item.mood?.emoji || '·'}</Text>
                </View>
              ))}
            </View>
            <View style={styles.monthlyLegend}>
              {MOODS.map((m) => (
                <View key={m.key} style={styles.legendItem}>
                  <Text style={{ fontSize: 12 }}>{m.emoji}</Text>
                  <Text style={styles.legendLabel}>{tr(t.moods[m.key as keyof typeof t.moods], language)}</Text>
                </View>
              ))}
            </View>
            <Pressable onPress={() => setShowMonthlyMood(false)} style={styles.monthlyCloseBtn}>
              <Text style={styles.monthlyCloseBtnText}>{tr(t.home.ok, language)}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showMilestoneModal && !!pendingMilestone}
        animationType="fade"
        transparent
        onRequestClose={() => { setShowMilestoneModal(false); clearPendingMilestone(); }}
      >
        <View style={styles.milestoneOverlay}>
          <View style={[styles.milestoneSheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={styles.milestoneConfettiWrap}>
              <Ionicons name="ribbon" size={42} color={Colors.accent} />
            </View>
            <Text style={styles.milestoneNumber}>{pendingMilestone}</Text>
            <Text style={styles.milestoneDays}>{language === 'ar' ? 'يوم متتالي' : 'Day Streak'}</Text>
            <Text style={styles.milestoneMsg}>
              {language === 'ar'
                ? 'استمرارك ملهم. أنت تبني عادة صحية حقيقية.'
                : 'Your consistency is inspiring. You\'re building something real.'}
            </Text>
            <View style={[styles.milestoneStreakPill]}>
              <Ionicons name="flame" size={18} color={Colors.accent} />
              <Text style={styles.milestoneStreakLabel}>
                {language === 'ar' ? `${pendingMilestone} يوم` : `${pendingMilestone} days strong`}
              </Text>
            </View>
            <Pressable
              onPress={() => { setShowMilestoneModal(false); clearPendingMilestone(); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}
              style={styles.milestoneCta}
            >
              <Ionicons name="heart" size={16} color="#FFF" />
              <Text style={styles.milestoneCtaText}>{language === 'ar' ? 'شكراً' : 'Keep going'}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Badge Unlocked Celebration Modal */}
      <Modal
        visible={showBadgeModal && !!pendingBadge}
        animationType="fade"
        transparent
        onRequestClose={() => { setShowBadgeModal(false); clearPendingBadge(); }}
      >
        <View style={styles.milestoneOverlay}>
          <View style={[styles.milestoneSheet, { paddingBottom: insets.bottom + 24 }]}>
            {/* Glowing badge icon */}
            <View style={stylesBadge.iconRing}>
              <Text style={stylesBadge.badgeEmoji}>{pendingBadge?.emoji}</Text>
            </View>

            <Text style={stylesBadge.tagLine}>
              {tr(t.badges.helpfulTagsReceived, language)}
            </Text>
            <Text style={styles.milestoneNumber}>{pendingBadge?.emoji}</Text>
            <Text style={styles.milestoneDays}>
              {pendingBadge ? tr(t.badges[pendingBadge.key as keyof typeof t.badges] as any, language) : ''}
            </Text>
            <Text style={stylesBadge.descText}>
              {pendingBadge ? tr(t.badges[`${pendingBadge.key}Desc` as keyof typeof t.badges] as any, language) : ''}
            </Text>
            <Text style={styles.milestoneMsg}>{tr(t.badges.badgeEarnedSub, language)}</Text>

            <Pressable
              testID="badge-modal-cta"
              onPress={() => {
                setShowBadgeModal(false);
                clearPendingBadge();
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
              style={styles.milestoneCta}
            >
              <Ionicons name="heart" size={16} color="#FFF" />
              <Text style={styles.milestoneCtaText}>{tr(t.badges.badgeEarnedCta, language)}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ─── MOOD SUGGESTION MODAL ─── */}
      <Modal
        visible={showMoodSuggestion && !!pendingSuggestion && !!moodSuggestionData}
        animationType="slide"
        transparent
        onRequestClose={() => { setShowMoodSuggestion(false); clearPendingSuggestion(); }}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <View style={{
            backgroundColor: Colors.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            padding: 24,
            paddingBottom: insets.bottom + 28,
            gap: 16,
          }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderLight, alignSelf: 'center', marginBottom: 4 }} />
            <View style={{ alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 32 }}>{moodSuggestionData?.moodInfo?.emoji}</Text>
              <Text style={{ fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text, textAlign: 'center' }}>
                {language === 'ar' ? 'نحن هنا معك' : "We\u2019re here with you"}
              </Text>
              <Text style={{ fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 }}>
                {language === 'ar'
                  ? 'يبدو أنك تمر بوقت صعب. هل تريد تجربة أحد هذه الأنشطة؟'
                  : 'It sounds like you\'re having a hard time. Would any of these help?'}
              </Text>
            </View>
            {moodSuggestionData?.suggestions.map((s, i) => (
              <Pressable
                key={i}
                onPress={s.onPress}
                style={({ pressed }) => [{
                  flexDirection: 'row' as const,
                  alignItems: 'center' as const,
                  gap: 14,
                  backgroundColor: Colors.surfaceElevated,
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: Colors.borderLight,
                  opacity: pressed ? 0.88 : 1,
                }]}
              >
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: s.color + '18', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={s.icon} size={22} color={s.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.text }}>{language === 'ar' ? s.titleAr : s.titleEn}</Text>
                  <Text style={{ fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary }}>{language === 'ar' ? s.descAr : s.descEn}</Text>
                </View>
                <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={Colors.textTertiary} />
              </Pressable>
            ))}
            <Pressable
              onPress={() => { setShowMoodSuggestion(false); clearPendingSuggestion(); }}
              style={{ paddingVertical: 12, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.textTertiary }}>
                {language === 'ar' ? 'ليس الآن' : 'Not right now'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showTherapistConsent}
        animationType="slide"
        transparent
        onRequestClose={() => setShowTherapistConsent(false)}
      >
        <View style={styles.disclaimerOverlay}>
          <View style={[styles.disclaimerSheet, { paddingBottom: insets.bottom + 16 }]}>
            <ConsentSheet
              roomName="therapist"
              variant="therapist"
              onAccept={handleConsentAccepted}
              onDecline={() => setShowTherapistConsent(false)}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={showMessageForm}
        animationType="slide"
        transparent
        onRequestClose={() => setShowMessageForm(false)}
      >
        <View style={styles.disclaimerOverlay}>
          <View style={[styles.messageFormSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={[styles.aminaMiniCard, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.aminaMiniPortrait}>
                <Ionicons name="medical" size={24} color={Colors.primary} />
              </View>
              <View style={styles.aminaMiniInfo}>
                <Text style={[styles.aminaMiniName, isRTL && { textAlign: 'right' }]}>Dr. Amina Hassan</Text>
                <Text style={[styles.aminaMiniTitle, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? 'طبيبة نفسية إكلينيكية' : 'Licensed Clinical Psychologist'}
                </Text>
                <View style={[styles.aminaMiniOnline, isRTL && { flexDirection: 'row-reverse' }]}>
                  <View style={styles.aminaMiniDot} />
                  <Text style={styles.aminaMiniOnlineText}>{language === 'ar' ? 'متاحة الآن' : 'Available now'}</Text>
                </View>
              </View>
            </View>
            <Text style={styles.messageFormTitle}>{tr(t.home.writeToTherapist, language)}</Text>
            <Text style={[styles.messageFormSubtitle, rtlText]}>
              {tr(t.home.writeToTherapistDesc, language)}
            </Text>
            <TextInput
              style={[styles.messageFormInput, rtlText]}
              value={therapistMessage}
              onChangeText={setTherapistMessage}
              placeholder={tr(t.home.shareWhatsOnMind, language)}
              placeholderTextColor={Colors.textTertiary}
              multiline
              maxLength={1000}
              textAlignVertical="top"
              testID="therapist-message-input"
            />
            <Pressable
              onPress={handleSendTherapistMessage}
              disabled={!therapistMessage.trim() || sendingMessage}
              style={({ pressed }) => [
                styles.messageFormSendBtn,
                (!therapistMessage.trim() || sendingMessage) && { opacity: 0.5 },
                pressed && { opacity: 0.9 },
              ]}
              testID="send-therapist-message"
            >
              <Ionicons name="send" size={18} color="#FFF" />
              <Text style={styles.messageFormSendText}>
                {sendingMessage ? tr(t.home.sending, language) : tr(t.home.sendMessage, language)}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setShowMessageForm(false);
                setTherapistMessage('');
              }}
              style={styles.messageFormCancelBtn}
            >
              <Text style={styles.messageFormCancelText}>{tr(t.home.cancel, language)}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    gap: 14,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 14,
    marginHorizontal: 16,
    shadowColor: '#1A0A12',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  section: {
    gap: 10,
    paddingHorizontal: 16,
  },
  sectionHeading: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionIcon: {
    fontSize: 18,
  },
  gratInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gratInput: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  gratSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gratPostedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  gratPostedText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  gratWallRow: {
    paddingVertical: 4,
    gap: 10,
  },
  gratCard: {
    width: 155,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    justifyContent: 'space-between',
  },
  gratCardText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 19,
    flex: 1,
  },
  gratCardUser: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primaryMuted,
    borderRadius: 12,
    padding: 12,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 34,
    overflow: 'hidden',
    gap: 4,
  },
  headerDecorCircle: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(184,92,110,0.18)',
    top: -90,
    right: -70,
  },
  headerDecorCircle2: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(184,92,110,0.10)',
    bottom: -30,
    left: -40,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greeting: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.1,
  },
  username: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  avatarBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  avatarEmoji: {
    fontSize: 22,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  streakText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  pulseText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.65)',
  },
  insightText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.primaryDark,
    lineHeight: 18,
  },
  insightIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkinCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 18,
    padding: 20,
    gap: 14,
    marginHorizontal: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaContent: {
    flex: 1,
    gap: 3,
  },
  ctaTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  ctaSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
  },
  todayCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 12,
    marginHorizontal: 20,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  todayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  todayMoodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  todayMoodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  todayMoodText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  todayTopic: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  moodTrendCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    marginHorizontal: 20,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  moodTrendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moodTrendLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  monthlyBtn: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  monthlyBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primaryDark,
  },
  moodDots: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  moodDotCol: {
    alignItems: 'center',
    gap: 4,
  },
  moodDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  moodDotDay: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  affirmationCard: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 18,
    padding: 18,
    gap: 10,
    marginHorizontal: 16,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  affirmationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  affirmationLabel: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primaryDark,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  affirmationText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
    lineHeight: 22,
  },
  planBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
  },
  planBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  planCta: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  quickActions: {
    gap: 12,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  actionList: {
    gap: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  actionIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContent: {
    flex: 1,
    gap: 3,
  },
  actionLabel: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  actionSub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  actionBadge: {
    backgroundColor: Colors.accent + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  actionBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.accent,
  },
  actionGradient: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadsSection: {
    gap: 10,
    paddingHorizontal: 20,
  },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 1,
  },
  threadIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadContent: {
    flex: 1,
    gap: 2,
  },
  threadTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  threadMeta: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  historySection: {
    gap: 12,
    paddingHorizontal: 20,
  },
  historyList: {
    gap: 8,
  },
  disclaimerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(44, 37, 32, 0.5)',
    justifyContent: 'flex-end',
  },
  disclaimerSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  messageFormSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 14,
    alignItems: 'center',
  },
  messageFormIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageFormTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  messageFormSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  messageFormInput: {
    alignSelf: 'stretch',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    minHeight: 120,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  messageFormSendBtn: {
    alignSelf: 'stretch',
    backgroundColor: Colors.warm,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  messageFormSendText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  messageFormCancelBtn: {
    paddingVertical: 12,
  },
  messageFormCancelText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.textTertiary,
  },
  monthlyOverlay: {
    flex: 1,
    backgroundColor: 'rgba(44, 37, 32, 0.5)',
    justifyContent: 'flex-end',
  },
  monthlySheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 16,
  },
  monthlySheetHeader: {
    alignItems: 'center',
    gap: 4,
  },
  monthlyTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  monthlySubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  monthlyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    justifyContent: 'flex-start',
  },
  monthlyCell: {
    width: '13%' as any,
    aspectRatio: 1,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  monthlyCellDay: {
    fontSize: 9,
    fontFamily: 'Inter_500Medium',
    color: Colors.textTertiary,
  },
  monthlyLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  legendLabel: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  monthlyCloseBtn: {
    backgroundColor: Colors.warm,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  monthlyCloseBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  guidedCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 14,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  guidedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guidedTitleIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidedTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    flex: 1,
  },
  guidedSteps: {
    gap: 10,
  },
  guidedStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guidedStepDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primaryMuted,
    borderWidth: 1.5,
    borderColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidedStepText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    flex: 1,
  },
  milestoneOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  milestoneSheet: {
    backgroundColor: Colors.surface,
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 360,
  },
  milestoneConfettiWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.accent + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  milestoneNumber: {
    fontSize: 64,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
    lineHeight: 72,
  },
  milestoneDays: {
    fontSize: 22,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  milestoneMsg: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  milestoneStreakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    marginTop: 4,
  },
  milestoneStreakLabel: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  milestoneCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 48,
    marginTop: 8,
  },
  milestoneCtaText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  aminaMiniCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.primaryMuted,
    borderRadius: 16,
    padding: 14,
    alignSelf: 'stretch',
  },
  aminaMiniPortrait: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.primary + '30',
  },
  aminaMiniInfo: {
    flex: 1,
    gap: 2,
  },
  aminaMiniName: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  aminaMiniTitle: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  aminaMiniOnline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  aminaMiniDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  aminaMiniOnlineText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.success,
  },
});

const stylesBadge = StyleSheet.create({
  iconRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: Colors.accent + '18',
    borderWidth: 2,
    borderColor: Colors.accent + '40',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgeEmoji: {
    fontSize: 44,
  },
  tagLine: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  descText: {
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
});
