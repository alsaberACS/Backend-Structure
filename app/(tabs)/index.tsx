import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Modal, Alert, TextInput,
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

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, todayCheckin, checkins, rooms, requestTherapist, canMessageTherapist, therapistMessagesUsed } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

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

  function getGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  const [showTherapistConsent, setShowTherapistConsent] = useState(false);
  const [showMessageForm, setShowMessageForm] = useState(false);
  const [therapistMessage, setTherapistMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  const handleRequestTherapist = () => {
    if (user.subscription === 'free') {
      const msg = 'Therapist messaging is available on Basic ($9/mo) and Premium ($20/mo) plans. Would you like to view the plans?';
      if (Platform.OS === 'web') {
        if (confirm(msg)) {
          router.push('/plans');
        }
      } else {
        Alert.alert('Upgrade Required', msg, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'View Plans', onPress: () => router.push('/plans') },
        ]);
      }
      return;
    }

    if (!canMessageTherapist()) {
      const limit = THERAPIST_MESSAGE_LIMITS[user.subscription];
      const msg = `You have used all ${limit} therapist messages this month. Upgrade to Premium for unlimited messages.`;
      if (Platform.OS === 'web') {
        if (confirm(msg + ' View plans?')) {
          router.push('/plans');
        }
      } else {
        Alert.alert('Message Limit Reached', msg, [
          { text: 'OK', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/plans') },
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

  const subscriptionLabel = user.subscription === 'free' ? 'Free' : user.subscription === 'basic' ? 'Basic' : 'Premium';
  const subscriptionColor = user.subscription === 'free' ? Colors.success : user.subscription === 'basic' ? Colors.primary : Colors.accent;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.username}>{user.username}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/profile' as any)}
            style={styles.avatarBtn}
          >
            <Text style={styles.avatarText}>{user.username.charAt(0).toUpperCase()}</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push('/plans')}
          style={({ pressed }) => [styles.planBanner, pressed && { opacity: 0.9 }]}
        >
          <View style={[styles.planBadge, { backgroundColor: subscriptionColor + '18' }]}>
            <Ionicons
              name={user.subscription === 'free' ? 'leaf-outline' : user.subscription === 'basic' ? 'star-outline' : 'diamond-outline'}
              size={16}
              color={subscriptionColor}
            />
            <Text style={[styles.planBadgeText, { color: subscriptionColor }]}>{subscriptionLabel} Plan</Text>
          </View>
          <Text style={styles.planCta}>
            {user.subscription === 'free' ? 'Upgrade for therapist access' : 'Manage plan'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
        </Pressable>

        {!todayCheckin ? (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push('/checkin');
            }}
            style={({ pressed }) => [pressed && { opacity: 0.95, transform: [{ scale: 0.98 }] }]}
            testID="checkin-cta"
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryLight]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.checkinCta}
            >
              <View style={styles.ctaIconWrap}>
                <Ionicons name="heart" size={28} color="rgba(255,255,255,0.9)" />
              </View>
              <View style={styles.ctaContent}>
                <Text style={styles.ctaTitle}>How are you feeling?</Text>
                <Text style={styles.ctaSubtitle}>Take a moment to check in with yourself</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
            </LinearGradient>
          </Pressable>
        ) : (
          <View style={styles.todayCard}>
            <View style={styles.todayHeader}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
              <Text style={styles.todayTitle}>Today's check-in complete</Text>
            </View>
            <View style={styles.todayMoodRow}>
              {(() => {
                const moodInfo = MOODS.find(m => m.key === todayCheckin.mood);
                const moodColor = moodInfo?.color || Colors.primary;
                return (
                  <View style={[styles.todayMoodBadge, { backgroundColor: moodColor + '18' }]}>
                    <Ionicons name={moodInfo?.icon as any || 'cloudy'} size={18} color={moodColor} />
                    <Text style={[styles.todayMoodText, { color: moodColor }]}>{moodInfo?.label}</Text>
                  </View>
                );
              })()}
              {todayCheckin.topic ? (
                <Text style={styles.todayTopic}>{todayCheckin.topic}</Text>
              ) : null}
            </View>
          </View>
        )}

        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionRow}>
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
              <View style={[styles.actionIcon, { backgroundColor: Colors.category.anxiety + '18' }]}>
                <Ionicons name="chatbubbles" size={22} color={Colors.category.anxiety} />
              </View>
              <Text style={styles.actionLabel}>Join a Room</Text>
              <Text style={styles.actionSub}>{groupRooms.length} categories</Text>
            </Pressable>

            <Pressable
              onPress={handleRequestTherapist}
              style={({ pressed }) => [
                styles.actionCard,
                pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
              ]}
            >
              <View style={[styles.actionIcon, { backgroundColor: Colors.accent + '18' }]}>
                <Ionicons name="mail" size={22} color={Colors.accent} />
              </View>
              <Text style={styles.actionLabel}>Message Therapist</Text>
              <Text style={styles.actionSub}>
                {user.subscription === 'free'
                  ? 'Upgrade required'
                  : user.subscription === 'basic'
                    ? `${Math.max(0, 3 - therapistMessagesUsed)} messages left`
                    : 'Unlimited'}
              </Text>
            </Pressable>
          </View>
        </View>

        {privateChats.length > 0 && (
          <View style={styles.threadsSection}>
            <Text style={styles.sectionTitle}>Therapist Conversations</Text>
            {privateChats.map((chat) => (
              <Pressable
                key={chat.id}
                onPress={() => handleOpenSupportThread(chat.id)}
                style={({ pressed }) => [
                  styles.threadCard,
                  { borderColor: Colors.primaryMuted },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <View style={[styles.threadIcon, { backgroundColor: Colors.primaryMuted }]}>
                  <Ionicons name="mail-open" size={20} color={Colors.primary} />
                </View>
                <View style={styles.threadContent}>
                  <Text style={styles.threadTitle}>{chat.category}</Text>
                  <Text style={styles.threadMeta}>Async conversation</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
              </Pressable>
            ))}
          </View>
        )}

        {supportThreads.length > 0 && (
          <View style={styles.threadsSection}>
            <Text style={styles.sectionTitle}>Active Support Threads</Text>
            {supportThreads.map((thread) => {
              const expiresIn = thread.expiresAt ? Math.max(0, Math.ceil((thread.expiresAt - Date.now()) / 3600000)) : 0;
              return (
                <Pressable
                  key={thread.id}
                  onPress={() => handleOpenSupportThread(thread.id)}
                  style={({ pressed }) => [
                    styles.threadCard,
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <View style={styles.threadIcon}>
                    <Ionicons name="heart-circle" size={22} color={Colors.accent} />
                  </View>
                  <View style={styles.threadContent}>
                    <Text style={styles.threadTitle}>{thread.category}</Text>
                    <Text style={styles.threadMeta}>
                      {expiresIn > 0 ? `Expires in ${expiresIn}h` : 'Expired'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
                </Pressable>
              );
            })}
          </View>
        )}

        {recentCheckins.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.sectionTitle}>Recent Check-ins</Text>
            <View style={styles.historyList}>
              {recentCheckins.map((c) => (
                <CheckInCard key={c.id} checkin={c} />
              ))}
            </View>
          </View>
        )}
      </ScrollView>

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
            <Text style={styles.messageFormTitle}>Write to a Therapist</Text>
            <Text style={styles.messageFormSubtitle}>
              Describe what you are going through. The therapist will respond at their earliest convenience.
            </Text>
            <TextInput
              style={styles.messageFormInput}
              value={therapistMessage}
              onChangeText={setTherapistMessage}
              placeholder="Share what's on your mind..."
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
              <Ionicons name="send" size={18} color={Colors.textInverse} />
              <Text style={styles.messageFormSendText}>
                {sendingMessage ? 'Sending...' : 'Send Message'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setShowMessageForm(false);
                setTherapistMessage('');
              }}
              style={styles.messageFormCancelBtn}
            >
              <Text style={styles.messageFormCancelText}>Cancel</Text>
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
    paddingHorizontal: 20,
    gap: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  greeting: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  username: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    marginTop: 2,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
  },
  planBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  planBadgeText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  planCta: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  checkinCta: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 20,
    gap: 14,
  },
  ctaIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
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
    color: Colors.textInverse,
  },
  ctaSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.75)',
  },
  todayCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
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
  quickActions: {
    gap: 12,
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
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 15,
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
  },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.accentMuted,
  },
  threadIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.accentMuted,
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
    color: Colors.textTertiary,
  },
  historySection: {
    gap: 12,
  },
  historyList: {
    gap: 10,
  },
  disclaimerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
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
    alignItems: 'center',
    gap: 12,
  },
  messageFormIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    minHeight: 120,
    maxHeight: 200,
    lineHeight: 22,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  messageFormSendBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  messageFormSendText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
  },
  messageFormCancelBtn: {
    paddingVertical: 8,
  },
  messageFormCancelText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
});
