import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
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

  const features = [
    {
      icon: 'heart-outline' as const,
      label: tr(t.onboarding.featureDailyCheckins, language),
      desc: tr(t.onboarding.featureDailyCheckinsDesc, language),
    },
    {
      icon: 'chatbubbles-outline' as const,
      label: tr(t.onboarding.featureSupportRooms, language),
      desc: tr(t.onboarding.featureSupportRoomsDesc, language),
    },
    {
      icon: 'shield-checkmark-outline' as const,
      label: tr(t.onboarding.featureSafeAnonymous, language),
      desc: tr(t.onboarding.featureSafeAnonymousDesc, language),
    },
  ];

  if (step === 'welcome') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
        <View style={styles.hero}>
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
            <View style={styles.logoMark}>
              <Ionicons name="home" size={36} color="#FFF" />
            </View>
            <Text style={styles.appName}>Nestled</Text>
            <Text style={[styles.tagline, isRTL && { textAlign: 'right' as const }]}>
              {tr(t.onboarding.tagline, language)}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.featureList}>
            {features.map((f, i) => (
              <View key={i} style={[styles.featureRow, isRTL && { flexDirection: 'row-reverse' as const }]}>
                <View style={styles.featureIcon}>
                  <Ionicons name={f.icon} size={20} color={Colors.primary} />
                </View>
                <View style={styles.featureText}>
                  <Text style={[styles.featureLabel, isRTL && { textAlign: 'right' as const }]}>{f.label}</Text>
                  <Text style={[styles.featureDesc, isRTL && { textAlign: 'right' as const }]}>{f.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.footer, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 24) }]}>
          <Pressable
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
            ]}
            testID="get-started-btn"
          >
            <Text style={styles.primaryBtnText}>{tr(t.onboarding.getStarted, language)}</Text>
          </Pressable>
          <Text style={styles.disclaimer}>{tr(t.onboarding.disclaimer, language)}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.usernameSection}>
        <Pressable onPress={() => setStep('welcome')} style={styles.backBtn}>
          <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color={Colors.text} />
        </Pressable>

        <View style={styles.usernameContent}>
          <View style={[styles.usernameLogoRow, isRTL && { flexDirection: 'row-reverse' as const }]}>
            <View style={styles.usernameLogoSmall}>
              <Ionicons name="home" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.usernameAppName}>Nestled</Text>
          </View>
          <Text style={[styles.usernameTitle, isRTL && { textAlign: 'right' as const }]}>
            {tr(t.onboarding.chooseUsername, language)}
          </Text>
          <Text style={[styles.usernameSubtitle, isRTL && { textAlign: 'right' as const }]}>
            {tr(t.onboarding.usernameHint, language)}
          </Text>

          <TextInput
            style={[styles.input, isRTL && { textAlign: 'right' as const }]}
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
          {error ? <Text style={[styles.errorText, isRTL && { textAlign: 'right' as const }]}>{error}</Text> : null}
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 24) }]}>
        <Pressable
          onPress={handleCreate}
          disabled={loading || username.trim().length < 3}
          style={({ pressed }) => [
            styles.primaryBtn,
            (loading || username.trim().length < 3) && styles.primaryBtnDisabled,
            pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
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
  hero: {
    backgroundColor: Colors.primary,
    paddingTop: 20,
    paddingBottom: 44,
    paddingHorizontal: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  langToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 22,
    padding: 3,
    alignSelf: 'flex-start',
    marginBottom: 36,
  },
  langPill: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 19,
  },
  langPillActive: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  langPillText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.55)',
  },
  langPillTextActive: {
    color: '#FFF',
  },
  logoArea: {
    gap: 10,
  },
  logoMark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  appName: {
    fontSize: 36,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.75)',
    lineHeight: 23,
  },
  body: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 36,
    justifyContent: 'center',
  },
  featureList: {
    gap: 24,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  featureText: {
    flex: 1,
    gap: 3,
    paddingTop: 2,
  },
  featureLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  featureDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: 16,
    gap: 14,
    alignItems: 'center',
  },
  primaryBtn: {
    alignSelf: 'stretch',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: 'center',
  },
  primaryBtnDisabled: {
    opacity: 0.38,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
    letterSpacing: 0.1,
  },
  disclaimer: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  usernameSection: {
    flex: 1,
    paddingHorizontal: 28,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginTop: 8,
  },
  usernameContent: {
    flex: 1,
    justifyContent: 'center',
    gap: 14,
    paddingBottom: 80,
  },
  usernameLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  usernameLogoSmall: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  usernameAppName: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
    letterSpacing: 0.2,
  },
  usernameTitle: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  usernameSubtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
    marginTop: 4,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.error,
  },
});
