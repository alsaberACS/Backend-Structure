import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import type { MoodType } from '@/lib/types';
import { MOODS } from '@/lib/types';

interface MoodSelectorProps {
  selected: MoodType | null;
  onSelect: (mood: MoodType) => void;
}

export function MoodSelector({ selected, onSelect }: MoodSelectorProps) {
  const handleSelect = (mood: MoodType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(mood);
  };

  return (
    <View style={styles.container}>
      {MOODS.map((mood) => {
        const isSelected = selected === mood.key;
        const moodColor = Colors.mood[mood.key];
        return (
          <Pressable
            key={mood.key}
            onPress={() => handleSelect(mood.key)}
            style={({ pressed }) => [
              styles.moodItem,
              isSelected && { backgroundColor: moodColor + '18', borderColor: moodColor },
              pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
            ]}
            testID={`mood-${mood.key}`}
          >
            <View style={[styles.iconCircle, { backgroundColor: isSelected ? moodColor + '22' : Colors.surfaceElevated }]}>
              <Ionicons
                name={mood.icon as any}
                size={26}
                color={isSelected ? moodColor : Colors.textTertiary}
              />
            </View>
            <Text style={[styles.moodLabel, isSelected && { color: moodColor, fontFamily: 'Inter_600SemiBold' }]}>
              {mood.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  moodItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 8,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
