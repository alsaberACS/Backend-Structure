import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { useLanguage, tr } from '@/lib/i18n';
import type { Language } from '@/lib/i18n';

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { createUser } = useApp();
  const { language, setLanguage, t, isRTL } = useLanguage();
  const [step, setStep] = useState<'welcome' | 'username'>('welcome');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleLangSwitch = (lang: Language) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLanguage(lang);
  };

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStep('username');
  };

  const handleCreate = async () => {
    const trimmed = username.trim();
    if (trimmed.length < 3) {
      setError(tr(t.onboarding.usernameMinChars, language));
      return;
    }
    setError('');
    setLoading(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await createUser(trimmed, language);
      router.replace('/(tabs)');
    } catch (e) {
      setError(tr(t.onboarding.somethingWrong, language));
    } finally {
      setLoading(false);
    }
  };

  if (step === 'welcome') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
        <LinearGradient
          colors={[Colors.navy, Colors.navyLight, Colors.navy + 'E0']}
          style={styles.heroGradient}
        >
          <View style={styles.langToggle}>
            <Pressable
              onPress={() => handleLangSwitch('en')}
              style={[styles.langPill, language === 'en' && styles.langPillActive]}
            >
              <Text style={[styles.langPillText, language === 'en' && styles.langPillTextActive]}>EN</Text>
            </Pressable>
            <Pressable
              onPress={() => handleLangSwitch('ar')}
              style={[styles.langPill, language === 'ar' && styles.langPillActive]}
            >
              <Text style={[styles.langPillText, language === 'ar' && styles.langPillTextActive]}>عربي</Text>
            </Pressable>
          </View>

          <View style={styles.logoArea}>
            <View style={styles.logoGlow}>
              <Ionicons name="leaf" size={40} color={Colors.primary} />
            </View>
            <Text style={styles.appName}>Sukoon</Text>
            <Text style={styles.appNameAr}>سكون</Text>
            <Text style={[styles.tagline, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.tagline, language)}</Text>
          </View>
        </LinearGradient>

        <View style={styles.contentArea}>
          <View style={styles.featureStrip}>
            {[
              { icon: 'sunny-outline' as const, label: tr(t.onboarding.featureDailyCheckins, language), color: Colors.primary },
              { icon: 'chatbubbles-outline' as const, label: tr(t.onboarding.featureSupportRooms, language), color: Colors.secondary },
              { icon: 'shield-checkmark-outline' as const, label: tr(t.onboarding.featureSafeAnonymous, language), color: Colors.accent },
            ].map((f, i) => (
              <View key={i} style={styles.featureItem}>
                <View style={[styles.featureIconSmall, { backgroundColor: f.color + '18' }]}>
                  <Ionicons name={f.icon} size={18} color={f.color} />
                </View>
                <Text style={[styles.featureLabel, isRTL && { textAlign: 'right' }]} numberOfLines={2}>{f.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.bottomSection, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }]}>
          <Pressable
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
            testID="get-started-btn"
          >
            <Text style={styles.primaryBtnText}>{tr(t.onboarding.getStarted, language)}</Text>
          </Pressable>
          <Text style={[styles.disclaimer, isRTL && { textAlign: 'right' }]}>
            {tr(t.onboarding.disclaimer, language)}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.usernameSection}>
        <Pressable onPress={() => setStep('welcome')} style={styles.backBtn}>
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={Colors.text} />
        </Pressable>

        <View style={styles.usernameContent}>
          <Text style={[styles.usernameTitle, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.chooseUsername, language)}</Text>
          <Text style={[styles.usernameSubtitle, isRTL && { textAlign: 'right' }]}>
            {tr(t.onboarding.usernameHint, language)}
          </Text>

          <TextInput
            style={[styles.input, isRTL && { textAlign: 'right' }]}
            value={username}
            onChangeText={(val) => {
              setUsername(val);
              setError('');
            }}
            placeholder={tr(t.onboarding.usernamePlaceholder, language)}
            placeholderTextColor={Colors.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            testID="username-input"
          />
          {error ? <Text style={[styles.errorText, isRTL && { textAlign: 'right' }]}>{error}</Text> : null}
        </View>
      </View>

      <View style={[styles.bottomSection, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }]}>
        <Pressable
          onPress={handleCreate}
          disabled={loading || username.trim().length < 3}
          style={({ pressed }) => [
            styles.primaryBtn,
            (loading || username.trim().length < 3) && styles.primaryBtnDisabled,
            pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
          testID="create-account-btn"
        >
          <Text style={styles.primaryBtnText}>
            {loading ? tr(t.onboarding.creating, language) : tr(t.onboarding.continue, language)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  heroGradient: {
    paddingTop: 24,
    paddingBottom: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  langToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 3,
    alignSelf: 'center',
    marginBottom: 32,
  },
  langPill: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 17,
  },
  langPillActive: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  langPillText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.45)',
  },
  langPillTextActive: {
    color: Colors.primary,
  },
  logoArea: {
    alignItems: 'center',
    gap: 6,
  },
  logoGlow: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(212, 145, 94, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  appName: {
    fontSize: 38,
    fontFamily: 'Inter_700Bold',
    color: Colors.textInverse,
    letterSpacing: 1,
  },
  appNameAr: {
    fontSize: 28,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.6)',
    marginTop: -2,
  },
  tagline: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    paddingHorizontal: 40,
    marginTop: 4,
  },
  contentArea: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  featureStrip: {
    flexDirection: 'row',
    gap: 12,
  },
  featureItem: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  featureIconSmall: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  bottomSection: {
    paddingHorizontal: 24,
    gap: 12,
    alignItems: 'center',
  },
  primaryBtn: {
    alignSelf: 'stretch',
    backgroundColor: Colors.navy,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryBtnDisabled: {
    opacity: 0.4,
  },
  primaryBtnText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
  },
  disclaimer: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  usernameSection: {
    flex: 1,
    paddingHorizontal: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginTop: 4,
  },
  usernameContent: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingBottom: 80,
  },
  usernameTitle: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  usernameSubtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 17,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.error,
  },
});
