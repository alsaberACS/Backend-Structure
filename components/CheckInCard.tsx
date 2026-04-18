import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import type { CheckIn } from '@/lib/types';
import { MOODS } from '@/lib/types';
import { useLanguage } from '@/lib/i18n';

interface CheckInCardProps {
  checkin: CheckIn;
}

export function CheckInCard({ checkin }: CheckInCardProps) {
  const Colors = useColors();
  const { language } = useLanguage();
  const moodInfo = MOODS.find((m) => m.key === checkin.mood);
  const moodColor = moodInfo?.color || Colors.primary;
  const moodLabel = language === 'ar' ? moodInfo?.labelAr : moodInfo?.label;
  const date = new Date(checkin.createdAt);
  const locale = language === 'ar' ? 'ar' : undefined;
  const dateStr = date.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' });
  const timeStr = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.moodBadge, { backgroundColor: moodColor + '18' }]}>
          <Text style={styles.moodEmoji}>{moodInfo?.emoji || '\u{1F636}'}</Text>
          <Text style={[styles.moodText, { color: moodColor }]}>{moodLabel || checkin.mood}</Text>
        </View>
        <Text style={styles.dateText}>{dateStr}</Text>
      </View>
      {checkin.topic ? (
        <View style={styles.topicRow}>
          <Ionicons name="pricetag-outline" size={12} color={Colors.textTertiary} />
          <Text style={styles.topicText}>{checkin.topic}</Text>
        </View>
      ) : null}
      {checkin.reflection ? (
        <Text style={styles.reflection} numberOfLines={3}>{checkin.reflection}</Text>
      ) : null}
      <View style={styles.footer}>
        <View style={styles.intensityBar}>
          {[1, 2, 3, 4, 5].map((i) => (
            <View
              key={i}
              style={[
                styles.intensityDot,
                { backgroundColor: i <= checkin.intensity ? moodColor : Colors.borderLight },
              ]}
            />
          ))}
        </View>
        <Text style={styles.timeText}>{timeStr}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  moodEmoji: {
    fontSize: 16,
  },
  moodText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  dateText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  topicText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  reflection: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intensityBar: {
    flexDirection: 'row',
    gap: 4,
  },
  intensityDot: {
    width: 18,
    height: 4,
    borderRadius: 2,
  },
  timeText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
});
