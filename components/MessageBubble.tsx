import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import type { Message, BadgeKey } from '@/lib/types';
import { BADGES, REACTION_EMOJIS } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  onLongPress?: () => void;
  onMarkHelpful?: () => void;
  onReaction?: (emoji: string) => void;
  onReport?: () => void;
  senderBadge?: BadgeKey | null;
  alreadyMarkedHelpful?: boolean;
  currentUserId?: string;
}

function getBadgeDisplay(badgeKey: BadgeKey | null | undefined) {
  if (!badgeKey) return null;
  const badge = BADGES.find((b) => b.key === badgeKey);
  return badge || null;
}

function ReactionBar({ message, currentUserId, onReaction }: { message: Message; currentUserId?: string; onReaction?: (emoji: string) => void }) {
  const reactions = message.reactions || {};
  const entries = Object.entries(reactions).filter(([, users]) => users.length > 0);
  if (entries.length === 0) return null;

  return (
    <View style={styles.reactionDisplay}>
      {entries.map(([emoji, users]) => {
        const hasReacted = currentUserId ? users.includes(currentUserId) : false;
        return (
          <Pressable
            key={emoji}
            onPress={() => onReaction?.(emoji)}
            style={[styles.reactionChip, hasReacted && styles.reactionChipActive]}
          >
            <Text style={styles.reactionEmoji}>{emoji}</Text>
            <Text style={[styles.reactionCount, hasReacted && styles.reactionCountActive]}>{users.length}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ReactionPicker({ onSelect, onClose }: { onSelect: (emoji: string) => void; onClose: () => void }) {
  return (
    <View style={styles.reactionPicker}>
      {REACTION_EMOJIS.map((r) => (
        <Pressable
          key={r.key}
          onPress={() => {
            onSelect(r.emoji);
            onClose();
          }}
          style={({ pressed }) => [styles.reactionPickerItem, pressed && { transform: [{ scale: 1.3 }] }]}
        >
          <Text style={styles.reactionPickerEmoji}>{r.emoji}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function MessageBubble({ message, isOwn, onLongPress, onMarkHelpful, onReaction, onReport, senderBadge, alreadyMarkedHelpful, currentUserId }: MessageBubbleProps) {
  const Colors = useColors();
  const [showPicker, setShowPicker] = useState(false);
  const [showTimestamp, setShowTimestamp] = useState(false);
  const { language, t } = useLanguage();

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
  const canReact = !message.isSystem && onReaction;

  const badgeLabel = badge ? tr(t.badges[badge.key as keyof typeof t.badges], language) : null;

  const handleTap = () => {
    if (canReact) {
      setShowPicker((prev) => !prev);
    }
  };

  const handleLongPress = () => {
    setShowTimestamp(prev => !prev);
    onLongPress?.();
  };

  return (
    <View>
      {showTimestamp && (
        <View style={[styles.timestampRow, isOwn ? styles.timestampRowOwn : styles.timestampRowOther]}>
          <Text style={styles.timestampText}>{timeStr}</Text>
        </View>
      )}
      <Pressable
        onPress={handleTap}
        onLongPress={handleLongPress}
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
                  <Text style={styles.badgeLabel}>{badgeLabel}</Text>
                </View>
              )}
            </View>
          )}
          <Text style={[styles.body, isOwn && styles.ownBody]}>{message.body}</Text>
          {helpfulCount > 0 && (
            <View style={styles.metaRow}>
              <View style={styles.helpfulCountBadge}>
                <Ionicons name="heart" size={10} color={Colors.accent} />
                <Text style={styles.helpfulCountText}>{helpfulCount}</Text>
              </View>
            </View>
          )}
          {message.flagged && (
            <View style={styles.flagBadge}>
              <Ionicons name="warning" size={10} color={Colors.warning} />
              <Text style={styles.flagText}>{tr(t.message.underReview, language)}</Text>
            </View>
          )}
        </View>
      </Pressable>

      {showPicker && canReact && (
        <View style={[styles.pickerRow, isOwn ? styles.pickerRowOwn : styles.pickerRowOther]}>
          <ReactionPicker
            onSelect={(emoji) => onReaction(emoji)}
            onClose={() => setShowPicker(false)}
          />
        </View>
      )}

      <ReactionBar message={message} currentUserId={currentUserId} onReaction={onReaction} />

      {(!isOwn && !message.isSystem && !message.hidden) && (
        <View style={styles.actionRow}>
          {showHelpfulBtn && (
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
                size={13}
                color={alreadyMarkedHelpful ? Colors.accent : Colors.textTertiary}
              />
              <Text style={[styles.helpfulBtnText, alreadyMarkedHelpful && { color: Colors.accent }]}>
                {tr(t.message.helpful, language)}
              </Text>
            </Pressable>
          )}
          {onReport && (
            <Pressable
              onPress={onReport}
              style={({ pressed }) => [styles.flagBtn, pressed && { opacity: 0.65 }]}
              hitSlop={8}
            >
              <Ionicons name="flag-outline" size={13} color={Colors.textTertiary} />
              <Text style={styles.flagBtnText}>{tr(t.reportReasons.reportFlag, language)}</Text>
            </Pressable>
          )}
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 54,
    paddingBottom: 6,
    gap: 4,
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
  flagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginLeft: 2,
  },
  flagBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.textTertiary,
  },
  timestampRow: {
    paddingHorizontal: 16,
    paddingBottom: 2,
  },
  timestampRowOwn: {
    alignItems: 'flex-end',
  },
  timestampRowOther: {
    paddingLeft: 54,
    alignItems: 'flex-start',
  },
  timestampText: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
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
  pickerRow: {
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  pickerRowOwn: {
    alignItems: 'flex-end',
  },
  pickerRowOther: {
    paddingLeft: 54,
    alignItems: 'flex-start',
  },
  reactionPicker: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  reactionPickerItem: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  reactionPickerEmoji: {
    fontSize: 20,
  },
  reactionDisplay: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 54,
    gap: 4,
    marginBottom: 4,
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  reactionChipActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  reactionEmoji: {
    fontSize: 14,
  },
  reactionCount: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
  },
  reactionCountActive: {
    color: Colors.primary,
  },
});
