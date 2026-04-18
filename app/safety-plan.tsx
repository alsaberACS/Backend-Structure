import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, Pressable, TextInput, StyleSheet, ScrollView, Platform, Alert, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/lib/i18n';
import { useColors } from '@/hooks/useColors';
import { useTheme } from '@/contexts/ThemeContext';

const DEFAULT_GROUNDING = [
  { en: '4-7-8 breathing: inhale 4s, hold 7s, exhale 8s', ar: 'تنفس ٤-٧-٨: شهيق ٤ ثوانٍ، احتباس ٧، زفير ٨' },
  { en: '5-4-3-2-1 grounding: name 5 things you see', ar: 'تأريض ٥-٤-٣-٢-١: سمِّ ٥ أشياء تراها' },
  { en: 'Hold ice cubes or splash cold water on your face', ar: 'أمسك مكعبات الثلج أو رشّ الماء البارد على وجهك' },
  { en: 'Go for a short walk outdoors', ar: 'اخرج لنزهة قصيرة في الهواء الطلق' },
  { en: 'Listen to a calming song or playlist', ar: 'استمع إلى أغنية أو قائمة تشغيل هادئة' },
];

export default function SafetyPlanScreen() {
  const insets = useSafeAreaInsets();
  const Colors = useColors();
  const { isDark } = useTheme();
  const { language, isRTL } = useLanguage();
  const { safetyPlan, saveSafetyPlan } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const rtlText = isRTL ? { textAlign: 'right' as const } : {};

  const [contacts, setContacts] = useState<{ name: string; phone: string }[]>(
    safetyPlan?.crisisContacts || [{ name: '', phone: '' }]
  );
  const [groundingEnabled, setGroundingEnabled] = useState<boolean[]>(() => {
    if (!safetyPlan) return DEFAULT_GROUNDING.map(() => false);
    return DEFAULT_GROUNDING.map((g) =>
      safetyPlan.groundingSteps.includes(language === 'ar' ? g.ar : g.en)
    );
  });
  const [reasons, setReasons] = useState<string[]>(
    safetyPlan?.reasonsToStay.length ? safetyPlan.reasonsToStay : ['', '']
  );
  const [isSaved, setIsSaved] = useState(false);

  const styles = useMemo(() => makeStyles(Colors, isDark), [Colors, isDark]);

  const handleSave = async () => {
    const activeGrounding = DEFAULT_GROUNDING
      .filter((_, i) => groundingEnabled[i])
      .map((g) => language === 'ar' ? g.ar : g.en);

    await saveSafetyPlan({
      crisisContacts: contacts.filter((c) => c.name.trim() || c.phone.trim()),
      groundingSteps: activeGrounding,
      reasonsToStay: reasons.filter((r) => r.trim()),
    });

    setIsSaved(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const addContact = () => {
    setContacts((prev) => [...prev, { name: '', phone: '' }]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const removeContact = (i: number) => {
    setContacts((prev) => prev.filter((_, idx) => idx !== i));
  };

  const callContact = (phone: string) => {
    if (phone && Platform.OS !== 'web') {
      Linking.openURL(`tel:${phone}`);
    }
  };

  const addReason = () => {
    setReasons((prev) => [...prev, '']);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, Colors.primary + 'AA']}
        style={[styles.header, { paddingTop: insets.top + webTopInset + 4 }]}
      >
        <View style={[styles.headerRow, isRTL && { flexDirection: 'row-reverse' }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color="rgba(255,255,255,0.85)" />
          </Pressable>
          <Text style={styles.headerTitle}>
            {language === 'ar' ? 'خطة السلامة' : 'My Safety Plan'}
          </Text>
          <Pressable
            onPress={handleSave}
            style={[styles.saveHeaderBtn, isSaved && { backgroundColor: Colors.success }]}
          >
            <Ionicons name={isSaved ? 'checkmark' : 'save-outline'} size={16} color="#FFF" />
            <Text style={styles.saveHeaderBtnText}>
              {isSaved
                ? (language === 'ar' ? 'تم الحفظ' : 'Saved!')
                : (language === 'ar' ? 'حفظ' : 'Save')}
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.headerSub, isRTL && { textAlign: 'right' }]}>
          {language === 'ar'
            ? 'خطة شخصية للأوقات الصعبة. محفوظة على جهازك فقط.'
            : 'A personal plan for hard moments. Stored on your device only.'}
        </Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.crisisBanner}>
          <Ionicons name="alert-circle" size={18} color={Colors.error} />
          <Text style={[styles.crisisBannerText, rtlText]}>
            {language === 'ar'
              ? 'في أزمة؟ تواصل مع شخص موثوق أو اتصل بخدمات الطوارئ المحلية في بلدك'
              : 'In crisis? Reach out to a trusted person or contact your local emergency services'}
          </Text>
        </View>

        <Text style={[styles.sectionTitle, rtlText]}>
          {language === 'ar' ? '١. جهات الاتصال في الأزمات' : '1. Crisis Contacts'}
        </Text>
        <Text style={[styles.sectionHint, rtlText]}>
          {language === 'ar'
            ? 'أشخاص يمكنك الاتصال بهم عندما تحتاج إلى دعم'
            : 'People you can call when you need support'}
        </Text>

        {contacts.map((contact, i) => (
          <View key={i} style={styles.contactCard}>
            <View style={[styles.contactRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <TextInput
                style={[styles.contactInput, { flex: 1.4 }, rtlText]}
                value={contact.name}
                onChangeText={(v) => setContacts((prev) => prev.map((c, idx) => idx === i ? { ...c, name: v } : c))}
                placeholder={language === 'ar' ? 'الاسم' : 'Name'}
                placeholderTextColor={Colors.textTertiary}
              />
              <TextInput
                style={[styles.contactInput, { flex: 1 }, rtlText]}
                value={contact.phone}
                onChangeText={(v) => setContacts((prev) => prev.map((c, idx) => idx === i ? { ...c, phone: v } : c))}
                placeholder={language === 'ar' ? 'رقم الهاتف' : 'Phone'}
                placeholderTextColor={Colors.textTertiary}
                keyboardType="phone-pad"
              />
              {contact.phone ? (
                <Pressable onPress={() => callContact(contact.phone)} style={styles.callBtn} hitSlop={8}>
                  <Ionicons name="call" size={18} color={Colors.secondary} />
                </Pressable>
              ) : (
                <Pressable onPress={() => removeContact(i)} style={styles.removeBtn} hitSlop={8}>
                  <Ionicons name="trash-outline" size={16} color={Colors.error} />
                </Pressable>
              )}
            </View>
          </View>
        ))}

        <Pressable onPress={addContact} style={styles.addBtn}>
          <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
          <Text style={styles.addBtnText}>
            {language === 'ar' ? 'إضافة جهة اتصال' : 'Add Contact'}
          </Text>
        </Pressable>

        <Text style={[styles.sectionTitle, rtlText, { marginTop: 24 }]}>
          {language === 'ar' ? '٢. خطوات التعامل مع الأزمة' : '2. Coping Strategies'}
        </Text>
        <Text style={[styles.sectionHint, rtlText]}>
          {language === 'ar' ? 'اختر ما يساعدك' : 'Select what works for you'}
        </Text>

        {DEFAULT_GROUNDING.map((step, i) => (
          <Pressable
            key={i}
            onPress={() => {
              setGroundingEnabled((prev) => prev.map((v, idx) => idx === i ? !v : v));
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={[styles.groundingItem, isRTL && { flexDirection: 'row-reverse' }]}
          >
            <View style={[styles.checkbox, groundingEnabled[i] && { backgroundColor: Colors.secondary, borderColor: Colors.secondary }]}>
              {groundingEnabled[i] && <Ionicons name="checkmark" size={14} color="#FFF" />}
            </View>
            <Text style={[styles.groundingText, rtlText, { flex: 1 }]}>
              {language === 'ar' ? step.ar : step.en}
            </Text>
          </Pressable>
        ))}

        <Text style={[styles.sectionTitle, rtlText, { marginTop: 24 }]}>
          {language === 'ar' ? '٣. أسباب للاستمرار' : '3. Reasons to Stay'}
        </Text>
        <Text style={[styles.sectionHint, rtlText]}>
          {language === 'ar'
            ? 'اكتب ما يجعل حياتك تستحق المعاناة'
            : 'Write what makes your life worth living'}
        </Text>

        {reasons.map((reason, i) => (
          <View key={i} style={[styles.reasonRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.reasonNumber}>{i + 1}.</Text>
            <TextInput
              style={[styles.reasonInput, rtlText]}
              value={reason}
              onChangeText={(v) => setReasons((prev) => prev.map((r, idx) => idx === i ? v : r))}
              placeholder={language === 'ar' ? 'سبب مهم لك...' : 'Something important to you...'}
              placeholderTextColor={Colors.textTertiary}
              multiline
            />
          </View>
        ))}

        <Pressable onPress={addReason} style={styles.addBtn}>
          <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
          <Text style={styles.addBtnText}>
            {language === 'ar' ? 'إضافة سبب' : 'Add Reason'}
          </Text>
        </Pressable>

        <Pressable onPress={handleSave} style={[styles.saveBtn, isSaved && { backgroundColor: Colors.success }]}>
          <Ionicons name={isSaved ? 'checkmark-circle' : 'save'} size={20} color="#FFF" />
          <Text style={styles.saveBtnText}>
            {isSaved
              ? (language === 'ar' ? 'تم الحفظ ✓' : 'Saved ✓')
              : (language === 'ar' ? 'حفظ خطة السلامة' : 'Save Safety Plan')}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function makeStyles(Colors: ReturnType<typeof useColors>, isDark: boolean) {
  return StyleSheet.create({
    container: { flex: 1 },
    header: { paddingHorizontal: 20, paddingBottom: 16 },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    backBtn: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: 20,
      fontFamily: 'Inter_700Bold',
      color: '#FFF',
      letterSpacing: -0.3,
    },
    saveHeaderBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    saveHeaderBtnText: {
      fontSize: 13,
      fontFamily: 'Inter_600SemiBold',
      color: '#FFF',
    },
    headerSub: {
      fontSize: 12,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.6)',
      marginTop: 6,
    },
    scroll: { padding: 16, gap: 10 },
    crisisBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: Colors.error + '12',
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: Colors.error + '22',
      marginBottom: 8,
    },
    crisisBannerText: {
      flex: 1,
      fontSize: 13,
      fontFamily: 'Inter_500Medium',
      color: Colors.error,
      lineHeight: 18,
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: 'Inter_700Bold',
      color: Colors.text,
      marginBottom: 2,
      marginTop: 4,
    },
    sectionHint: {
      fontSize: 13,
      fontFamily: 'Inter_400Regular',
      color: Colors.textSecondary,
      marginBottom: 10,
    },
    contactCard: {
      backgroundColor: Colors.surface,
      borderRadius: 14,
      padding: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    contactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    contactInput: {
      backgroundColor: Colors.surfaceElevated,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
      color: Colors.text,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    callBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: Colors.secondary + '18',
      alignItems: 'center',
      justifyContent: 'center',
    },
    removeBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: Colors.error + '12',
      alignItems: 'center',
      justifyContent: 'center',
    },
    addBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 10,
    },
    addBtnText: {
      fontSize: 14,
      fontFamily: 'Inter_500Medium',
      color: Colors.primary,
    },
    groundingItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: Colors.surface,
      borderRadius: 12,
      padding: 14,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: Colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    groundingText: {
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
      color: Colors.text,
      lineHeight: 20,
    },
    reasonRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: Colors.surface,
      borderRadius: 12,
      padding: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    reasonNumber: {
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
      color: Colors.primary,
      marginTop: 3,
      minWidth: 22,
    },
    reasonInput: {
      flex: 1,
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
      color: Colors.text,
      minHeight: 44,
      lineHeight: 22,
    },
    saveBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      backgroundColor: Colors.primary,
      borderRadius: 18,
      paddingVertical: 18,
      marginTop: 16,
      shadowColor: Colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
    },
    saveBtnText: {
      fontSize: 16,
      fontFamily: 'Inter_600SemiBold',
      color: '#FFF',
    },
  });
}
