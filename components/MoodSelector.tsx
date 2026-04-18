import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import type { MoodType } from '@/lib/types';
import { MOODS } from '@/lib/types';
import { useLanguage } from '@/lib/i18n';

interface MoodSelectorProps {
  selected: MoodType | null;
  onSelect: (mood: MoodType) => void;
}

export function MoodSelector({ selected, onSelect }: MoodSelectorProps) {
  const Colors = useColors();
  const { language } = useLanguage();

  const handleSelect = (mood: MoodType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(mood);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {MOODS.slice(0, 4).map((mood) => {
          const isSelected = selected === mood.key;
          const moodLabel = language === 'ar' ? mood.labelAr : mood.label;
          return (
            <Pressable
              key={mood.key}
              onPress={() => handleSelect(mood.key)}
              style={({ pressed }) => [
                styles.moodItem,
                isSelected && { backgroundColor: mood.color + '18', borderColor: mood.color },
                pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
              ]}
              testID={`mood-${mood.key}`}
            >
              <View style={[styles.emojiCircle, { backgroundColor: isSelected ? mood.color + '22' : Colors.surfaceElevated }]}>
                <Text style={styles.emoji}>{mood.emoji}</Text>
              </View>
              <Text style={[styles.moodLabel, isSelected && { color: mood.color, fontFamily: 'Inter_600SemiBold' }]}>
                {moodLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.row}>
        {MOODS.slice(4).map((mood) => {
          const isSelected = selected === mood.key;
          const moodLabel = language === 'ar' ? mood.labelAr : mood.label;
          return (
            <Pressable
              key={mood.key}
              onPress={() => handleSelect(mood.key)}
              style={({ pressed }) => [
                styles.moodItem,
                isSelected && { backgroundColor: mood.color + '18', borderColor: mood.color },
                pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
              ]}
              testID={`mood-${mood.key}`}
            >
              <View style={[styles.emojiCircle, { backgroundColor: isSelected ? mood.color + '22' : Colors.surfaceElevated }]}>
                <Text style={styles.emoji}>{mood.emoji}</Text>
              </View>
              <Text style={[styles.moodLabel, isSelected && { color: mood.color, fontFamily: 'Inter_600SemiBold' }]}>
                {moodLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  moodItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 6,
  },
  emojiCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 28,
  },
  moodLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
