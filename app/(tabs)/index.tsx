import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Modal, Alert, TextInput, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { CheckInCard } from '@/components/CheckInCard';
import { ConsentSheet } from '@/components/ConsentSheet';
import { MOODS, THERAPIST_MESSAGE_LIMITS } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';
import { getDailyAffirmation } from '@/lib/affirmations';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, todayCheckin, checkins, rooms, requestTherapist, canMessageTherapist, therapistMessagesUsed, streakData } = useApp();
  const { language, t, isRTL } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const affirmation = getDailyAffirmation();
  const [showMonthlyMood, setShowMonthlyMood] = useState(false);

  React.useEffect(() => {
    if (!user) {
      router.replace('/onboarding');
    }
  }, [user]);

  if (!user) return null;

  const greeting = getGreeting();
  const recentCheckins = checkins.slice(0, 5);
  const groupRooms = rooms.filter(r => r.roomType === 'group');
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

  const [showTherapistConsent, setShowTherapistConsent] = useState(false);
  const [showMessageForm, setShowMessageForm] = useState(false);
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

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        <View style={styles.headerGradient}>
          <View style={[styles.brandRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.brandLeft, isRTL && { flexDirection: 'row-reverse' }]}>
              <Image
                source={require('@/assets/images/icon.png')}
                style={styles.brandMark}
                resizeMode="contain"
              />
              <Text style={styles.brandName}>Nestled</Text>
            </View>
            <View style={styles.headerRight}>
              {streakData.currentStreak > 0 && (
                <View style={[styles.streakPill, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Text style={{ fontSize: 14 }}>🔥</Text>
                  <Text style={styles.streakText}>{streakData.currentStreak}</Text>
                </View>
              )}
              <Pressable
                onPress={() => router.push('/(tabs)/profile' as any)}
                style={styles.avatarBtn}
              >
                <Text style={styles.avatarText}>{user.username.charAt(0).toUpperCase()}</Text>
              </Pressable>
            </View>
          </View>
          <Text style={[styles.greeting, rtlText]}>
            {greeting}, <Text style={styles.username}>{user.username}</Text>
          </Text>
        </View>

        {totalActive > 0 && (
          <View style={[styles.pulseRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.pulseDot} />
            <Text style={[styles.pulseText, rtlText]}>
              {totalActive} {tr(t.home.peopleSharing, language)}
            </Text>
          </View>
        )}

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
                <Text style={{ fontSize: 26 }}>💛</Text>
              </View>
              <View style={styles.ctaContent}>
                <Text style={[styles.ctaTitle, rtlText]}>{tr(t.home.howAreYouFeeling, language)}</Text>
                <Text style={[styles.ctaSubtitle, rtlText]}>{tr(t.home.takeAMoment, language)}</Text>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={20} color="rgba(255,255,255,0.55)" />
          </Pressable>
        ) : (
          <View style={styles.todayCard}>
            <View style={[styles.todayHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={{ fontSize: 18 }}>✅</Text>
              <Text style={[styles.todayTitle, rtlText]}>{tr(t.home.todayCheckinComplete, language)}</Text>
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

        {last7.length > 1 && (
          <View style={styles.moodTrendCard}>
            <View style={[styles.moodTrendHeader, isRTL && { flexDirection: 'row-reverse' }]}>
              <Text style={[styles.moodTrendLabel, rtlText]}>{tr(t.home.weeklyMood, language)}</Text>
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
          </View>
        )}

        <View style={styles.affirmationCard}>
          <View style={[styles.affirmationHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={{ fontSize: 14 }}>✨</Text>
            <Text style={[styles.affirmationLabel, rtlText]}>
              {tr(t.home.dailyAffirmation, language)}
            </Text>
          </View>
          <Text style={[styles.affirmationText, rtlText]}>
            {isRTL ? affirmation.ar : affirmation.en}
          </Text>
        </View>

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

        <View style={styles.quickActions}>
          <Text style={[styles.sectionTitle, rtlText]}>{tr(t.home.quickActions, language)}</Text>
          <View style={[styles.actionRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/(tabs)/rooms' as any);
              }}
              style={({ pressed }) => [
                styles.actionCard,
                pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
              ]}
            >
              <LinearGradient
                colors={[Colors.secondary + '25', Colors.secondary + '0A']}
                style={styles.actionGradient}
              >
                <Ionicons name="chatbubbles" size={22} color={Colors.secondary} />
              </LinearGradient>
              <Text style={[styles.actionLabel, rtlText]}>{tr(t.home.joinRoom, language)}</Text>
              <Text style={[styles.actionSub, rtlText]}>{groupRooms.length} {tr(t.home.categories, language)}</Text>
            </Pressable>

            <Pressable
              onPress={handleRequestTherapist}
              style={({ pressed }) => [
                styles.actionCard,
                pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
              ]}
            >
              <LinearGradient
                colors={[Colors.accent + '25', Colors.accent + '0A']}
                style={styles.actionGradient}
              >
                <Ionicons name="mail" size={22} color={Colors.accent} />
              </LinearGradient>
              <Text style={[styles.actionLabel, rtlText]}>{tr(t.home.messageTherapist, language)}</Text>
              <Text style={[styles.actionSub, rtlText]}>
                {user.subscription === 'free'
                  ? tr(t.home.upgradeRequired, language)
                  : user.subscription === 'basic'
                    ? `${Math.max(0, 3 - therapistMessagesUsed)} ${tr(t.home.messagesLeft, language)}`
                    : tr(t.home.unlimited, language)}
              </Text>
            </Pressable>
          </View>
        </View>

        {privateChats.length > 0 && (
          <View style={styles.threadsSection}>
            <Text style={[styles.sectionTitle, rtlText]}>{tr(t.home.therapistConversations, language)}</Text>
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
          </View>
        )}

        {supportThreads.length > 0 && (
          <View style={styles.threadsSection}>
            <Text style={[styles.sectionTitle, rtlText]}>{tr(t.home.activeSupportThreads, language)}</Text>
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

        {recentCheckins.length > 0 && (
          <View style={styles.historySection}>
            <Text style={[styles.sectionTitle, rtlText]}>{tr(t.home.recentCheckins, language)}</Text>
            <View style={styles.historyList}>
              {recentCheckins.map((c) => (
                <CheckInCard key={c.id} checkin={c} />
              ))}
            </View>
          </View>
        )}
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
            <View style={styles.messageFormIconWrap}>
              <Ionicons name="mail" size={28} color={Colors.primary} />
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
    gap: 20,
  },
  headerGradient: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    overflow: 'hidden',
  },
  brandName: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    letterSpacing: -0.3,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greeting: {
    fontSize: 22,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.88)',
  },
  username: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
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
    gap: 8,
    paddingHorizontal: 20,
    marginTop: -8,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.secondary,
  },
  pulseText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.secondaryDark,
  },
  checkinCta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 18,
    padding: 20,
    gap: 14,
    marginHorizontal: 20,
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
    marginHorizontal: 20,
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
    marginHorizontal: 20,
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
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 10,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  actionGradient: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  actionSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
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
});
