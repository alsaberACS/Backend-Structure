import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Platform, Switch, Alert, Modal,
  TextInput, Linking, KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
import { useTheme } from '@/contexts/ThemeContext';
import { useApp } from '@/contexts/AppContext';
import { SUBSCRIPTION_PLANS, BADGES, AVATAR_OPTIONS } from '@/lib/types';
import { useLanguage, tr } from '@/lib/i18n';
import type { Language } from '@/lib/i18n';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const Colors = StaticColors;

const journeyStyles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  cell: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  cellIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellValue: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
  },
  cellLabel: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
});

const HOURS = Array.from({ length: 24 }, (_, i) => i);
function formatHour(h: number, isArabic: boolean): string {
  if (isArabic) {
    if (h === 0) return '١٢ ص';
    if (h < 12) return `${h} ص`;
    if (h === 12) return '١٢ م';
    return `${h - 12} م`;
  }
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

const TIER_ICONS: Record<string, string> = {
  free: 'home-outline',
  basic: 'star-outline',
  premium: 'diamond-outline',
};

const TIER_COLORS: Record<string, string> = {
  free: StaticColors.success,
  basic: StaticColors.primary,
  premium: StaticColors.accent,
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const Colors = useColors();
  const { isDark, toggleTheme } = useTheme();
  const { user, updateUser, setUser, checkins, reputation, earnedBadges, setAvatar, useStreakFreeze, streakData, journalEntries, safetyPlan } = useApp();
  const { language, setLanguage, t, isRTL } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const [notificationsOn, setNotificationsOn] = useState(user?.optInNotifications ?? true);
  const [isExporting, setIsExporting] = useState(false);
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(
    user?.quietHoursStart != null && user?.quietHoursEnd != null
  );
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [freezeUsed, setFreezeUsed] = useState(false);

  // Support modal state
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [supportCategory, setSupportCategory] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [supportTicketId, setSupportTicketId] = useState<string | null>(null);

  if (!user) return null;

  const dateLocale = language === 'ar' ? 'ar-SA' : 'en-US';
  const memberSince = new Date(user.createdAt).toLocaleDateString(dateLocale, {
    month: 'long', year: 'numeric',
  });

  const subscription = user.subscription || 'free';
  const currentPlan = SUBSCRIPTION_PLANS.find(p => p.tier === subscription);
  const tierColor = TIER_COLORS[subscription] || Colors.success;
  const tierIcon = TIER_ICONS[subscription] || 'home-outline';

  const planName = language === 'ar' ? (currentPlan?.nameAr || 'مجاني') : (currentPlan?.name || 'Free');
  const planPrice = language === 'ar' ? (currentPlan?.priceAr || 'مجاني') : (currentPlan?.price || '$0/mo');
  const planFeatures = language === 'ar' ? (currentPlan?.featuresAr || []) : (currentPlan?.features || []);

  const handleDataExport = async () => {
    if (!user) return;
    setIsExporting(true);
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        user: { id: user.id, username: user.username, language: user.language, subscription: user.subscription, createdAt: user.createdAt },
        checkins,
        journalEntries,
        safetyPlan,
      };
      const json = JSON.stringify(payload, null, 2);
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nestled-data-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const fileUri = `${FileSystem.cacheDirectory}nestled-data-${Date.now()}.json`;
        await FileSystem.writeAsStringAsync(fileUri, json, { encoding: FileSystem.EncodingType.UTF8 });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'application/json',
            dialogTitle: language === 'ar' ? 'تصدير بياناتك' : 'Export Your Data',
          });
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert('', language === 'ar' ? 'تعذّر تصدير البيانات.' : 'Could not export data.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleToggleNotifications = (value: boolean) => {
    setNotificationsOn(value);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ optInNotifications: value });
  };

  const handleToggleQuietHours = (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setQuietHoursEnabled(value);
    if (value) {
      updateUser({ quietHoursStart: 22, quietHoursEnd: 7 });
    } else {
      updateUser({ quietHoursStart: null, quietHoursEnd: null });
    }
  };

  const handleQuietStart = (h: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ quietHoursStart: h });
  };

  const handleQuietEnd = (h: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateUser({ quietHoursEnd: h });
  };

  const handleLanguageChange = (lang: Language) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLanguage(lang);
    updateUser({ language: lang });
  };

  const handleDeleteAccount = () => {
    const doDelete = async () => {
      router.replace('/onboarding');
      setTimeout(async () => {
        await AsyncStorage.clear();
        setUser(null);
      }, 100);
    };

    if (Platform.OS === 'web') {
      if (confirm(tr(t.profile.deleteConfirmMsg, language))) {
        doDelete();
      }
    } else {
      Alert.alert(
        tr(t.profile.deleteConfirmTitle, language),
        tr(t.profile.deleteConfirmMsg, language),
        [
          { text: tr(t.common.cancel, language), style: 'cancel' },
          { text: tr(t.profile.deleteBtn, language), style: 'destructive', onPress: doDelete },
        ]
      );
    }
  };

  const handleLogout = () => {
    const doLogout = async () => {
      router.replace('/onboarding');
      setTimeout(async () => {
        await AsyncStorage.clear();
        setUser(null);
      }, 100);
    };

    if (Platform.OS === 'web') {
      doLogout();
    } else {
      Alert.alert(tr(t.profile.signOutConfirmTitle, language), tr(t.profile.signOutConfirmMsg, language), [
        { text: tr(t.common.cancel, language), style: 'cancel' },
        { text: tr(t.profile.signOut, language), onPress: doLogout },
      ]);
    }
  };

  const SUPPORT_CATEGORIES = [
    { key: 'technical', label: tr(t.support.catTechnical, language), icon: 'construct-outline' },
    { key: 'payment',   label: tr(t.support.catPayment,   language), icon: 'card-outline'      },
    { key: 'account',   label: tr(t.support.catAccount,   language), icon: 'person-outline'    },
    { key: 'feedback',  label: tr(t.support.catFeedback,  language), icon: 'chatbubble-outline' },
    { key: 'other',     label: tr(t.support.catOther,     language), icon: 'ellipsis-horizontal-circle-outline' },
  ] as const;

  const openSupportModal = () => {
    setSupportCategory('');
    setSupportMessage('');
    setSupportEmail('');
    setSupportTicketId(null);
    setSupportSubmitting(false);
    setShowSupportModal(true);
  };

  const handleSupportSubmit = async () => {
    if (!supportCategory) {
      Alert.alert('', tr(t.support.selectCategory, language));
      return;
    }
    if (!supportMessage.trim()) {
      Alert.alert('', tr(t.support.messageRequired, language));
      return;
    }
    setSupportSubmitting(true);
    try {
      const { getApiUrl } = await import('@/lib/query-client');
      const url = new URL('/api/support', getApiUrl()).toString();
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          username: user.username,
          category: supportCategory,
          message: supportMessage.trim(),
          contactEmail: supportEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSupportTicketId(data.ticketId);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {
      Alert.alert('', language === 'ar' ? 'حدث خطأ. يرجى المحاولة مرة أخرى.' : 'Something went wrong. Please try again.');
    } finally {
      setSupportSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset, backgroundColor: Colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        <View style={styles.profileHeader}>
          <View style={styles.profileHeaderDecor1} />
          <View style={styles.profileHeaderDecor2} />
          <Pressable
            onPress={() => { setShowAvatarPicker(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            style={styles.avatarLargeWrap}
          >
            <View style={styles.avatarLarge}>
              <Text style={user.avatarEmoji ? styles.avatarLargeEmoji : styles.avatarLargeText}>
                {user.avatarEmoji || user.username.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.avatarEditBadge}>
              <Ionicons name="pencil" size={10} color="#FFF" />
            </View>
          </Pressable>
          <Text style={styles.profileName}>{user.username}</Text>
          <Text style={styles.profileMeta}>{tr(t.profile.memberSince, language)} {memberSince}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{checkins.length}</Text>
            <Text style={styles.statLabel}>{tr(t.profile.checkins, language)}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{streakData.currentStreak}</Text>
            <Text style={styles.statLabel}>{language === 'ar' ? 'الاستمرارية' : 'Current Streak'}</Text>
          </View>
        </View>

        {/* ─── MY JOURNEY STATS ─── */}
        <View style={[styles.section, { marginTop: 8 }]}>
          <View style={[styles.sectionTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Ionicons name="map-outline" size={15} color={Colors.text} />
            <Text style={styles.sectionTitle}>
              {language === 'ar' ? 'رحلتي' : 'My Journey'}
            </Text>
          </View>
          <View style={journeyStyles.grid}>
            <View style={[journeyStyles.cell, { backgroundColor: Colors.surface, borderColor: Colors.borderLight }]}>
              <View style={[journeyStyles.cellIcon, { backgroundColor: Colors.primary + '18' }]}>
                <Ionicons name="flame" size={20} color={Colors.primary} />
              </View>
              <Text style={[journeyStyles.cellValue, { color: Colors.text }]}>{streakData.longestStreak}</Text>
              <Text style={[journeyStyles.cellLabel, { color: Colors.textSecondary }]}>
                {language === 'ar' ? 'أطول استمرارية' : 'Longest Streak'}
              </Text>
            </View>
            <View style={[journeyStyles.cell, { backgroundColor: Colors.surface, borderColor: Colors.borderLight }]}>
              <View style={[journeyStyles.cellIcon, { backgroundColor: Colors.accent + '18' }]}>
                <Ionicons name="book" size={20} color={Colors.accent} />
              </View>
              <Text style={[journeyStyles.cellValue, { color: Colors.text }]}>{journalEntries.length}</Text>
              <Text style={[journeyStyles.cellLabel, { color: Colors.textSecondary }]}>
                {language === 'ar' ? 'مدخلات اليومية' : 'Journal Entries'}
              </Text>
            </View>
            <View style={[journeyStyles.cell, { backgroundColor: Colors.surface, borderColor: Colors.borderLight }]}>
              <View style={[journeyStyles.cellIcon, { backgroundColor: Colors.success + '18' }]}>
                <Ionicons name="star" size={20} color={Colors.success} />
              </View>
              <Text style={[journeyStyles.cellValue, { color: Colors.text }]}>{earnedBadges.length}</Text>
              <Text style={[journeyStyles.cellLabel, { color: Colors.textSecondary }]}>
                {language === 'ar' ? 'شارات مكتسبة' : 'Badges Earned'}
              </Text>
            </View>
            <View style={[journeyStyles.cell, { backgroundColor: Colors.surface, borderColor: Colors.borderLight }]}>
              <View style={[journeyStyles.cellIcon, { backgroundColor: Colors.secondary + '18' }]}>
                <Ionicons name="calendar" size={20} color={Colors.secondary} />
              </View>
              <Text style={[journeyStyles.cellValue, { color: Colors.text }]}>
                {Math.max(1, Math.ceil((Date.now() - user.createdAt) / 86400000))}
              </Text>
              <Text style={[journeyStyles.cellLabel, { color: Colors.textSecondary }]}>
                {language === 'ar' ? 'يوم كعضو' : 'Days as Member'}
              </Text>
            </View>
          </View>
        </View>

        {(user.subscription === 'basic' || user.subscription === 'premium') && (
          <View style={styles.section}>
            <View style={[styles.sectionTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="shield-checkmark" size={15} color={Colors.text} />
              <Text style={styles.sectionTitle}>
                {language === 'ar' ? 'تجميد الاستمرارية' : 'Streak Freeze'}
              </Text>
            </View>
            <View style={styles.freezeCard}>
              <View style={[styles.freezeRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={styles.freezeIconWrap}>
                  <Ionicons name="snow" size={22} color={Colors.sky} />
                </View>
                <View style={styles.freezeInfo}>
                  <Text style={[styles.freezeTitle, isRTL && { textAlign: 'right' }]}>
                    {language === 'ar' ? 'تجميد متاح' : 'Freeze available'}
                  </Text>
                  <Text style={[styles.freezeSubtitle, isRTL && { textAlign: 'right' }]}>
                    {language === 'ar'
                      ? `${user.streakFreezes ?? 1} تجميد / هذا الشهر — يحمي سلسلتك ليوم واحد`
                      : `${user.streakFreezes ?? 1} freeze/month — protects your streak for 1 day`}
                  </Text>
                </View>
                <View style={[styles.freezeCountBadge, { backgroundColor: Colors.skyLight + '33' }]}>
                  <Text style={styles.freezeCount}>{user.streakFreezes ?? 1}</Text>
                </View>
              </View>
              {(user.streakFreezes ?? 1) > 0 && !freezeUsed ? (
                <Pressable
                  onPress={async () => {
                    await useStreakFreeze();
                    setFreezeUsed(true);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  }}
                  style={({ pressed }) => [styles.freezeBtn, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.freezeBtnText}>
                    {language === 'ar' ? 'استخدم التجميد الآن' : 'Use freeze now'}
                  </Text>
                </Pressable>
              ) : (
                <View style={[styles.freezeBtnUsed, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                  <Text style={styles.freezeBtnUsedText}>
                    {language === 'ar' ? 'تم استخدام التجميد' : 'Freeze used'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr(t.profile.reputation, language)}</Text>
          <View style={styles.reputationCard}>
            <View style={styles.reputationHeader}>
              <Ionicons name="star" size={20} color={Colors.accent} />
              <Text style={styles.reputationScore}>{reputation[user.id] || 0}</Text>
              <Text style={styles.reputationLabel}>{tr(t.profile.helpfulTagsReceived, language)}</Text>
            </View>
            {BADGES.map((badge) => {
              const isEarned = earnedBadges.includes(badge.key);
              const badgeName = tr(t.badges[badge.key], language);
              const badgeDesc = tr(t.badges[(badge.key + 'Desc') as keyof typeof t.badges], language);
              return (
                <View key={badge.key} style={[styles.badgeRow, !isEarned && styles.badgeRowLocked]}>
                  <Text style={styles.badgeRowEmoji}>{badge.emoji}</Text>
                  <View style={styles.badgeRowInfo}>
                    <Text style={[styles.badgeRowName, !isEarned && styles.badgeRowNameLocked]}>{badgeName}</Text>
                    <Text style={styles.badgeRowDesc}>{badgeDesc}</Text>
                  </View>
                  {isEarned ? (
                    <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                  ) : (
                    <Ionicons name="lock-closed-outline" size={16} color={Colors.textTertiary} />
                  )}
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr(t.profile.subscription, language)}</Text>
          <Pressable
            onPress={() => router.push('/plans')}
            style={({ pressed }) => [styles.planCard, pressed && { opacity: 0.9 }]}
          >
            <View style={[styles.planIconWrap, { backgroundColor: tierColor + '18' }]}>
              <Ionicons name={tierIcon as any} size={24} color={tierColor} />
            </View>
            <View style={styles.planInfo}>
              <Text style={styles.planName}>{planName}</Text>
              <Text style={styles.planPrice}>{planPrice}</Text>
            </View>
            <View style={[styles.planChangeBadge, { backgroundColor: tierColor + '18' }]}>
              <Text style={[styles.planChangeText, { color: tierColor }]}>
                {subscription === 'free' ? tr(t.profile.upgradeBtn, language) : tr(t.profile.manageBtn, language)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
          </Pressable>

          <View style={styles.planFeatures}>
            {planFeatures.map((feature, idx) => (
              <View key={idx} style={styles.planFeatureRow}>
                <Ionicons name="checkmark" size={16} color={tierColor} />
                <Text style={styles.planFeatureText}>{feature}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ─── DARK MODE + SAFETY PLAN ─── */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors.text }]}>
            {language === 'ar' ? 'الإعدادات الشخصية' : 'Preferences'}
          </Text>

          <View style={[styles.settingRow, { backgroundColor: Colors.surface, borderColor: Colors.borderLight }]}>
            <View style={styles.settingLeft}>
              <Ionicons name={isDark ? 'moon' : 'sunny-outline'} size={20} color={Colors.primary} />
              <View>
                <Text style={[styles.settingLabel, { color: Colors.text }]}>
                  {language === 'ar' ? 'الوضع المظلم' : 'Dark Mode'}
                </Text>
                <Text style={[styles.settingHint, { color: Colors.textSecondary }]}>
                  {isDark
                    ? (language === 'ar' ? 'مفعّل' : 'Enabled')
                    : (language === 'ar' ? 'معطّل' : 'Disabled')}
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={() => { toggleTheme(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              trackColor={{ true: Colors.primary, false: Colors.border }}
              thumbColor="#fff"
            />
          </View>

          <Pressable
            onPress={() => router.push('/safety-plan' as any)}
            style={[styles.settingRow, { backgroundColor: Colors.surface, borderColor: Colors.borderLight }]}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.secondary} />
              <View>
                <Text style={[styles.settingLabel, { color: Colors.text }]}>
                  {language === 'ar' ? 'خطة السلامة' : 'Safety Plan'}
                </Text>
                <Text style={[styles.settingHint, { color: Colors.textSecondary }]}>
                  {safetyPlan
                    ? (language === 'ar' ? 'محفوظة ✓' : 'Saved ✓')
                    : (language === 'ar' ? 'أنشئ خطتك الشخصية' : 'Create your personal plan')}
                </Text>
              </View>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={Colors.textTertiary} />
          </Pressable>

          <Pressable
            onPress={handleDataExport}
            disabled={isExporting}
            style={[styles.settingRow, { backgroundColor: Colors.surface, borderColor: Colors.borderLight, opacity: isExporting ? 0.6 : 1 }]}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="download-outline" size={20} color={Colors.accent} />
              <View>
                <Text style={[styles.settingLabel, { color: Colors.text }]}>
                  {language === 'ar' ? 'تصدير بياناتك' : 'Export My Data'}
                </Text>
                <Text style={[styles.settingHint, { color: Colors.textSecondary }]}>
                  {language === 'ar'
                    ? 'تحقق، مذكرات، وخطة السلامة'
                    : 'Check-ins, journal & safety plan'}
                </Text>
              </View>
            </View>
            <Ionicons name={isExporting ? 'hourglass-outline' : 'share-outline'} size={16} color={Colors.textTertiary} />
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr(t.profile.notifications, language)}</Text>

          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="notifications-outline" size={20} color={Colors.text} />
              <View>
                <Text style={styles.settingLabel}>{tr(t.profile.supportNotifications, language)}</Text>
                <Text style={styles.settingHint}>{tr(t.profile.supportNotificationsHint, language)}</Text>
              </View>
            </View>
            <Switch
              value={notificationsOn}
              onValueChange={handleToggleNotifications}
              trackColor={{ true: Colors.primary, false: Colors.border }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="moon-outline" size={20} color={Colors.text} />
              <View>
                <Text style={styles.settingLabel}>{tr(t.profile.quietHours, language)}</Text>
                <Text style={styles.settingHint}>{tr(t.profile.quietHoursHint, language)}</Text>
              </View>
            </View>
            <Switch
              value={quietHoursEnabled}
              onValueChange={handleToggleQuietHours}
              trackColor={{ true: Colors.primary, false: Colors.border }}
              thumbColor="#fff"
            />
          </View>

          {quietHoursEnabled && (
            <View style={styles.quietHoursDetail}>
              <View style={styles.quietTimeRow}>
                <Text style={styles.quietTimeLabel}>{tr(t.profile.from, language)}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourScroll}>
                  {HOURS.map((h) => (
                    <Pressable
                      key={`start-${h}`}
                      onPress={() => handleQuietStart(h)}
                      style={[
                        styles.hourChip,
                        user.quietHoursStart === h && styles.hourChipActive,
                      ]}
                    >
                      <Text style={[
                        styles.hourChipText,
                        user.quietHoursStart === h && styles.hourChipTextActive,
                      ]}>{formatHour(h, language === 'ar')}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.quietTimeRow}>
                <Text style={styles.quietTimeLabel}>{tr(t.profile.until, language)}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourScroll}>
                  {HOURS.map((h) => (
                    <Pressable
                      key={`end-${h}`}
                      onPress={() => handleQuietEnd(h)}
                      style={[
                        styles.hourChip,
                        user.quietHoursEnd === h && styles.hourChipActive,
                      ]}
                    >
                      <Text style={[
                        styles.hourChipText,
                        user.quietHoursEnd === h && styles.hourChipTextActive,
                      ]}>{formatHour(h, language === 'ar')}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr(t.profile.language, language)}</Text>
          <View style={styles.langRow}>
            <Pressable
              onPress={() => handleLanguageChange('en')}
              style={[
                styles.langButton,
                language === 'en' && styles.langButtonActive,
              ]}
            >
              <Text style={[
                styles.langButtonText,
                language === 'en' && styles.langButtonTextActive,
              ]}>English</Text>
            </Pressable>
            <Pressable
              onPress={() => handleLanguageChange('ar')}
              style={[
                styles.langButton,
                language === 'ar' && styles.langButtonActive,
              ]}
            >
              <Text style={[
                styles.langButtonText,
                language === 'ar' && styles.langButtonTextActive,
              ]}>{'\u0627\u0644\u0639\u0631\u0628\u064A\u0629'}</Text>
            </Pressable>
          </View>
        </View>

        {/* Help & Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr(t.support.title, language)}</Text>
          <Pressable
            testID="contact-support-btn"
            onPress={openSupportModal}
            style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="headset-outline" size={20} color={Colors.text} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>{tr(t.support.contactUs, language)}</Text>
              <Text style={styles.menuSub}>{tr(t.support.contactUsDesc, language)}</Text>
            </View>
            <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={16} color={Colors.textTertiary} />
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{tr(t.profile.account, language)}</Text>
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="log-out-outline" size={20} color={Colors.text} />
            <Text style={styles.menuLabel}>{tr(t.profile.signOut, language)}</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
          </Pressable>

          <Pressable
            onPress={handleDeleteAccount}
            style={({ pressed }) => [styles.menuItem, styles.dangerItem, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="trash-outline" size={20} color={Colors.error} />
            <Text style={[styles.menuLabel, { color: Colors.error }]}>{tr(t.profile.deleteAccount, language)}</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={showAvatarPicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAvatarPicker(false)}
      >
        <View style={stylesExtra.avatarOverlay}>
          <View style={[stylesExtra.avatarSheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={stylesExtra.avatarSheetHandle} />
            <Text style={stylesExtra.avatarSheetTitle}>
              {language === 'ar' ? 'اختر رمزك' : 'Choose your avatar'}
            </Text>
            <Text style={stylesExtra.avatarSheetSubtitle}>
              {language === 'ar' ? 'يمثّل هويتك في المجتمع' : 'Shown next to your name in rooms'}
            </Text>
            <View style={stylesExtra.avatarGrid}>
              {AVATAR_OPTIONS.map((emoji) => (
                <Pressable
                  key={emoji}
                  onPress={async () => {
                    await setAvatar(emoji);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowAvatarPicker(false);
                  }}
                  style={({ pressed }) => [
                    stylesExtra.avatarOption,
                    user.avatarEmoji === emoji && stylesExtra.avatarOptionActive,
                    pressed && { transform: [{ scale: 1.15 }] },
                  ]}
                >
                  <Text style={stylesExtra.avatarOptionEmoji}>{emoji}</Text>
                  {user.avatarEmoji === emoji && (
                    <View style={stylesExtra.avatarOptionCheck}>
                      <Ionicons name="checkmark" size={10} color="#FFF" />
                    </View>
                  )}
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => setShowAvatarPicker(false)}
              style={stylesExtra.avatarCloseBtn}
            >
              <Text style={stylesExtra.avatarCloseBtnText}>
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Help & Support Modal */}
      <Modal
        visible={showSupportModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSupportModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={stylesSupport.overlay}>
            <View style={[stylesSupport.sheet, { paddingBottom: insets.bottom + 24 }]}>
              <View style={stylesSupport.handle} />

              {supportTicketId ? (
                /* ── Success state ── */
                <View style={stylesSupport.successWrap}>
                  <View style={stylesSupport.successIcon}>
                    <Ionicons name="checkmark-circle" size={52} color={Colors.success} />
                  </View>
                  <Text style={stylesSupport.successTitle}>{tr(t.support.successTitle, language)}</Text>
                  <Text style={stylesSupport.successBody}>{tr(t.support.successBody, language)}</Text>
                  <View style={stylesSupport.ticketRefRow}>
                    <Ionicons name="receipt-outline" size={14} color={Colors.textSecondary} />
                    <Text style={stylesSupport.ticketRefText}>
                      {tr(t.support.ticketRef, language)}: #{supportTicketId.slice(-8).toUpperCase()}
                    </Text>
                  </View>
                  <Pressable
                    testID="support-done-btn"
                    onPress={() => setShowSupportModal(false)}
                    style={stylesSupport.submitBtn}
                  >
                    <Text style={stylesSupport.submitBtnText}>{tr(t.support.successClose, language)}</Text>
                  </Pressable>
                </View>
              ) : (
                /* ── Form state ── */
                <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                  {/* Header */}
                  <View style={[stylesSupport.header, isRTL && { flexDirection: 'row-reverse' }]}>
                    <View style={stylesSupport.headerIcon}>
                      <Ionicons name="headset" size={22} color="#FFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[stylesSupport.headerTitle, isRTL && { textAlign: 'right' }]}>
                        {tr(t.support.formTitle, language)}
                      </Text>
                      <Text style={[stylesSupport.headerSub, isRTL && { textAlign: 'right' }]}>
                        {tr(t.support.formSubtitle, language)}
                      </Text>
                    </View>
                  </View>

                  {/* Category */}
                  <Text style={[stylesSupport.fieldLabel, isRTL && { textAlign: 'right' }]}>
                    {tr(t.support.categoryLabel, language)}
                  </Text>
                  {SUPPORT_CATEGORIES.map((cat) => {
                    const selected = supportCategory === cat.key;
                    return (
                      <Pressable
                        key={cat.key}
                        testID={`support-cat-${cat.key}`}
                        onPress={() => setSupportCategory(cat.key)}
                        style={[
                          stylesSupport.catRow,
                          isRTL && { flexDirection: 'row-reverse' },
                          selected && stylesSupport.catRowSelected,
                        ]}
                      >
                        <View style={[stylesSupport.catIconWrap, selected && stylesSupport.catIconWrapSelected]}>
                          <Ionicons
                            name={cat.icon as any}
                            size={18}
                            color={selected ? Colors.primary : Colors.textSecondary}
                          />
                        </View>
                        <Text style={[stylesSupport.catLabel, selected && { color: Colors.primary, fontFamily: 'Inter_600SemiBold' }]}>
                          {cat.label}
                        </Text>
                        <View style={[stylesSupport.radio, selected && stylesSupport.radioSelected]}>
                          {selected && <View style={stylesSupport.radioDot} />}
                        </View>
                      </Pressable>
                    );
                  })}

                  {/* Message */}
                  <Text style={[stylesSupport.fieldLabel, isRTL && { textAlign: 'right' }, { marginTop: 16 }]}>
                    {tr(t.support.messageLabel, language)}
                  </Text>
                  <TextInput
                    testID="support-message-input"
                    value={supportMessage}
                    onChangeText={setSupportMessage}
                    placeholder={tr(t.support.messagePlaceholder, language)}
                    placeholderTextColor={Colors.textTertiary}
                    multiline
                    textAlignVertical="top"
                    textAlign={isRTL ? 'right' : 'left'}
                    style={stylesSupport.messageInput}
                  />

                  {/* Email */}
                  <Text style={[stylesSupport.fieldLabel, isRTL && { textAlign: 'right' }, { marginTop: 16 }]}>
                    {tr(t.support.emailLabel, language)}
                  </Text>
                  <TextInput
                    testID="support-email-input"
                    value={supportEmail}
                    onChangeText={setSupportEmail}
                    placeholder={tr(t.support.emailPlaceholder, language)}
                    placeholderTextColor={Colors.textTertiary}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    textAlign={isRTL ? 'right' : 'left'}
                    style={stylesSupport.emailInput}
                  />
                  <Text style={[stylesSupport.emailNote, isRTL && { textAlign: 'right' }]}>
                    {tr(t.support.emailNote, language)}
                  </Text>

                  {/* Submit */}
                  <Pressable
                    testID="support-submit-btn"
                    onPress={handleSupportSubmit}
                    disabled={supportSubmitting}
                    style={[stylesSupport.submitBtn, supportSubmitting && { opacity: 0.6 }]}
                  >
                    <Ionicons name="send-outline" size={18} color="#FFF" />
                    <Text style={stylesSupport.submitBtnText}>
                      {supportSubmitting ? tr(t.support.submitting, language) : tr(t.support.submit, language)}
                    </Text>
                  </Pressable>

                  {/* Cancel */}
                  <Pressable
                    onPress={() => setShowSupportModal(false)}
                    style={stylesSupport.cancelBtn}
                  >
                    <Text style={stylesSupport.cancelBtnText}>{tr(t.common.cancel, language)}</Text>
                  </Pressable>
                </ScrollView>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const stylesExtra = StyleSheet.create({
  avatarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  avatarSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    alignItems: 'center',
    gap: 16,
  },
  avatarSheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: 4,
  },
  avatarSheetTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  avatarSheetSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  avatarOption: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.borderLight,
  },
  avatarOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  avatarOptionEmoji: {
    fontSize: 32,
  },
  avatarOptionCheck: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCloseBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 40,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  avatarCloseBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 24,
  },
  profileHeader: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    paddingTop: 28,
    paddingBottom: 36,
    paddingHorizontal: 20,
    marginHorizontal: -20,
    marginTop: -8,
    overflow: 'hidden',
  },
  profileHeaderDecor1: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -90,
    left: -70,
  },
  profileHeaderDecor2: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: -40,
    right: -30,
  },
  avatarLargeWrap: {
    position: 'relative',
  },
  avatarLarge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  avatarLargeText: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  avatarLargeEmoji: {
    fontSize: 38,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  profileName: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  profileMeta: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 12,
  },
  statNumber: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  section: {
    gap: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  planIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planInfo: {
    flex: 1,
    gap: 2,
  },
  planName: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  planPrice: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  planChangeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  planChangeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  planFeatures: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  planFeatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planFeatureText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    flex: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  settingHint: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    marginTop: 1,
  },
  quietHoursDetail: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  quietTimeRow: {
    gap: 6,
  },
  quietTimeLabel: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  hourScroll: {
    flexGrow: 0,
  },
  hourChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceElevated,
    marginRight: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hourChipActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  hourChipText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  hourChipTextActive: {
    color: Colors.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  reputationCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  reputationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  reputationScore: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: Colors.accent,
  },
  reputationLabel: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  badgeRowLocked: {
    opacity: 0.45,
  },
  badgeRowEmoji: {
    fontSize: 22,
    width: 32,
    textAlign: 'center',
  },
  badgeRowInfo: {
    flex: 1,
    gap: 1,
  },
  badgeRowName: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  badgeRowNameLocked: {
    color: Colors.textSecondary,
  },
  badgeRowDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  dangerItem: {
    backgroundColor: Colors.error + '08',
  },
  menuLabel: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  menuSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    marginTop: 1,
  },
  langRow: {
    flexDirection: 'row',
    gap: 12,
  },
  langButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  langButtonActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  langButtonText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
  },
  langButtonTextActive: {
    color: Colors.primary,
  },
  freezeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: '#1A1010',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  freezeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  freezeIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.skyLight + '22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freezeInfo: {
    flex: 1,
    gap: 2,
  },
  freezeTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  freezeSubtitle: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  freezeCountBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freezeCount: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.sky,
  },
  freezeBtn: {
    backgroundColor: Colors.sky,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  freezeBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  freezeBtnUsed: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  freezeBtnUsedText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
});

const stylesSupport = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    maxHeight: '90%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  headerSub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  catRowSelected: {
    borderColor: Colors.primary + '50',
    backgroundColor: Colors.primary + '08',
  },
  catIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catIconWrapSelected: {
    backgroundColor: Colors.primary + '18',
  },
  catLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: Colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  messageInput: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    minHeight: 100,
  },
  emailInput: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
  },
  emailNote: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    marginTop: 6,
    marginBottom: 4,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 20,
  },
  submitBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 6,
  },
  cancelBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  successWrap: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 10,
    gap: 10,
  },
  successIcon: {
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    textAlign: 'center',
  },
  successBody: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  ticketRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 4,
  },
  ticketRefText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
});
