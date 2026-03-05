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
  const [step, setStep] = useState<'language' | 'welcome' | 'username'>('language');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleSelectLanguage = (lang: Language) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLanguage(lang);
    setStep('welcome');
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

  if (step === 'language') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
        <View style={styles.langHero}>
          <LinearGradient
            colors={[Colors.primary + '15', Colors.primaryLight + '08', 'transparent']}
            style={styles.gradient}
          />
          <View style={styles.logoWrap}>
            <View style={styles.logoCircle}>
              <Ionicons name="leaf" size={36} color={Colors.primary} />
            </View>
          </View>
          <Text style={styles.appName}>Sukoon</Text>
          <Text style={[styles.appName, { fontSize: 28, marginTop: -4 }]}>سكون</Text>
        </View>

        <View style={styles.langContent}>
          <Text style={styles.langTitle}>{tr(t.onboarding.chooseLanguage, language)}</Text>
          <View style={styles.langRow}>
            <Pressable
              onPress={() => handleSelectLanguage('en')}
              style={({ pressed }) => [
                styles.langCard,
                pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
              ]}
              testID="lang-en-btn"
            >
              <Text style={styles.langCardFlag}>EN</Text>
              <Text style={styles.langCardLabel}>English</Text>
            </Pressable>
            <Pressable
              onPress={() => handleSelectLanguage('ar')}
              style={({ pressed }) => [
                styles.langCard,
                pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
              ]}
              testID="lang-ar-btn"
            >
              <Text style={styles.langCardFlag}>ع</Text>
              <Text style={styles.langCardLabel}>العربية</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.bottomSection, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]} />
      </View>
    );
  }

  if (step === 'welcome') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
        <View style={styles.heroSection}>
          <LinearGradient
            colors={[Colors.primary + '15', Colors.primaryLight + '08', 'transparent']}
            style={styles.gradient}
          />
          <Pressable onPress={() => setStep('language')} style={[styles.backBtn, { position: 'absolute', top: 8, [isRTL ? 'right' : 'left']: 16 }]}>
            <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color={Colors.text} />
          </Pressable>
          <View style={styles.logoWrap}>
            <View style={styles.logoCircle}>
              <Ionicons name="leaf" size={36} color={Colors.primary} />
            </View>
          </View>
          <Text style={styles.appName}>{tr(t.onboarding.appName, language)}</Text>
          <Text style={[styles.tagline, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.tagline, language)}</Text>
        </View>

        <View style={[styles.features, isRTL && { direction: 'rtl' }]}>
          <View style={[styles.featureRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.featureIcon, { backgroundColor: Colors.mood.hopeful + '18' }]}>
              <Ionicons name="sunny" size={20} color={Colors.mood.hopeful} />
            </View>
            <View style={styles.featureText}>
              <Text style={[styles.featureTitle, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.featureDailyCheckins, language)}</Text>
              <Text style={[styles.featureDesc, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.featureDailyCheckinsDesc, language)}</Text>
            </View>
          </View>
          <View style={[styles.featureRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.featureIcon, { backgroundColor: Colors.category.anxiety + '18' }]}>
              <Ionicons name="chatbubbles" size={20} color={Colors.category.anxiety} />
            </View>
            <View style={styles.featureText}>
              <Text style={[styles.featureTitle, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.featureSupportRooms, language)}</Text>
              <Text style={[styles.featureDesc, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.featureSupportRoomsDesc, language)}</Text>
            </View>
          </View>
          <View style={[styles.featureRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.featureIcon, { backgroundColor: Colors.accent + '18' }]}>
              <Ionicons name="shield-checkmark" size={20} color={Colors.accent} />
            </View>
            <View style={styles.featureText}>
              <Text style={[styles.featureTitle, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.featureSafeAnonymous, language)}</Text>
              <Text style={[styles.featureDesc, isRTL && { textAlign: 'right' }]}>{tr(t.onboarding.featureSafeAnonymousDesc, language)}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.bottomSection, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}>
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

      <View style={[styles.bottomSection, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}>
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
  langHero: {
    alignItems: 'center',
    paddingTop: 64,
    gap: 6,
  },
  langContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 28,
  },
  langTitle: {
    fontSize: 20,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
  },
  langRow: {
    flexDirection: 'row',
    gap: 16,
  },
  langCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  langCardFlag: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primaryMuted,
    textAlign: 'center',
    lineHeight: 56,
    overflow: 'hidden',
  },
  langCardLabel: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 48,
    gap: 10,
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  logoWrap: {
    marginBottom: 8,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 36,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  tagline: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  features: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  featureIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  featureDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  bottomSection: {
    paddingHorizontal: 24,
    gap: 12,
    alignItems: 'center',
  },
  primaryBtn: {
    alignSelf: 'stretch',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryBtnDisabled: {
    opacity: 0.5,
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
