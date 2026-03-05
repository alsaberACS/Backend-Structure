import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/colors';
import type { Message, BadgeKey } from '@/lib/types';
import { BADGES } from '@/lib/types';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  onLongPress?: () => void;
  onMarkHelpful?: () => void;
  senderBadge?: BadgeKey | null;
  alreadyMarkedHelpful?: boolean;
}

function getBadgeDisplay(badgeKey: BadgeKey | null | undefined) {
  if (!badgeKey) return null;
  const badge = BADGES.find((b) => b.key === badgeKey);
  return badge || null;
}

export function MessageBubble({ message, isOwn, onLongPress, onMarkHelpful, senderBadge, alreadyMarkedHelpful }: MessageBubbleProps) {
  if (message.hidden) return null;

  if (message.isSystem) {
    return (
      <View style={styles.systemContainer}>
        <Text style={styles.systemText}>{message.body}</Text>
      </View>
    );
  }

  const time = new Date(message.createdAt);
  const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const badge = getBadgeDisplay(senderBadge);
  const isTherapist = message.senderId === 'therapist_default';
  const showHelpfulBtn = !isOwn && !message.isSystem && !isTherapist && onMarkHelpful;
  const helpfulCount = message.helpfulCount || 0;

  return (
    <View>
      <Pressable
        onLongPress={onLongPress}
        style={[
          styles.container,
          isOwn ? styles.ownContainer : styles.otherContainer,
        ]}
      >
        {!isOwn && (
          <View style={styles.avatarCol}>
            <View style={[styles.avatar, isTherapist && styles.therapistAvatar]}>
              <Text style={[styles.avatarText, isTherapist && styles.therapistAvatarText]}>
                {isTherapist ? 'Dr' : message.senderName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
        )}
        <View style={[styles.bubble, isOwn ? styles.ownBubble : styles.otherBubble]}>
          {!isOwn && (
            <View style={styles.senderRow}>
              <Text style={styles.senderName}>{message.senderName}</Text>
              {badge && (
                <View style={styles.badgeInline}>
                  <Text style={styles.badgeEmoji}>{badge.emoji}</Text>
                  <Text style={styles.badgeLabel}>{badge.label}</Text>
                </View>
              )}
            </View>
          )}
          <Text style={[styles.body, isOwn && styles.ownBody]}>{message.body}</Text>
          <View style={styles.metaRow}>
            <Text style={[styles.time, isOwn && styles.ownTime]}>{timeStr}</Text>
            {helpfulCount > 0 && (
              <View style={styles.helpfulCountBadge}>
                <Ionicons name="heart" size={10} color={Colors.accent} />
                <Text style={styles.helpfulCountText}>{helpfulCount}</Text>
              </View>
            )}
          </View>
          {message.flagged && (
            <View style={styles.flagBadge}>
              <Ionicons name="warning" size={10} color={Colors.warning} />
              <Text style={styles.flagText}>Under review</Text>
            </View>
          )}
        </View>
      </Pressable>
      {showHelpfulBtn && (
        <View style={styles.helpfulRow}>
          <Pressable
            onPress={onMarkHelpful}
            disabled={!!alreadyMarkedHelpful}
            style={({ pressed }) => [
              styles.helpfulBtn,
              alreadyMarkedHelpful && styles.helpfulBtnDone,
              pressed && !alreadyMarkedHelpful && { opacity: 0.7 },
            ]}
          >
            <Ionicons
              name={alreadyMarkedHelpful ? 'heart' : 'heart-outline'}
              size={14}
              color={alreadyMarkedHelpful ? Colors.accent : Colors.textTertiary}
            />
            <Text style={[
              styles.helpfulBtnText,
              alreadyMarkedHelpful && { color: Colors.accent },
            ]}>
              {alreadyMarkedHelpful ? 'Helpful' : 'Helpful'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: 2,
    paddingHorizontal: 16,
  },
  ownContainer: {
    justifyContent: 'flex-end',
  },
  otherContainer: {
    justifyContent: 'flex-start',
  },
  avatarCol: {
    marginRight: 8,
    justifyContent: 'flex-end',
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  therapistAvatar: {
    backgroundColor: Colors.accentMuted,
  },
  avatarText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  therapistAvatarText: {
    fontSize: 10,
    color: Colors.accent,
  },
  bubble: {
    maxWidth: '75%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  ownBubble: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 6,
  },
  otherBubble: {
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  senderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  senderName: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  badgeInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgeEmoji: {
    fontSize: 10,
  },
  badgeLabel: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  body: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    lineHeight: 21,
  },
  ownBody: {
    color: Colors.textInverse,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    marginTop: 2,
  },
  time: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  ownTime: {
    color: 'rgba(255,255,255,0.65)',
  },
  helpfulCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  helpfulCountText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.accent,
  },
  flagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  flagText: {
    fontSize: 10,
    color: Colors.warning,
    fontFamily: 'Inter_400Regular',
  },
  helpfulRow: {
    paddingLeft: 54,
    paddingBottom: 6,
  },
  helpfulBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  helpfulBtnDone: {
    backgroundColor: Colors.accentMuted,
  },
  helpfulBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.textTertiary,
  },
  systemContainer: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  systemText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
