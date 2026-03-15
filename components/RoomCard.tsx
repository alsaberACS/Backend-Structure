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
  const categoryKey = room.id as keyof typeof t.categories;
  const categoryEntry = t.categories[categoryKey];
  const displayTitle = categoryEntry ? tr(categoryEntry, language) : room.category;

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        styles.card,
        isRTL && { flexDirection: 'row-reverse' },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
      ]}
      testID={`room-${room.id}`}
    >
      <View style={[styles.iconContainer, { backgroundColor: color + '18' }]}>
        <Ionicons name={catInfo?.icon as any || 'chatbubbles'} size={22} color={color} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{displayTitle}</Text>
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Ionicons name="people-outline" size={13} color={Colors.textTertiary} />
            <Text style={styles.metaText}>{room.memberCount}</Text>
          </View>
          <View style={[styles.activeDot, { backgroundColor: Colors.success }]} />
          <Text style={[styles.metaText, { color: Colors.success }]}>{room.activeNow} {tr(t.rooms.active, language)}</Text>
        </View>
      </View>
      <Ionicons name={isRTL ? "chevron-back" : "chevron-forward"} size={18} color={Colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
