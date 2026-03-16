import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, FlatList, StyleSheet, Platform,
  KeyboardAvoidingView, Modal, Alert, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { MessageBubble } from '@/components/MessageBubble';
import { CrisisBanner } from '@/components/CrisisBanner';
import { scanMessage } from '@/lib/moderation';
import { ROOM_CATEGORIES, BADGES, ROOM_PINNED_RESOURCES } from '@/lib/types';
import type { Message, BadgeKey } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';

export default function RoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { language, t, isRTL } = useLanguage();
  const { user, messages, addMessage, rooms, blockUser, blockedUsers, reportContent, markMessageHelpful, addReaction, reputation } = useApp();

  const room = rooms.find((r) => r.id === id);
  const allRoomMessages = messages[id || ''] || [];
  const roomMessages = allRoomMessages.filter(
    (m) => !blockedUsers.includes(m.senderId) && !m.hidden
  );
  const catInfo = ROOM_CATEGORIES.find((c) => c.key === id);
  const isSupport = room?.roomType === 'support_thread';
  const isPrivate = room?.roomType === 'private';

  const [inputText, setInputText] = useState('');
  const [showCrisis, setShowCrisis] = useState(false);
  const [sending, setSending] = useState(false);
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

  const pinnedTips = ROOM_PINNED_RESOURCES[id || ''] || [];

  useEffect(() => {
    if (isPrivate) {
      setAminaReviewing(true);
      const t = setTimeout(() => setAminaReviewing(false), 12000);
      return () => clearTimeout(t);
    }
  }, [isPrivate]);

  const REPORT_REASONS = [
    { key: 'harassment', label: tr(t.reportReasons.harassment, language) },
    { key: 'personalInfo', label: tr(t.reportReasons.personalInfo, language) },
    { key: 'dangerousAdvice', label: tr(t.reportReasons.dangerousAdvice, language) },
    { key: 'spam', label: tr(t.reportReasons.spam, language) },
    { key: 'other', label: tr(t.reportReasons.other, language) },
  ];

  const getRoomLabel = () => {
    if (isSupport) return tr(t.room.supportThread, language);
    if (isPrivate) return tr(t.room.privateSession, language);
    if (catInfo) return language === 'ar' ? catInfo.labelAr : catInfo.label;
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

    const scan = scanMessage(trimmed);

    if (scan.hits.self_harm) {
      setShowCrisis(true);
    }

    if (scan.hits.doxxing || scan.hits.dangerous_advice) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      if (Platform.OS === 'web') {
        alert(tr(t.room.messageBlockedMsg, language));
      } else {
        Alert.alert(
          tr(t.room.messageBlocked, language),
          tr(t.room.messageBlockedMsg, language)
        );
      }
      return;
    }

    setSending(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInputText('');
    await addMessage(id || '', trimmed);
    setSending(false);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [inputText, sending, id, addMessage, language, t]);

  const handleLongPress = (msg: Message) => {
    if (msg.senderId === user?.id || msg.senderId === 'system') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedMessage(msg);
  };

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

  const handleReport = (reason: string) => {
    if (selectedMessage) {
      reportContent(
        selectedMessage.senderId,
        selectedMessage.id,
        id,
        reason
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (Platform.OS === 'web') {
        alert(tr(t.room.reportSubmittedMsg, language));
      } else {
        Alert.alert(tr(t.room.reportSubmitted, language), tr(t.room.reportSubmittedMsg, language));
      }
    }
    setShowReportModal(false);
    setSelectedMessage(null);
  };

  const getSenderBadge = useCallback((senderId: string): BadgeKey | null => {
    const score = reputation[senderId] || 0;
    const earned = BADGES.filter((b) => score >= b.threshold);
    return earned.length > 0 ? earned[earned.length - 1].key : null;
  }, [reputation]);

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <MessageBubble
      message={item}
      isOwn={item.senderId === user?.id}
      onLongPress={() => handleLongPress(item)}
      onMarkHelpful={() => markMessageHelpful(item.id, id || '')}
      onReaction={(emoji) => addReaction(item.id, id || '', emoji)}
      senderBadge={getSenderBadge(item.senderId)}
      alreadyMarkedHelpful={item.markedHelpfulBy?.includes(user?.id || '') || false}
      currentUserId={user?.id}
    />
  ), [user?.id, markMessageHelpful, addReaction, id, getSenderBadge]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color="#FFF" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{getRoomLabel()}</Text>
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
      </View>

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
            maxLength={500}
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
        }}
      >
        <View style={styles.actionOverlay}>
          <View style={[styles.reportSheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.reportTitle}>{tr(t.room.reportMessage, language)}</Text>
            <Text style={styles.reportSubtitle}>{tr(t.room.selectReason, language)}</Text>
            {REPORT_REASONS.map((reason) => (
              <Pressable
                key={reason.key}
                onPress={() => handleReport(reason.label)}
                style={({ pressed }) => [styles.reportItem, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.reportItemText}>{reason.label}</Text>
                <Ionicons name={isRTL ? "chevron-back" : "chevron-forward"} size={16} color={Colors.textTertiary} />
              </Pressable>
            ))}
            <Pressable
              onPress={() => {
                setShowReportModal(false);
                setSelectedMessage(null);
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
    backgroundColor: Colors.primary,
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
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 4,
  },
  reportTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    marginBottom: 4,
  },
  reportSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  reportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.surfaceElevated,
    marginBottom: 6,
  },
  reportItemText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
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
