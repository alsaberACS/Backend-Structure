import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, FlatList, StyleSheet, Platform,
  KeyboardAvoidingView, Modal, Alert, Animated, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import { useApp } from '@/contexts/AppContext';
import { MessageBubble } from '@/components/MessageBubble';
import { CrisisBanner } from '@/components/CrisisBanner';
import { scanMessage } from '@/lib/moderation';
import { ROOM_CATEGORIES, BADGES, ROOM_PINNED_RESOURCES } from '@/lib/types';
import type { Message, BadgeKey } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';
import { apiRequest } from '@/lib/query-client';

export default function RoomScreen() {
  const Colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { language, t, isRTL } = useLanguage();
  const { user, messages, addMessage, rooms, blockUser, blockedUsers, reportContent, markMessageHelpful, addReaction, reputation, helpfulMarksGiven } = useApp();

  const room = rooms.find((r) => r.id === id);
  const allRoomMessages = messages[id || ''] || [];
  const roomMessages = allRoomMessages.filter(
    (m) => !blockedUsers.includes(m.senderId) && !m.hidden
  );
  const catKey = room?.categoryKey || (id ? id.replace(/_(?:en|ar)$/, '') : '');
  const catInfo = ROOM_CATEGORIES.find((c) => c.key === catKey);
  const isSupport = room?.roomType === 'support_thread';
  const isPrivate = room?.roomType === 'private';

  const [inputText, setInputText] = useState('');
  const [showCrisis, setShowCrisis] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastPostTime, setLastPostTime] = useState(0);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPinned, setShowPinned] = useState(true);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [aminaReviewing, setAminaReviewing] = useState(false);
  const typingDot1 = useRef(new Animated.Value(0.3)).current;
  const typingDot2 = useRef(new Animated.Value(0.3)).current;
  const typingDot3 = useRef(new Animated.Value(0.3)).current;
  const flatListRef = useRef<FlatList>(null);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const PEER_NAMES = ['Layla', 'Omar', 'Nour', 'Sana', 'Ziad', 'Aya'];

  useEffect(() => {
    if (!id) return;
    const triggerTyping = () => {
      if (Math.random() < 0.3) {
        const name = PEER_NAMES[Math.floor(Math.random() * PEER_NAMES.length)];
        setTypingUsers([name]);
        setTimeout(() => setTypingUsers([]), 2200 + Math.random() * 1500);
      }
    };
    const interval = setInterval(triggerTyping, 8000 + Math.random() * 6000);
    return () => clearInterval(interval);
  }, [id]);

  useEffect(() => {
    if (typingUsers.length === 0) return;
    const pulse = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 400, useNativeDriver: true }),
        ])
      );
    const a1 = pulse(typingDot1, 0);
    const a2 = pulse(typingDot2, 150);
    const a3 = pulse(typingDot3, 300);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [typingUsers.length]);

  const pinnedTips = ROOM_PINNED_RESOURCES[catKey] || [];

  useEffect(() => {
    if (isPrivate) {
      setAminaReviewing(true);
      const t = setTimeout(() => setAminaReviewing(false), 12000);
      return () => clearTimeout(t);
    }
  }, [isPrivate]);

  const REPORT_REASONS = [
    { key: 'spam', label: tr(t.reportReasons.spam, language), icon: 'ban-outline' as const },
    { key: 'inappropriateContent', label: tr(t.reportReasons.inappropriateContent, language), icon: 'alert-circle-outline' as const },
    { key: 'fraudScam', label: tr(t.reportReasons.fraudScam, language), icon: 'card-outline' as const },
    { key: 'harassment', label: tr(t.reportReasons.harassment, language), icon: 'hand-right-outline' as const },
    { key: 'prohibitedItem', label: tr(t.reportReasons.prohibitedItem, language), icon: 'close-circle-outline' as const },
    { key: 'other', label: tr(t.reportReasons.other, language), icon: 'ellipsis-horizontal-outline' as const },
  ];

  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [reportNotes, setReportNotes] = useState('');

  const roomDisplayLang = room?.roomLanguage || language;
  const getRoomLabel = () => {
    if (isSupport) return tr(t.room.supportThread, language);
    if (isPrivate) return tr(t.room.privateSession, language);
    if (catInfo) return roomDisplayLang === 'ar' ? catInfo.labelAr : catInfo.label;
    return room?.category || (language === 'ar' ? 'غرفة' : 'Room');
  };

  const getRoomSubtext = () => {
    if (isSupport && room?.expiresAt) {
      const hoursLeft = Math.max(0, Math.ceil((room.expiresAt - Date.now()) / 3600000));
      return hoursLeft > 0 ? `${hoursLeft}h ${tr(t.room.remaining, language)}` : tr(t.room.remaining, language);
    }
    if (isPrivate) return tr(t.room.therapistSession, language);
    return `${room?.activeNow || 0} ${tr(t.room.activeNow, language)}`;
  };

  const handleSend = useCallback(async () => {
    const trimmed = inputText.trim();
    if (!trimmed || sending) return;

    // 1. Account age gate — new accounts must be at least 24 hours old
    const accountAgeMs = Date.now() - (user?.createdAt || 0);
    const MIN_AGE_MS = 24 * 60 * 60 * 1000;
    if (accountAgeMs < MIN_AGE_MS) {
      const hoursLeft = Math.ceil((MIN_AGE_MS - accountAgeMs) / 3_600_000);
      const title = language === 'ar' ? 'حساب جديد' : 'Account Too New';
      const msg = language === 'ar'
        ? `يمكنك النشر في الغرف بعد ${hoursLeft} ساعة من إنشاء حسابك.`
        : `You can post in rooms after your account is ${hoursLeft} more hour${hoursLeft === 1 ? '' : 's'} old.`;
      Platform.OS === 'web' ? alert(msg) : Alert.alert(title, msg);
      return;
    }

    // 2. Per-message cooldown — 8 seconds between posts
    if (Date.now() - lastPostTime < 8_000) {
      const msg = language === 'ar' ? 'يرجى الانتظار قليلاً بين الرسائل.' : 'Please wait a moment before sending another message.';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('', msg);
      return;
    }

    // 3. Local keyword scan
    const scan = scanMessage(trimmed);
    if (scan.hits.self_harm) setShowCrisis(true);
    if (scan.hits.doxxing || scan.hits.dangerous_advice) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Platform.OS === 'web'
        ? alert(tr(t.room.messageBlockedMsg, language))
        : Alert.alert(tr(t.room.messageBlocked, language), tr(t.room.messageBlockedMsg, language));
      return;
    }

    // 4. AI moderation via backend (fail-open if unavailable)
    setSending(true);
    try {
      const res = await apiRequest('POST', '/api/moderate', { message: trimmed });
      const json = await res.json() as { flagged: boolean; unavailable?: boolean };
      if (json.flagged) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        const title = language === 'ar' ? 'مراجعة المحتوى' : 'Content Review';
        const msg = language === 'ar'
          ? 'قد تحتوي رسالتك على محتوى يخالف إرشادات مجتمعنا. يرجى مراجعتها.'
          : 'Your message may violate our community guidelines. Please review it before sending.';
        Platform.OS === 'web' ? alert(msg) : Alert.alert(title, msg);
        setSending(false);
        return;
      }
    } catch {
      // fail-open: allow the message through if the moderation API is unreachable
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLastPostTime(Date.now());
    setInputText('');
    await addMessage(id || '', trimmed);
    setSending(false);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [inputText, sending, id, addMessage, language, t, user, lastPostTime]);

  const handleLongPress = useCallback((msg: Message) => {
    if (msg.senderId === user?.id || msg.senderId === 'system') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedMessage(msg);
  }, [user?.id]);

  const handleBlock = () => {
    if (selectedMessage) {
      blockUser(selectedMessage.senderId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const blockMsg = `${selectedMessage.senderName} ${tr(t.room.userBlockedMsg, language)}`;
      if (Platform.OS === 'web') {
        alert(blockMsg);
      } else {
        Alert.alert(tr(t.room.userBlocked, language), blockMsg);
      }
    }
    setSelectedMessage(null);
  };

  const handleReport = () => {
    if (!selectedReason) return;
    if (selectedMessage) {
      const fullReason = reportNotes.trim()
        ? `${selectedReason} — ${reportNotes.trim()}`
        : selectedReason;
      reportContent(selectedMessage.senderId, selectedMessage.id, id, fullReason);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (Platform.OS === 'web') {
        alert(tr(t.room.reportSubmittedMsg, language));
      } else {
        Alert.alert(tr(t.room.reportSubmitted, language), tr(t.room.reportSubmittedMsg, language));
      }
    }
    setShowReportModal(false);
    setSelectedMessage(null);
    setSelectedReason(null);
    setReportNotes('');
  };

  const openReportFor = useCallback((msg: Message) => {
    setSelectedMessage(msg);
    setSelectedReason(null);
    setReportNotes('');
    setShowReportModal(true);
  }, []);

  const getSenderBadge = useCallback((senderId: string): BadgeKey | null => {
    const score = reputation[senderId] || 0;
    const earned = BADGES.filter((b) => score >= b.threshold);
    return earned.length > 0 ? earned[earned.length - 1].key : null;
  }, [reputation]);

  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const renderMessage = useCallback(({ item }: { item: Message }) => {
    const markedThisMessage = item.markedHelpfulBy?.includes(user?.id || '') || false;
    const markedSenderToday = (helpfulMarksGiven[todayKey] || []).includes(item.senderId);
    return (
      <MessageBubble
        message={item}
        isOwn={item.senderId === user?.id}
        onLongPress={() => handleLongPress(item)}
        onMarkHelpful={() => markMessageHelpful(item.id, id || '')}
        onReaction={(emoji) => addReaction(item.id, id || '', emoji)}
        onReport={item.senderId !== user?.id && !item.isSystem ? () => openReportFor(item) : undefined}
        senderBadge={getSenderBadge(item.senderId)}
        alreadyMarkedHelpful={markedThisMessage || markedSenderToday}
        currentUserId={user?.id}
      />
    );
  }, [user?.id, markMessageHelpful, addReaction, id, getSenderBadge, openReportFor, handleLongPress, helpfulMarksGiven, todayKey]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: Colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, Colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color="#FFF" />
        </Pressable>
        <View style={styles.headerCenter}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.headerTitle} numberOfLines={1}>{getRoomLabel()}</Text>
            {room?.roomLanguage && !isSupport && !isPrivate && (
              <View style={[
                styles.langPill,
                room.roomLanguage === 'ar' ? styles.langPillAr : styles.langPillEn,
              ]}>
                <Text style={styles.langPillText}>
                  {room.roomLanguage === 'ar' ? 'عربي' : 'EN'}
                </Text>
              </View>
            )}
          </View>
          <Text style={[
            styles.headerSub,
            isSupport && { color: Colors.accent },
            isPrivate && { color: Colors.primary },
          ]}>
            {getRoomSubtext()}
          </Text>
        </View>
        {isSupport && (
          <View style={styles.threadBadge}>
            <Ionicons name="time-outline" size={14} color={Colors.accent} />
          </View>
        )}
        {isPrivate && (
          <View style={styles.privateBadge}>
            <Ionicons name="lock-closed" size={14} color={Colors.primary} />
          </View>
        )}
      </LinearGradient>

      {showCrisis && (
        <CrisisBanner onDismiss={() => setShowCrisis(false)} />
      )}

      {aminaReviewing && isPrivate && (
        <View style={[styles.aminaBar, isRTL && { flexDirection: 'row-reverse' }]}>
          <Ionicons name="medical" size={15} color={Colors.primary} />
          <Text style={[styles.aminaBarText, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'د. أمينة تراجع ملاحظاتك...' : 'Dr. Amina is reviewing your notes...'}
          </Text>
          <View style={styles.aminaBarDots}>
            {[0, 1, 2].map(i => (
              <View key={i} style={styles.aminaBarDot} />
            ))}
          </View>
        </View>
      )}

      {pinnedTips.length > 0 && (
        <Pressable
          onPress={() => { setShowPinned(p => !p); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          style={[styles.pinnedHeader, isRTL && { flexDirection: 'row-reverse' }]}
        >
          <Ionicons name="bookmark" size={14} color={Colors.primaryDark} />
          <Text style={styles.pinnedHeaderText}>
            {language === 'ar' ? 'موارد الغرفة' : 'Room Resources'}
          </Text>
          <Ionicons name={showPinned ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.textTertiary} style={{ marginLeft: 'auto' }} />
        </Pressable>
      )}

      {showPinned && pinnedTips.length > 0 && (
        <View style={styles.pinnedList}>
          {pinnedTips.map((tip, i) => (
            <View key={i} style={[styles.pinnedTip, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.pinnedDot} />
              <Text style={[styles.pinnedTipText, isRTL && { textAlign: 'right' }]}>{tip}</Text>
            </View>
          ))}
        </View>
      )}

      {(() => {
        const accountAgeMs = Date.now() - (user?.createdAt || 0);
        const hoursLeft = Math.ceil((24 * 60 * 60 * 1000 - accountAgeMs) / 3_600_000);
        if (accountAgeMs >= 24 * 60 * 60 * 1000) return null;
        return (
          <View style={styles.newAccountBanner}>
            <Ionicons name="time-outline" size={14} color="#92400e" />
            <Text style={styles.newAccountBannerText}>
              {language === 'ar'
                ? `يمكنك النشر بعد ${hoursLeft} ساعة`
                : `Posting unlocks in ${hoursLeft} hour${hoursLeft === 1 ? '' : 's'}`}
            </Text>
          </View>
        );
      })()}

      <FlatList
        ref={flatListRef}
        data={roomMessages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={[
          styles.messageList,
          roomMessages.length === 0 && styles.emptyList,
        ]}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          flatListRef.current?.scrollToEnd({ animated: false });
        }}
        ListFooterComponent={typingUsers.length > 0 ? (
          <View style={[styles.typingRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.typingAvatar}>
              <Text style={{ fontSize: 12 }}>👤</Text>
            </View>
            <View style={styles.typingBubble}>
              <Text style={styles.typingName}>{typingUsers[0]}</Text>
              <View style={styles.typingDots}>
                {[typingDot1, typingDot2, typingDot3].map((dot, i) => (
                  <Animated.View key={i} style={[styles.typingDot, { opacity: dot }]} />
                ))}
              </View>
            </View>
          </View>
        ) : null}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-ellipses-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>{tr(t.room.startConversation, language)}</Text>
            <Text style={styles.emptyText}>{tr(t.room.beTheFirst, language)}</Text>
          </View>
        }
      />

      <View style={[styles.inputBar, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 8) }]}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder={tr(t.room.shareThoughts, language)}
            placeholderTextColor={Colors.textTertiary}
            multiline
            maxLength={1000}
            blurOnSubmit={false}
            onKeyPress={(e) => {
              if (Platform.OS === 'web' && e.nativeEvent.key === 'Enter' && !(e.nativeEvent as any).shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            onSubmitEditing={handleSend}
            testID="message-input"
          />
          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
            style={({ pressed }) => [
              styles.sendBtn,
              (!inputText.trim() || sending) && styles.sendBtnDisabled,
              pressed && { opacity: 0.8 },
            ]}
            testID="send-btn"
          >
            <Ionicons
              name="arrow-up"
              size={20}
              color={inputText.trim() ? Colors.textInverse : Colors.textTertiary}
            />
          </Pressable>
        </View>
        {inputText.length > 750 && (
          <Text style={[
            styles.charCounter,
            inputText.length > 950 && { color: Colors.error },
          ]}>
            {inputText.length}/1000
          </Text>
        )}
      </View>

      <Modal
        visible={!!selectedMessage && !showReportModal}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedMessage(null)}
      >
        <Pressable style={styles.actionOverlay} onPress={() => setSelectedMessage(null)}>
          <View style={[styles.actionSheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.actionSheetTitle}>
              {selectedMessage?.senderName}
            </Text>
            <Pressable
              onPress={handleBlock}
              style={({ pressed }) => [styles.actionItem, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="ban" size={20} color={Colors.warning} />
              <Text style={styles.actionItemText}>{tr(t.room.blockUser, language)}</Text>
            </Pressable>
            <Pressable
              onPress={() => setShowReportModal(true)}
              style={({ pressed }) => [styles.actionItem, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="flag" size={20} color={Colors.error} />
              <Text style={[styles.actionItemText, { color: Colors.error }]}>{tr(t.room.report, language)}</Text>
            </Pressable>
            <Pressable
              onPress={() => setSelectedMessage(null)}
              style={({ pressed }) => [styles.actionItem, styles.actionCancel, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.actionCancelText}>{tr(t.common.cancel, language)}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={showReportModal}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setShowReportModal(false);
          setSelectedMessage(null);
          setSelectedReason(null);
          setReportNotes('');
        }}
      >
        <View style={styles.actionOverlay}>
          <View style={[styles.reportSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.reportSheetHandle} />

            <View style={styles.reportHeader}>
              <View style={styles.reportFlagIcon}>
                <Ionicons name="flag" size={20} color="#FFF" />
              </View>
              <View style={styles.reportHeaderText}>
                <Text style={styles.reportTitle}>{tr(t.room.reportMessage, language)}</Text>
                <Text style={styles.reportSubtitle}>{tr(t.room.selectReason, language)}</Text>
              </View>
            </View>

            <ScrollView style={styles.reportReasonList} showsVerticalScrollIndicator={false}>
              {REPORT_REASONS.map((reason) => {
                const isSelected = selectedReason === reason.label;
                return (
                  <Pressable
                    key={reason.key}
                    onPress={() => setSelectedReason(reason.label)}
                    style={({ pressed }) => [
                      styles.reportReasonItem,
                      isRTL && { flexDirection: 'row-reverse' as const },
                      isSelected && styles.reportReasonItemSelected,
                      pressed && { opacity: 0.82 },
                    ]}
                  >
                    <View style={[styles.reportReasonIconWrap, isSelected && { backgroundColor: Colors.error + '22' }]}>
                      <Ionicons name={reason.icon} size={18} color={isSelected ? Colors.error : Colors.textSecondary} />
                    </View>
                    <Text style={[styles.reportReasonText, isRTL && { textAlign: 'right' as const }, isSelected && { color: Colors.error, fontFamily: 'Inter_600SemiBold' }]}>
                      {reason.label}
                    </Text>
                    <View style={[styles.reportRadio, isSelected && styles.reportRadioSelected]}>
                      {isSelected && <View style={styles.reportRadioDot} />}
                    </View>
                  </Pressable>
                );
              })}

              <View style={styles.reportNotesWrap}>
                <Text style={[styles.reportNotesLabel, isRTL && { textAlign: 'right' as const }]}>
                  {tr(t.reportReasons.additionalNotes, language)}
                </Text>
                <TextInput
                  style={[styles.reportNotesInput, isRTL && { textAlign: 'right' as const }]}
                  value={reportNotes}
                  onChangeText={setReportNotes}
                  placeholder={tr(t.reportReasons.additionalNotesPlaceholder, language)}
                  placeholderTextColor={Colors.textTertiary}
                  multiline
                  numberOfLines={3}
                  maxLength={300}
                />
              </View>
            </ScrollView>

            <Pressable
              onPress={handleReport}
              disabled={!selectedReason}
              style={({ pressed }) => [
                styles.reportSubmitBtn,
                !selectedReason && styles.reportSubmitBtnDisabled,
                pressed && selectedReason && { opacity: 0.88 },
              ]}
            >
              <Ionicons name="flag" size={16} color="#FFF" />
              <Text style={styles.reportSubmitBtnText}>{tr(t.reportReasons.submitReport, language)}</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setShowReportModal(false);
                setSelectedMessage(null);
                setSelectedReason(null);
                setReportNotes('');
              }}
              style={({ pressed }) => [styles.actionItem, styles.actionCancel, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.actionCancelText}>{tr(t.common.cancel, language)}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    gap: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  langPillEn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  langPillAr: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  langPillText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.3,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
    flexShrink: 1,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.75)',
  },
  threadBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  privateBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageList: {
    paddingVertical: 16,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  inputBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  charCounter: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    textAlign: 'right',
    marginTop: 4,
    marginBottom: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 12,
    paddingTop: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    maxHeight: 100,
    lineHeight: 20,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: Colors.surfaceElevated,
  },
  actionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 26, 46, 0.6)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 4,
  },
  actionSheetTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  actionItemText: {
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  actionCancel: {
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
    marginTop: 8,
  },
  actionCancelText: {
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  reportSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
    maxHeight: '85%',
  },
  reportSheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 4,
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  reportFlagIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportHeaderText: {
    flex: 1,
    gap: 2,
  },
  reportTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  reportSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  reportReasonList: {
    maxHeight: 340,
  },
  reportReasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  reportReasonItemSelected: {
    borderColor: Colors.error + '60',
    backgroundColor: Colors.error + '08',
  },
  reportReasonIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportReasonText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  reportRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportRadioSelected: {
    borderColor: Colors.error,
  },
  reportRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.error,
  },
  reportNotesWrap: {
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  reportNotesLabel: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
  },
  reportNotesInput: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  reportSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.error,
    borderRadius: 16,
    paddingVertical: 15,
  },
  reportSubmitBtnDisabled: {
    backgroundColor: Colors.error + '40',
  },
  reportSubmitBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  aminaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accentMuted,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  aminaBarText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.accent,
  },
  aminaBarDots: {
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
  },
  aminaBarDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.accent,
    opacity: 0.6,
  },
  pinnedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.primaryMuted,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  pinnedHeaderText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primaryDark,
    flex: 1,
  },
  pinnedList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  pinnedTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  pinnedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 6,
  },
  pinnedTipText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  newAccountBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fef3c7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#fde68a',
  },
  newAccountBannerText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#92400e',
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  typingAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingBubble: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 2,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  typingName: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  typingDots: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    height: 16,
  },
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.textTertiary,
  },
});
