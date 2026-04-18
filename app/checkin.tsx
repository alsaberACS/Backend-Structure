import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, StyleSheet, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import { NMark } from '@/components/NMark';
import { useApp } from '@/contexts/AppContext';
import { MoodSelector } from '@/components/MoodSelector';
import type { MoodType } from '@/lib/types';
import { CHECKIN_TOPICS, MOODS } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';

export default function CheckInScreen() {
  const Colors = useColors();
  const insets = useSafeAreaInsets();
  const { addCheckin, requestSupport } = useApp();
  const { language, t } = useLanguage();
  const [mood, setMood] = useState<MoodType | null>(null);
  const [topic, setTopic] = useState('');
  const [intensity, setIntensity] = useState(1);
  const [reflection, setReflection] = useState('');
  const [saving, setSaving] = useState(false);

  const moodColor = mood ? (MOODS.find(m => m.key === mood)?.color || Colors.primary) : Colors.primary;

  const handleSubmit = async () => {
    if (!mood) return;
    setSaving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const checkin = await addCheckin(mood, topic, intensity, reflection);

    if (mood === 'sad' || mood === 'angry' || mood === 'overwhelmed' || mood === 'lonely') {
      await requestSupport(mood, topic);
    }

    setSaving(false);
    router.back();
  };

  const intensityLabels = [
    { val: 1, label: tr(t.checkin.low, language) },
    { val: 2, label: tr(t.checkin.medium, language) },
    { val: 3, label: tr(t.checkin.high, language) },
  ];

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <View style={styles.sheetHeader}>
        <View style={styles.sheetBrand}>
          <NMark size="xs" />
          <Text style={styles.sheetBrandName}>Nestled</Text>
        </View>
        <Pressable onPress={() => router.back()} style={styles.closeBtn} hitSlop={12}>
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{tr(t.checkin.title, language)}</Text>
          <Text style={styles.subtitle}>{tr(t.checkin.subtitle, language)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{tr(t.checkin.mood, language)}</Text>
          <MoodSelector selected={mood} onSelect={setMood} />
        </View>

        {mood && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{tr(t.checkin.whatsOnMind, language)}</Text>
              <View style={styles.topicGrid}>
                {CHECKIN_TOPICS.map((tp) => {
                  const topicLabel = language === 'ar' ? tp.labelAr : tp.label;
                  return (
                    <Pressable
                      key={tp.key}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setTopic(topic === tp.label ? '' : tp.label);
                      }}
                      style={[
                        styles.topicChip,
                        topic === tp.label && styles.topicChipActive,
                      ]}
                    >
                      <Text style={[
                        styles.topicChipText,
                        topic === tp.label && styles.topicChipTextActive,
                      ]}>{topicLabel}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.intensityHeader}>
                <Text style={styles.sectionLabel}>{tr(t.checkin.intensity, language)}</Text>
                <Text style={[styles.intensityValue, { color: moodColor }]}>{intensity}/3</Text>
              </View>
              <View style={styles.intensityRow}>
                {intensityLabels.map((item) => (
                  <Pressable
                    key={item.val}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setIntensity(item.val);
                    }}
                    style={[
                      styles.intensityBtn,
                      item.val === intensity && { backgroundColor: moodColor, borderColor: moodColor },
                    ]}
                  >
                    <Text style={[
                      styles.intensityLabel,
                      item.val === intensity && styles.intensityLabelActive,
                    ]}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{tr(t.checkin.reflection, language)}</Text>
              <TextInput
                style={styles.textArea}
                value={reflection}
                onChangeText={setReflection}
                placeholder={tr(t.checkin.reflectionPlaceholder, language)}
                placeholderTextColor={Colors.textTertiary}
                multiline
                maxLength={500}
                textAlignVertical="top"
                testID="reflection-input"
              />
              <Text style={styles.charCount}>{reflection.length}/500</Text>
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: moodColor },
                saving && { opacity: 0.6 },
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              ]}
              testID="submit-checkin"
            >
              <Text style={styles.submitText}>
                {saving ? tr(t.checkin.saving, language) : tr(t.checkin.completeCheckin, language)}
              </Text>
            </Pressable>

            {(mood === 'sad' || mood === 'angry' || mood === 'overwhelmed' || mood === 'lonely') && (
              <View style={styles.supportNote}>
                <Ionicons name="heart" size={16} color={Colors.accent} />
                <Text style={styles.supportNoteText}>
                  {tr(t.checkin.supportNote, language)}
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  sheetBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetBrandName: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 24,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  topicChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  topicChipActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  topicChipText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  topicChipTextActive: {
    color: Colors.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  intensityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intensityValue: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  intensityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  intensityBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  intensityLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textTertiary,
  },
  intensityLabelActive: {
    color: Colors.textInverse,
  },
  textArea: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    minHeight: 100,
    lineHeight: 22,
  },
  charCount: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    alignSelf: 'flex-end',
  },
  submitBtn: {
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  submitText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
  },
  supportNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accentMuted,
    borderRadius: 12,
    padding: 12,
  },
  supportNoteText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.accent,
    lineHeight: 18,
  },
});
