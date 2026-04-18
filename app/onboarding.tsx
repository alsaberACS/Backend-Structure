import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, Platform, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import { useApp } from '@/contexts/AppContext';
import { useLanguage, tr } from '@/lib/i18n';
import { NMark } from '@/components/NMark';
import { validateUsername } from '@/lib/moderation';
import type { Language } from '@/lib/i18n';

export default function OnboardingScreen() {
  const Colors = useColors();
  const insets = useSafeAreaInsets();
  const { createUser } = useApp();
  const { language, setLanguage, t, isRTL } = useLanguage();
  const [step, setStep] = useState<'welcome' | 'username'>('welcome');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, [step]);

  const handleLangSwitch = (lang: Language) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLanguage(lang);
  };

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    setStep('username');
  };

  const handleCreate = async () => {
    const trimmed = username.trim();
    const validation = validateUsername(trimmed);
    if (!validation.valid) {
      setError(validation.reason || tr(t.onboarding.usernameMinChars, language));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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
      icon: 'heart' as const,
      color: Colors.primary,
      label: tr(t.onboarding.featureDailyCheckins, language),
      desc: tr(t.onboarding.featureDailyCheckinsDesc, language),
    },
    {
      icon: 'chatbubbles' as const,
      color: Colors.secondary,
      label: tr(t.onboarding.featureSupportRooms, language),
      desc: tr(t.onboarding.featureSupportRoomsDesc, language),
    },
    {
      icon: 'shield-checkmark' as const,
      color: Colors.sky,
      label: tr(t.onboarding.featureSafeAnonymous, language),
      desc: tr(t.onboarding.featureSafeAnonymousDesc, language),
    },
  ];

  if (step === 'welcome') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopInset, backgroundColor: Colors.background }]}>
        <LinearGradient
          colors={[Colors.hero, Colors.heroMid, Colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          style={styles.heroPanel}
        >
          <View style={styles.decorCircle1} />
          <View style={styles.decorCircle2} />
          <View style={styles.decorCircle3} />
          <View style={styles.decorCircle4} />

          <View style={[styles.langToggle, isRTL && { alignSelf: 'flex-end' }]}>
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

          <Animated.View style={[styles.logoArea, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <NMark size="xl" showRing style={styles.logoMark} />
            <Text style={styles.appName}>Nestled</Text>
            <Text style={[styles.tagline, isRTL && { textAlign: 'right' as const }]}>
              {tr(t.onboarding.tagline, language)}
            </Text>
          </Animated.View>
        </LinearGradient>

        <View style={styles.bottomCard}>
          <View style={styles.featureList}>
            {features.map((f, i) => (
              <View key={i} style={[styles.featureRow, isRTL && { flexDirection: 'row-reverse' as const }]}>
                <View style={[styles.featureIcon, { backgroundColor: f.color + '15' }]}>
                  <Ionicons name={f.icon} size={20} color={f.color} />
                </View>
                <View style={[styles.featureText, isRTL && { alignItems: 'flex-end' }]}>
                  <Text style={[styles.featureLabel, isRTL && { textAlign: 'right' as const }]}>{f.label}</Text>
                  <Text style={[styles.featureDesc, isRTL && { textAlign: 'right' as const }]}>{f.desc}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={[styles.footer, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 8) }]}>
            <Pressable
              onPress={handleContinue}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
              ]}
              testID="get-started-btn"
            >
              <Text style={styles.primaryBtnText}>{tr(t.onboarding.getStarted, language)}</Text>
              <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={18} color="#FFF" />
            </Pressable>
            <Text style={styles.disclaimer}>{tr(t.onboarding.disclaimer, language)}</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.usernameContainer, { paddingTop: insets.top + webTopInset, opacity: fadeAnim, backgroundColor: Colors.background }]}>
      <Pressable onPress={() => { setStep('welcome'); fadeAnim.setValue(0); slideAnim.setValue(30); }} style={[styles.backBtn, isRTL && { alignSelf: 'flex-end' }]}>
        <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color={Colors.text} />
      </Pressable>

      <Animated.View style={[styles.usernameContent, { transform: [{ translateY: slideAnim }] }]}>
        <View style={[styles.brandRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <NMark size="xs" />
          <Text style={styles.brandMiniName}>Nestled</Text>
        </View>

        <Text style={[styles.usernameTitle, isRTL && { textAlign: 'right' as const }]}>
          {tr(t.onboarding.chooseUsername, language)}
        </Text>
        <Text style={[styles.usernameSubtitle, isRTL && { textAlign: 'right' as const }]}>
          {tr(t.onboarding.usernameHint, language)}
        </Text>

        <View style={styles.inputWrap}>
          <Ionicons name="person-outline" size={18} color={Colors.textTertiary} style={styles.inputIcon} />
          <TextInput
            style={[styles.input, isRTL && { textAlign: 'right' as const, paddingRight: 16, paddingLeft: 44 }]}
            value={username}
            onChangeText={(val) => { setUsername(val); setError(''); }}
            placeholder={tr(t.onboarding.usernamePlaceholder, language)}
            placeholderTextColor={Colors.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            autoFocus
            testID="username-input"
          />
        </View>
        {error ? <Text style={[styles.errorText, isRTL && { textAlign: 'right' as const }]}>{error}</Text> : null}

        <View style={[styles.privacyPledge, isRTL && { flexDirection: 'row-reverse' as const }]}>
          <View style={styles.privacyIconWrap}>
            <Ionicons name="shield-checkmark" size={22} color={Colors.success} />
          </View>
          <View style={styles.privacyTextWrap}>
            <Text style={[styles.privacyTitle, isRTL && { textAlign: 'right' as const }]}>
              {tr(t.onboarding.privacyPledgeTitle, language)}
            </Text>
            <Text style={[styles.privacyBody, isRTL && { textAlign: 'right' as const }]}>
              {tr(t.onboarding.privacyPledgeBody, language)}
            </Text>
          </View>
        </View>
      </Animated.View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 8) }]}>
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
          {!loading && <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={18} color="#FFF" />}
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.hero,
  },
  heroPanel: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 16,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  decorCircle1: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(184,92,110,0.13)',
    top: -80,
    right: -100,
  },
  decorCircle2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(184,92,110,0.09)',
    bottom: 30,
    left: -70,
  },
  decorCircle3: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.04)',
    top: 80,
    right: 30,
  },
  decorCircle4: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(212,120,74,0.18)',
    bottom: 80,
    right: 50,
  },
  langToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 22,
    padding: 3,
    alignSelf: 'flex-start',
    marginBottom: 44,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  langPill: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 19,
  },
  langPillActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  langPillText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.4)',
  },
  langPillTextActive: {
    color: '#FFF',
  },
  logoArea: {
    gap: 16,
    paddingBottom: 28,
  },
  logoMark: {
    marginBottom: 4,
  },
  appName: {
    fontSize: 44,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    letterSpacing: -1.5,
  },
  tagline: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 24,
    maxWidth: 280,
  },
  bottomCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 28,
    paddingTop: 32,
    gap: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 8,
  },
  featureList: {
    gap: 18,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  featureLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  featureDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  footer: {
    gap: 12,
    alignItems: 'center',
  },
  primaryBtn: {
    alignSelf: 'stretch',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.35,
    shadowOpacity: 0,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
    letterSpacing: 0.2,
  },
  disclaimer: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    textAlign: 'center',
    lineHeight: 17,
  },
  usernameContainer: {
    flex: 1,
    backgroundColor: Colors.background,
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
    gap: 12,
    paddingBottom: 80,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  brandMiniLogo: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: Colors.primaryMuted,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
  },
  brandMiniImg: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  brandMiniName: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
    letterSpacing: -0.3,
  },
  usernameTitle: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    letterSpacing: -0.5,
    lineHeight: 36,
  },
  usernameSubtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 8,
  },
  inputWrap: {
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 15,
    top: 15,
    zIndex: 1,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingLeft: 44,
    paddingVertical: 15,
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.error,
  },
  privacyPledge: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: Colors.success + '0E',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.success + '28',
    padding: 16,
    marginTop: 8,
  },
  privacyIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.success + '1A',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  privacyTextWrap: {
    flex: 1,
    gap: 4,
  },
  privacyTitle: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: Colors.success,
    letterSpacing: 0.1,
  },
  privacyBody: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 19,
  },
});
