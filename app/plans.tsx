import React from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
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

export default function PlansScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateSubscription } = useApp();
  const { language, t, isRTL } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleSelectPlan = (tier: SubscriptionTier) => {
    if (tier === user?.subscription) return;

    const planInfo = SUBSCRIPTION_PLANS.find(p => p.tier === tier);
    const planName = language === 'ar' ? (planInfo?.nameAr || tier) : (planInfo?.name || tier);
    const msg = tier === 'free'
      ? tr(t.plans.switchToFreeConfirm, language)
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
        { text: tr(t.plans.confirm, language), onPress: doSwitch },
      ]);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color="#FFF" />
        </Pressable>
        <Text style={styles.headerTitle}>{tr(t.plans.title, language)}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }]}
      >
        <Text style={styles.intro}>
          {tr(t.plans.intro, language)}
        </Text>

        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = user?.subscription === plan.tier;
          const tierColor = TIER_COLORS[plan.tier];
          const tierIcon = TIER_ICONS[plan.tier];
          const displayName = language === 'ar' ? plan.nameAr : plan.name;
          const displayPrice = language === 'ar' ? plan.priceAr : plan.price;
          const displayFeatures = language === 'ar' ? plan.featuresAr : plan.features;

          return (
            <View
              key={plan.tier}
              style={[
                styles.planCard,
                isCurrent && { borderColor: tierColor, borderWidth: 2 },
              ]}
            >
              {isCurrent && (
                <View style={[styles.currentBadge, { backgroundColor: tierColor }]}>
                  <Text style={styles.currentBadgeText}>{tr(t.plans.currentPlan, language)}</Text>
                </View>
              )}

              <View style={styles.planHeader}>
                <View style={[styles.planIconWrap, { backgroundColor: tierColor + '18' }]}>
                  <Ionicons name={tierIcon as any} size={24} color={tierColor} />
                </View>
                <View style={styles.planNameCol}>
                  <Text style={styles.planName}>{displayName}</Text>
                  <Text style={[styles.planPrice, { color: tierColor }]}>{displayPrice}</Text>
                </View>
              </View>

              <View style={styles.featureList}>
                {displayFeatures.map((feature, idx) => (
                  <View key={idx} style={styles.featureRow}>
                    <Ionicons name="checkmark-circle" size={18} color={tierColor} />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>

              {!isCurrent && (
                <Pressable
                  onPress={() => handleSelectPlan(plan.tier)}
                  style={({ pressed }) => [
                    styles.selectBtn,
                    { backgroundColor: tierColor },
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <Text style={styles.selectBtnText}>
                    {plan.tier === 'free' ? tr(t.plans.switchToFree, language) : `${tr(t.plans.subscribeTo, language)} ${displayName}`}
                  </Text>
                </Pressable>
              )}
            </View>
          );
        })}

        <View style={styles.noteCard}>
          <Ionicons name="information-circle-outline" size={20} color={Colors.textSecondary} />
          <Text style={styles.noteText}>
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
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  intro: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 4,
  },
  planCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    gap: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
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
  selectBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  selectBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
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
