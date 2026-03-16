import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import type { Room } from '@/lib/types';
import { ROOM_CATEGORIES } from '@/lib/types';
import { useLanguage, tr, type Language } from '@/lib/i18n';

const CATEGORY_COLORS: Record<string, string> = {
  anxiety: Colors.category.anxiety,
  work_stress: Colors.category.workStress,
  marriage: Colors.category.marriage,
  loneliness: Colors.category.loneliness,
  family: Colors.category.family,
  university: Colors.category.university,
  bullying: Colors.category.bullying,
  grief: Colors.category.grief,
};

const CATEGORY_DESCRIPTIONS: Record<string, { en: string; ar: string }> = {
  anxiety: { en: 'Managing worry & fear', ar: 'إدارة القلق والخوف' },
  work_stress: { en: 'Burnout & workplace challenges', ar: 'الإرهاق وتحديات العمل' },
  marriage: { en: 'Relationships & communication', ar: 'العلاقات والتواصل' },
  loneliness: { en: 'Finding connection', ar: 'إيجاد الروابط' },
  family: { en: 'Family dynamics & conflict', ar: 'ديناميكيات الأسرة' },
  university: { en: 'Academic pressure & identity', ar: 'الضغط الأكاديمي والهوية' },
  bullying: { en: 'Healing from bullying', ar: 'التعافي من التنمر' },
  grief: { en: 'Loss & bereavement', ar: 'الخسارة والحزن' },
};

interface RoomCardProps {
  room: Room;
  onPress: () => void;
  hasConsent: boolean;
  language?: Language;
}

export function RoomCard({ room, onPress, hasConsent, language: langProp }: RoomCardProps) {
  const { language: langCtx, t } = useLanguage();
  const language = langProp ?? langCtx;
  const isRTL = language === 'ar';
  const catInfo = ROOM_CATEGORIES.find((c) => c.key === room.id);
  const color = CATEGORY_COLORS[room.id] || Colors.primary;
  const desc = CATEGORY_DESCRIPTIONS[room.id];
  const displayDesc = desc ? (language === 'ar' ? desc.ar : desc.en) : '';
  const categoryKey = room.id as keyof typeof t.categories;
  const categoryEntry = t.categories[categoryKey];
  const displayTitle = categoryEntry ? tr(categoryEntry, language) : room.category;
  const isActive = room.activeNow > 0;

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        styles.card,
        isRTL && { flexDirection: 'row-reverse' },
        pressed && { transform: [{ scale: 0.985 }], opacity: 0.93 },
      ]}
      testID={`room-${room.id}`}
    >
      <View style={[styles.accentBar, { backgroundColor: color }]} />
      <View style={[styles.iconContainer, { backgroundColor: color + '14' }]}>
        <Ionicons name={catInfo?.icon as any || 'chatbubbles'} size={22} color={color} />
      </View>
      <View style={[styles.content, isRTL && { alignItems: 'flex-end' }]}>
        <Text style={styles.title}>{displayTitle}</Text>
        {displayDesc ? (
          <Text style={[styles.description, isRTL && { textAlign: 'right' }]} numberOfLines={1}>
            {displayDesc}
          </Text>
        ) : null}
        <View style={[styles.meta, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metaItem, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="people-outline" size={12} color={Colors.textTertiary} />
            <Text style={styles.metaText}>{room.memberCount.toLocaleString()}</Text>
          </View>
          {isActive && (
            <View style={[styles.activePill, isRTL && { flexDirection: 'row-reverse' }]}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>{room.activeNow} {tr(t.rooms.active, language)}</Text>
            </View>
          )}
        </View>
      </View>
      <Ionicons
        name={isRTL ? 'chevron-back' : 'chevron-forward'}
        size={16}
        color={Colors.textTertiary}
        style={styles.chevron}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingRight: 16,
    gap: 13,
    shadowColor: '#1A0808',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden',
  },
  accentBar: {
    width: 3,
    alignSelf: 'stretch',
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  description: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    lineHeight: 16,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.success + '15',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.success,
  },
  activeText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.success,
  },
  chevron: {
    flexShrink: 0,
  },
});
