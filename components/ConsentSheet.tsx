import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
import { useLanguage, tr } from '@/lib/i18n';

const Colors = StaticColors;

interface ConsentSheetProps {
  roomName: string;
  variant?: 'room' | 'therapist';
  onAccept: () => void;
  onDecline: () => void;
}

const ROOM_TERM_KEYS = [
  'roomTerm1', 'roomTerm2', 'roomTerm3', 'roomTerm4', 'roomTerm5', 'roomTerm6',
] as const;

const THERAPIST_TERM_KEYS = [
  'therapistTerm1', 'therapistTerm2', 'therapistTerm3', 'therapistTerm4', 'therapistTerm5', 'therapistTerm6',
] as const;

const ROOM_ICONS = [
  { icon: 'shield-checkmark' as const, color: Colors.success },
  { icon: 'person-circle' as const, color: Colors.primary },
  { icon: 'heart-circle' as const, color: Colors.accent },
  { icon: 'alert-circle' as const, color: Colors.warning },
  { icon: 'hand-left' as const, color: Colors.error },
  { icon: 'eye-off' as const, color: Colors.textSecondary },
];

const THERAPIST_ICONS = [
  { icon: 'lock-closed' as const, color: Colors.primary },
  { icon: 'person-circle' as const, color: Colors.success },
  { icon: 'medkit' as const, color: Colors.accent },
  { icon: 'heart-circle' as const, color: Colors.warning },
  { icon: 'shield' as const, color: Colors.error },
  { icon: 'document-text' as const, color: Colors.textSecondary },
];

export function ConsentSheet({ roomName, variant = 'room', onAccept, onDecline }: ConsentSheetProps) {
  const Colors = useColors();
  const { language, t } = useLanguage();
  const isTherapist = variant === 'therapist';
  const termKeys = isTherapist ? THERAPIST_TERM_KEYS : ROOM_TERM_KEYS;
  const icons = isTherapist ? THERAPIST_ICONS : ROOM_ICONS;
  const title = isTherapist ? tr(t.consent.therapistTitle, language) : tr(t.consent.termsTitle, language);
  const subtitle = isTherapist
    ? tr(t.consent.beforeMessaging, language)
    : `${tr(t.consent.beforeJoining, language)} ${roomName}`;

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Ionicons
          name={isTherapist ? 'document-lock' : 'shield-checkmark'}
          size={36}
          color={Colors.primary}
        />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <ScrollView
        style={styles.termsScroll}
        showsVerticalScrollIndicator={true}
        nestedScrollEnabled
      >
        <View style={styles.terms}>
          {termKeys.map((key, idx) => (
            <View key={key} style={styles.termRow}>
              <Ionicons name={icons[idx].icon as any} size={20} color={icons[idx].color} style={styles.termIcon} />
              <Text style={styles.termText}>{tr(t.consent[key], language)}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.legalNote}>
        <Text style={styles.legalText}>
          {tr(t.consent.legalNote, language)}
        </Text>
      </View>

      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onAccept();
        }}
        style={({ pressed }) => [
          styles.acceptBtn,
          pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
        ]}
        testID="consent-accept"
      >
        <Text style={styles.acceptText}>{tr(t.consent.acceptTerms, language)}</Text>
      </Pressable>
      <Pressable onPress={onDecline} style={styles.declineBtn}>
        <Text style={styles.declineText}>{tr(t.consent.goBack, language)}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  termsScroll: {
    alignSelf: 'stretch',
    maxHeight: 300,
  },
  terms: {
    gap: 14,
    paddingVertical: 4,
  },
  termRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  termIcon: {
    marginTop: 1,
  },
  termText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    flex: 1,
    lineHeight: 19,
  },
  legalNote: {
    alignSelf: 'stretch',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },
  legalText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
  },
  acceptBtn: {
    alignSelf: 'stretch',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  acceptText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
  },
  declineBtn: {
    paddingVertical: 8,
  },
  declineText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
});
