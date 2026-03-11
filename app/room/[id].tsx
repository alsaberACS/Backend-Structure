import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, Pressable, FlatList, StyleSheet, Platform,
  KeyboardAvoidingView, Modal, Alert,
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
import { ROOM_CATEGORIES, BADGES } from '@/lib/types';
import type { Message, BadgeKey } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';

export default function RoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { language, t, isRTL } = useLanguage();
  const { user, messages, addMessage, rooms, blockUser, blockedUsers, reportContent, markMessageHelpful, addReaction, reputation } = useApp();
  const [inputText, setInputText] = useState('');
  const [showCrisis, setShowCrisis] = useState(false);
  const [sending, setSending] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const REPORT_REASONS = [
    { key: 'harassment', label: tr(t.reportReasons.harassment, language) },
    { key: 'personalInfo', label: tr(t.reportReasons.personalInfo, language) },
    { key: 'dangerousAdvice', label: tr(t.reportReasons.dangerousAdvice, language) },
    { key: 'spam', label: tr(t.reportReasons.spam, language) },
    { key: 'other', label: tr(t.reportReasons.other, language) },
  ];

  const room = rooms.find((r) => r.id === id);
  const allRoomMessages = messages[id || ''] || [];
  const roomMessages = allRoomMessages.filter(
    (m) => !blockedUsers.includes(m.senderId) && !m.hidden
  );
  const catInfo = ROOM_CATEGORIES.find((c) => c.key === id);

  const isSupport = room?.roomType === 'support_thread';
  const isPrivate = room?.roomType === 'private';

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
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={Colors.text} />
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
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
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
    color: Colors.text,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.success,
  },
  threadBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privateBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryMuted,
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
});
