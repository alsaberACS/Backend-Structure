import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';

interface ConsentSheetProps {
  roomName: string;
  variant?: 'room' | 'therapist';
  onAccept: () => void;
  onDecline: () => void;
}

const ROOM_TERMS = [
  {
    icon: 'shield-checkmark' as const,
    color: Colors.success,
    text: 'I agree to maintain the confidentiality of all participants. I will not share, record, screenshot, or distribute any content shared within this room.',
  },
  {
    icon: 'person-circle' as const,
    color: Colors.primary,
    text: 'I will not share any personally identifiable information (name, phone number, address, workplace, social media) about myself or others.',
  },
  {
    icon: 'heart-circle' as const,
    color: Colors.accent,
    text: 'I will treat all participants with respect and empathy. I will not engage in harassment, bullying, discrimination, or any form of harmful behavior.',
  },
  {
    icon: 'alert-circle' as const,
    color: Colors.warning,
    text: 'I understand that content in this room is peer support and does not constitute professional medical advice, diagnosis, or treatment.',
  },
  {
    icon: 'hand-left' as const,
    color: Colors.error,
    text: 'I will not provide dangerous advice, encourage self-harm, or share content that could cause physical or psychological harm to myself or others.',
  },
  {
    icon: 'eye-off' as const,
    color: Colors.textSecondary,
    text: 'I am solely responsible for the content I share. The platform and its operators are not liable for any consequences resulting from interactions in this space.',
  },
];

const THERAPIST_TERMS = [
  {
    icon: 'lock-closed' as const,
    color: Colors.primary,
    text: 'All messages exchanged with the therapist are confidential. Neither party will share, record, or distribute the content of this conversation.',
  },
  {
    icon: 'person-circle' as const,
    color: Colors.success,
    text: 'I will not share personally identifiable information (name, phone number, address, social media) within this conversation.',
  },
  {
    icon: 'medkit' as const,
    color: Colors.accent,
    text: 'I understand this is a supportive guidance session, not a substitute for emergency services, clinical treatment, or licensed therapy. If I am in immediate danger, I will contact local emergency services.',
  },
  {
    icon: 'heart-circle' as const,
    color: Colors.warning,
    text: 'I agree to engage in this conversation with honesty, respect, and ethical conduct. I will not use this service to cause harm to myself or others.',
  },
  {
    icon: 'shield' as const,
    color: Colors.error,
    text: 'I acknowledge that the therapist may be required to break confidentiality if there is an imminent risk of harm to myself or others, as required by ethical and legal obligations.',
  },
  {
    icon: 'document-text' as const,
    color: Colors.textSecondary,
    text: 'I am solely accountable for the information I share. By proceeding, I release the platform and its operators from liability for any outcomes of this interaction.',
  },
];

export function ConsentSheet({ roomName, variant = 'room', onAccept, onDecline }: ConsentSheetProps) {
  const isTherapist = variant === 'therapist';
  const terms = isTherapist ? THERAPIST_TERMS : ROOM_TERMS;
  const title = isTherapist ? 'Therapist Session Agreement' : 'Terms & Conditions';
  const subtitle = isTherapist
    ? 'Before messaging a therapist'
    : `Before joining ${roomName}`;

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
          {terms.map((term, idx) => (
            <View key={idx} style={styles.termRow}>
              <Ionicons name={term.icon as any} size={20} color={term.color} style={styles.termIcon} />
              <Text style={styles.termText}>{term.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.legalNote}>
        <Text style={styles.legalText}>
          By tapping "I Accept", you agree to these terms and acknowledge that violation may result in account suspension or permanent ban.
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
        <Text style={styles.acceptText}>I Accept These Terms</Text>
      </Pressable>
      <Pressable onPress={onDecline} style={styles.declineBtn}>
        <Text style={styles.declineText}>Go back</Text>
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
