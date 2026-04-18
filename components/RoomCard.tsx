import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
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

function getCategoryKey(roomId: string): string {
  return roomId.replace(/_(?:en|ar)$/, '');
}

interface RoomCardProps {
  room: Room;
  onPress: () => void;
  hasConsent: boolean;
  language?: Language;
}

export function RoomCard({ room, onPress, hasConsent, language: langProp }: RoomCardProps) {
  const Colors = useColors();
  const { language: langCtx, t } = useLanguage();
  const language = langProp ?? langCtx;
  const isRTL = language === 'ar';

  const catKey = room.categoryKey || getCategoryKey(room.id);
  const catInfo = ROOM_CATEGORIES.find((c) => c.key === catKey);
  const color = CATEGORY_COLORS[catKey] || Colors.primary;
  const desc = CATEGORY_DESCRIPTIONS[catKey];
  const displayDesc = desc ? (language === 'ar' ? desc.ar : desc.en) : '';

  const categoryKey = catKey as keyof typeof t.categories;
  const categoryEntry = t.categories[categoryKey];
  const displayTitle = categoryEntry ? tr(categoryEntry, language) : room.category;
  const isActive = room.activeNow > 0;
  const roomLang = room.roomLanguage;
  const isArRoom = roomLang === 'ar';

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
      <View style={[styles.iconContainer, { backgroundColor: color + '18', borderColor: color + '28' }]}>
        <Ionicons name={catInfo?.icon as any || 'chatbubbles'} size={23} color={color} />
      </View>
      <View style={[styles.content, isRTL && { alignItems: 'flex-end' }]}>
        <View style={[styles.titleRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.title} numberOfLines={1}>{displayTitle}</Text>
          {roomLang && (
            <View style={[
              styles.langBadge,
              isArRoom ? styles.langBadgeAr : styles.langBadgeEn,
            ]}>
              <Text style={[
                styles.langBadgeText,
                isArRoom ? styles.langBadgeTextAr : styles.langBadgeTextEn,
              ]}>
                {isArRoom ? 'عربي' : 'EN'}
              </Text>
            </View>
          )}
        </View>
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
          {!hasConsent && (
            <View style={styles.joinPill}>
              <Text style={styles.joinText}>{language === 'ar' ? 'انضم' : 'Join'}</Text>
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
    borderRadius: 18,
    paddingVertical: 15,
    paddingRight: 16,
    gap: 14,
    shadowColor: '#1A0808',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  accentBar: {
    width: 4,
    alignSelf: 'stretch',
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'nowrap',
  },
  title: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    letterSpacing: -0.1,
    flexShrink: 1,
  },
  langBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  langBadgeEn: {
    backgroundColor: '#E8F4FD',
  },
  langBadgeAr: {
    backgroundColor: '#FDF0F8',
  },
  langBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.3,
  },
  langBadgeTextEn: {
    color: '#2E86AB',
  },
  langBadgeTextAr: {
    color: Colors.primary,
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
  joinPill: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  joinText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  chevron: {
    flexShrink: 0,
  },
});
