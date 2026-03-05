import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';

interface ConsentSheetProps {
  roomName: string;
  onAccept: () => void;
  onDecline: () => void;
}

export function ConsentSheet({ roomName, onAccept, onDecline }: ConsentSheetProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Ionicons name="shield-checkmark" size={36} color={Colors.primary} />
      </View>
      <Text style={styles.title}>Community Guidelines</Text>
      <Text style={styles.subtitle}>Before joining {roomName}</Text>

      <View style={styles.rules}>
        <View style={styles.ruleRow}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
          <Text style={styles.ruleText}>Be respectful and supportive</Text>
        </View>
        <View style={styles.ruleRow}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
          <Text style={styles.ruleText}>Maintain confidentiality of others</Text>
        </View>
        <View style={styles.ruleRow}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
          <Text style={styles.ruleText}>No personal information sharing</Text>
        </View>
        <View style={styles.ruleRow}>
          <Ionicons name="close-circle" size={18} color={Colors.error} />
          <Text style={styles.ruleText}>No professional medical advice</Text>
        </View>
        <View style={styles.ruleRow}>
          <Ionicons name="close-circle" size={18} color={Colors.error} />
          <Text style={styles.ruleText}>No harassment or harmful content</Text>
        </View>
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
        <Text style={styles.acceptText}>I agree to the guidelines</Text>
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
    gap: 12,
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
    marginBottom: 8,
  },
  rules: {
    alignSelf: 'stretch',
    gap: 10,
    marginBottom: 8,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ruleText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    flex: 1,
  },
  acceptBtn: {
    alignSelf: 'stretch',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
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
