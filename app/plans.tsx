import React from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import { NMark } from '@/components/NMark';
import { useApp } from '@/contexts/AppContext';
import { SUBSCRIPTION_PLANS } from '@/lib/types';
import type { SubscriptionTier } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';

const TIER_ICONS: Record<SubscriptionTier, string> = {
  free: 'home-outline',
  basic: 'star-outline',
  premium: 'diamond-outline',
};

const TIER_COLORS: Record<SubscriptionTier, string> = {
  free: Colors.success,
  basic: Colors.primary,
  premium: Colors.accent,
};

const AMINA_SPECIALTIES = ['Anxiety', 'Trauma', 'Relationships', 'Work Stress'];
const AMINA_SPECIALTIES_AR = ['القلق', 'الصدمات', 'العلاقات', 'ضغط العمل'];

const MEMBER_AVATARS = ['🐻', '🦊', '🐼', '🦁', '🌙'];

export default function PlansScreen() {
  const Colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, updateSubscription } = useApp();
  const { language, t, isRTL } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleSelectPlan = (tier: SubscriptionTier, isTrial = false) => {
    if (tier === user?.subscription) return;

    const planInfo = SUBSCRIPTION_PLANS.find(p => p.tier === tier);
    const planName = language === 'ar' ? (planInfo?.nameAr || tier) : (planInfo?.name || tier);
    const msg = tier === 'free'
      ? tr(t.plans.switchToFreeConfirm, language)
      : isTrial
        ? (language === 'ar' ? `هل تريد تجربة خطة ${planName} مجاناً لمدة 7 أيام؟` : `Start your free 7-day trial of ${planName}?`)
        : `${tr(t.plans.subscribeConfirm, language)} ${planName} ${tr(t.plans.planSuffix, language)}`;

    const doSwitch = () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      updateSubscription(tier);
      router.back();
    };

    if (Platform.OS === 'web') {
      if (confirm(msg)) doSwitch();
    } else {
      Alert.alert(tr(t.plans.changePlan, language), msg, [
        { text: tr(t.common.cancel, language), style: 'cancel' },
        { text: isTrial ? (language === 'ar' ? 'ابدأ التجربة' : 'Start Trial') : tr(t.plans.confirm, language), onPress: doSwitch },
      ]);
    }
  };

  const aminaSpecialties = language === 'ar' ? AMINA_SPECIALTIES_AR : AMINA_SPECIALTIES;

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset, backgroundColor: Colors.background }]}>
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, Colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerDecorCircle} />
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={22} color="#FFF" />
        </Pressable>
        <View style={styles.headerCenter}>
          <NMark size="xs" />
          <Text style={styles.headerTitle}>{tr(t.plans.title, language)}</Text>
        </View>
        <View style={{ width: 36 }} />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }]}
      >
        {/* Social proof banner */}
        <View style={styles.socialProof}>
          <View style={styles.memberAvatars}>
            {MEMBER_AVATARS.map((emoji, i) => (
              <View key={i} style={[styles.memberAvatar, { marginLeft: i > 0 ? -8 : 0 }]}>
                <Text style={{ fontSize: 16 }}>{emoji}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.socialProofText}>
            {language === 'ar' ? 'يثق بنا أكثر من ٨٤٠٠ عضو' : 'Trusted by 8,400+ members finding support'}
          </Text>
        </View>

        {/* Dr. Amina card */}
        <View style={styles.aminaCard}>
          <View style={[styles.aminaCardInner, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.aminaPortraitWrap}>
              <View style={styles.aminaPortrait}>
                <Ionicons name="medical" size={28} color={Colors.primary} />
              </View>
              <View style={styles.aminaOnlineDot} />
            </View>
            <View style={styles.aminaInfo}>
              <Text style={[styles.aminaName, isRTL && { textAlign: 'right' }]}>Dr. Amina Hassan</Text>
              <Text style={[styles.aminaTitle, isRTL && { textAlign: 'right' }]}>
                {language === 'ar' ? 'طبيبة نفسية إكلينيكية مرخصة' : 'Licensed Clinical Psychologist'}
              </Text>
              <Text style={[styles.aminaBio, isRTL && { textAlign: 'right' }]}>
                {language === 'ar'
                  ? 'أكثر من ١٠ سنوات في مساعدة الناس على التعامل مع القلق والصدمات والعلاقات. تتحدث العربية والإنجليزية بطلاقة.'
                  : '10+ years helping people navigate anxiety, trauma, and life transitions. Fluent in English & Arabic.'}
              </Text>
              <View style={[styles.aminaSpecialtiesRow, isRTL && { flexDirection: 'row-reverse' }]}>
                {aminaSpecialties.map((s) => (
                  <View key={s} style={styles.aminaTag}>
                    <Text style={styles.aminaTagText}>{s}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
          <View style={styles.aminaQuoteRow}>
            <Ionicons name="chatbubble-ellipses" size={14} color={Colors.primary} style={{ marginTop: 2 }} />
            <Text style={[styles.aminaQuote, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? '"أنا هنا للاستماع، بدون أحكام، في الوقت الذي يناسبك."'
                : '"I\'m here to listen — no judgment, at your own pace."'}
            </Text>
          </View>
        </View>

        <Text style={[styles.intro, isRTL && { textAlign: 'right' }]}>
          {tr(t.plans.intro, language)}
        </Text>

        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = user?.subscription === plan.tier;
          const tierColor = TIER_COLORS[plan.tier];
          const tierIcon = TIER_ICONS[plan.tier];
          const displayName = language === 'ar' ? plan.nameAr : plan.name;
          const displayPrice = language === 'ar' ? plan.priceAr : plan.price;
          const displayFeatures = language === 'ar' ? plan.featuresAr : plan.features;
          const isPaid = plan.tier !== 'free';
          const trialNotYetUsed = !user?.trialUsed && isPaid;

          return (
            <View
              key={plan.tier}
              style={[
                styles.planCard,
                isCurrent && { borderColor: tierColor, borderWidth: 2 },
                plan.tier === 'premium' && styles.premiumCard,
              ]}
            >
              {plan.tier === 'premium' && !isCurrent && (
                <View style={styles.popularBadge}>
                  <Ionicons name="star" size={11} color="#FFF" />
                  <Text style={styles.popularBadgeText}>
                    {language === 'ar' ? 'الأكثر شيوعاً' : 'Most Popular'}
                  </Text>
                </View>
              )}
              {isCurrent && (
                <View style={[styles.currentBadge, { backgroundColor: tierColor }]}>
                  <Text style={styles.currentBadgeText}>{tr(t.plans.currentPlan, language)}</Text>
                </View>
              )}

              <View style={[styles.planHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.planIconWrap, { backgroundColor: tierColor + '18' }]}>
                  <Ionicons name={tierIcon as any} size={24} color={tierColor} />
                </View>
                <View style={styles.planNameCol}>
                  <Text style={[styles.planName, isRTL && { textAlign: 'right' }]}>{displayName}</Text>
                  <Text style={[styles.planPrice, { color: tierColor }, isRTL && { textAlign: 'right' }]}>{displayPrice}</Text>
                </View>
              </View>

              <View style={styles.featureList}>
                {displayFeatures.map((feature, idx) => (
                  <View key={idx} style={[styles.featureRow, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Ionicons name="checkmark-circle" size={18} color={tierColor} />
                    <Text style={[styles.featureText, isRTL && { textAlign: 'right' }]}>{feature}</Text>
                  </View>
                ))}
              </View>

              {!isCurrent && isPaid && trialNotYetUsed && (
                <Pressable
                  onPress={() => handleSelectPlan(plan.tier, true)}
                  style={({ pressed }) => [
                    styles.trialBtn,
                    { borderColor: tierColor },
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <Ionicons name="gift-outline" size={16} color={tierColor} />
                  <Text style={[styles.trialBtnText, { color: tierColor }]}>
                    {language === 'ar' ? 'ابدأ تجربة مجانية لمدة ٧ أيام' : 'Start 7-Day Free Trial'}
                  </Text>
                </Pressable>
              )}

              {!isCurrent && (
                <Pressable
                  onPress={() => handleSelectPlan(plan.tier)}
                  style={({ pressed }) => [
                    styles.selectBtn,
                    { backgroundColor: isPaid && trialNotYetUsed ? tierColor + '15' : tierColor },
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <Text style={[
                    styles.selectBtnText,
                    isPaid && trialNotYetUsed && { color: tierColor },
                  ]}>
                    {plan.tier === 'free'
                      ? tr(t.plans.switchToFree, language)
                      : isPaid && trialNotYetUsed
                        ? (language === 'ar' ? `الاشتراك في ${displayName}` : `Subscribe to ${displayName}`)
                        : `${tr(t.plans.subscribeTo, language)} ${displayName}`}
                  </Text>
                </Pressable>
              )}
            </View>
          );
        })}

        <View style={styles.cancelNote}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.success} />
          <Text style={[styles.cancelNoteText, isRTL && { textAlign: 'right' }]}>
            {language === 'ar'
              ? 'إلغاء في أي وقت. لا رسوم خفية. دفع آمن.'
              : 'Cancel anytime · No hidden fees · Secure payment'}
          </Text>
        </View>

        <View style={styles.noteCard}>
          <Ionicons name="information-circle-outline" size={20} color={Colors.textSecondary} />
          <Text style={[styles.noteText, isRTL && { textAlign: 'right' }]}>
            {tr(t.plans.note, language)}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
    gap: 12,
    overflow: 'hidden',
  },
  headerDecorCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(184,92,110,0.16)',
    top: -80,
    right: -40,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 16,
    paddingTop: 20,
  },
  socialProof: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  memberAvatars: {
    flexDirection: 'row',
  },
  memberAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
  },
  socialProofText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  aminaCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1.5,
    borderColor: Colors.primaryMuted,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  aminaCardInner: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  aminaPortraitWrap: {
    position: 'relative',
  },
  aminaPortrait: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.primary + '40',
  },
  aminaOnlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  aminaInfo: {
    flex: 1,
    gap: 4,
  },
  aminaName: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  aminaTitle: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  aminaBio: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  aminaSpecialtiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  aminaTag: {
    backgroundColor: Colors.primaryMuted,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  aminaTagText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  aminaQuoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    padding: 10,
  },
  aminaQuote: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  intro: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  planCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  premiumCard: {
    borderColor: Colors.accent + '40',
  },
  popularBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: Colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  currentBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  currentBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  planIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planNameCol: {
    gap: 2,
  },
  planName: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  planPrice: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  featureList: {
    gap: 10,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    flex: 1,
  },
  trialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1.5,
    marginTop: 2,
  },
  trialBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  selectBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  selectBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
  },
  cancelNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cancelNoteText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    padding: 14,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
