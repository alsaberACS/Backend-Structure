import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View, Text, Pressable, StyleSheet, Animated, ScrollView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useLanguage } from '@/lib/i18n';
import { useColors } from '@/hooks/useColors';
import { useTheme } from '@/contexts/ThemeContext';
import { MEDITATION_SESSIONS, MOODS, MoodType } from '@/lib/types';

type Session = typeof MEDITATION_SESSIONS[number];
type Step = Session['steps'][number];

export default function MeditateScreen() {
  const insets = useSafeAreaInsets();
  const Colors = useColors();
  const { isDark } = useTheme();
  const { language, isRTL } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const [preMood, setPreMood] = useState<MoodType | null>(null);
  const [postMood, setPostMood] = useState<MoodType | null>(null);
  const [showTransformation, setShowTransformation] = useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const totalDurationRef = useRef(0);
  const elapsedRef = useRef(0);

  const styles = useMemo(() => makeStyles(Colors, isDark), [Colors, isDark]);

  useEffect(() => {
    return () => stopAll();
  }, []);

  function stopAll() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timerRef.current = null;
    timeoutRef.current = null;
  }

  function getTotalDuration(session: Session): number {
    return session.steps.reduce((s, step) => s + step.durationS, 0);
  }

  function runStep(session: Session, index: number, elapsed: number) {
    if (index >= session.steps.length) {
      setIsDone(true);
      setIsRunning(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }

    const step = session.steps[index];
    setStepIndex(index);
    setSecondsLeft(step.durationS);
    elapsedRef.current = elapsed;

    Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    });

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (timerRef.current) clearInterval(timerRef.current);
    let secs = step.durationS;
    timerRef.current = setInterval(() => {
      secs -= 1;
      elapsedRef.current += 1;
      setSecondsLeft(secs);

      const progress = elapsedRef.current / totalDurationRef.current;
      Animated.timing(progressAnim, {
        toValue: progress,
        duration: 1000,
        useNativeDriver: false,
      }).start();

      if (secs <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
      }
    }, 1000);

    timeoutRef.current = setTimeout(() => {
      runStep(session, index + 1, elapsedRef.current);
    }, step.durationS * 1000);
  }

  const handleStart = () => {
    if (!selectedSession) return;
    stopAll();
    setIsDone(false);
    setIsRunning(true);
    setPostMood(null);
    setShowTransformation(false);
    setStepIndex(0);
    elapsedRef.current = 0;
    totalDurationRef.current = getTotalDuration(selectedSession);
    progressAnim.setValue(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    runStep(selectedSession, 0, 0);
  };

  const handleStop = () => {
    stopAll();
    setIsRunning(false);
    setIsDone(false);
    setPostMood(null);
    setShowTransformation(false);
    progressAnim.setValue(0);
  };

  const handleSelectPostMood = (mood: MoodType) => {
    setPostMood(mood);
    setShowTransformation(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleBack = () => {
    if (isRunning) handleStop();
    if (selectedSession) {
      setSelectedSession(null);
    } else {
      router.back();
    }
  };

  const currentStep: Step | undefined = selectedSession?.steps[stepIndex];
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  if (!selectedSession) {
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
              {language === 'ar' ? 'التأمل الموجّه' : 'Guided Meditation'}
            </Text>
            <View style={{ width: 40 }} />
          </View>
          <Text style={[styles.headerSub, isRTL && { textAlign: 'right' }]}>
            {language === 'ar' ? 'اختر جلسة لتبدأ' : 'Choose a session to begin'}
          </Text>
        </LinearGradient>

        <ScrollView
          contentContainerStyle={[
            styles.sessionList,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) + 20 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {MEDITATION_SESSIONS.map((session) => (
            <Pressable
              key={session.key}
              onPress={() => {
                setSelectedSession(session as unknown as Session);
                setIsDone(false);
                setStepIndex(0);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={({ pressed }) => [styles.sessionCard, pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] }]}
            >
              <View style={[styles.sessionIconWrap, { backgroundColor: session.color + '18' }]}>
                <Ionicons name={session.icon as any} size={28} color={session.color} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.sessionName, isRTL && { textAlign: 'right' }]}>
                  {language === 'ar' ? session.nameAr : session.nameEn}
                </Text>
                <Text style={[styles.sessionDesc, isRTL && { textAlign: 'right' }]} numberOfLines={2}>
                  {language === 'ar' ? session.descAr : session.descEn}
                </Text>
                <View style={[styles.sessionMeta, isRTL && { flexDirection: 'row-reverse' }]}>
                  <Ionicons name="time-outline" size={12} color={Colors.textTertiary} />
                  <Text style={styles.sessionMetaText}>
                    {language === 'ar' ? `${session.durationMin} دقائق` : `${session.durationMin} min`}
                  </Text>
                  <Text style={styles.sessionMetaDot}>·</Text>
                  <Text style={styles.sessionMetaText}>
                    {language === 'ar' ? `${session.steps.length} خطوات` : `${session.steps.length} steps`}
                  </Text>
                </View>
              </View>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={Colors.textTertiary} />
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.hero }]}>
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, selectedSession.color + '44']}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.sessionHeader, { paddingTop: insets.top + webTopInset + 4 }]}>
        <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={12}>
          <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color="rgba(255,255,255,0.85)" />
        </Pressable>
        <Text style={styles.sessionHeaderTitle}>
          {language === 'ar' ? selectedSession.nameAr : selectedSession.nameEn}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.progressBarWrap}>
        <Animated.View
          style={[styles.progressBar, { width: progressWidth, backgroundColor: selectedSession.color }]}
        />
      </View>

      <View style={styles.sessionBody}>
        {!isRunning && !isDone && (
          <View style={styles.readyState}>
            <View style={[styles.sessionBigIcon, { backgroundColor: selectedSession.color + '22' }]}>
              <Ionicons name={selectedSession.icon as any} size={52} color={selectedSession.color} />
            </View>
            <Text style={[styles.readyTitle, isRTL && { textAlign: 'right' }]}>
              {language === 'ar' ? selectedSession.nameAr : selectedSession.nameEn}
            </Text>
            <Text style={[styles.readyDesc, isRTL && { textAlign: 'right' }]}>
              {language === 'ar' ? selectedSession.descAr : selectedSession.descEn}
            </Text>
            <View style={[styles.readyMeta, isRTL && { flexDirection: 'row-reverse' }]}>
              <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.5)" />
              <Text style={styles.readyMetaText}>
                {language === 'ar'
                  ? `${selectedSession.durationMin} دقائق · ${selectedSession.steps.length} خطوات`
                  : `${selectedSession.durationMin} min · ${selectedSession.steps.length} steps`}
              </Text>
            </View>
            <View style={styles.preMoodSection}>
              <Text style={styles.preMoodLabel}>
                {language === 'ar' ? 'كيف تشعر الآن؟' : 'How are you feeling right now?'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moodRow}>
                {MOODS.map((mood) => (
                  <Pressable
                    key={mood.key}
                    onPress={() => { setPreMood(mood.key); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                    style={[
                      styles.moodChip,
                      preMood === mood.key && { backgroundColor: mood.color + '33', borderColor: mood.color },
                    ]}
                  >
                    <Text style={styles.moodChipEmoji}>{mood.emoji}</Text>
                    <Text style={[styles.moodChipLabel, preMood === mood.key && { color: mood.color }]}>
                      {language === 'ar' ? mood.labelAr : mood.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        )}

        {isRunning && currentStep && (
          <Animated.View style={[styles.stepContainer, { opacity: fadeAnim }]}>
            <View style={styles.stepCounter}>
              <Text style={styles.stepCounterText}>
                {language === 'ar'
                  ? `${selectedSession.steps.length - stepIndex} متبقية`
                  : `Step ${stepIndex + 1} of ${selectedSession.steps.length}`}
              </Text>
            </View>
            <View style={[styles.timerRing, { borderColor: selectedSession.color }]}>
              <Text style={styles.timerNumber}>{secondsLeft}</Text>
              <Text style={styles.timerLabel}>{language === 'ar' ? 'ثانية' : 'sec'}</Text>
            </View>
            <Text style={[styles.stepText, isRTL && { textAlign: 'right' }]}>
              {language === 'ar' ? currentStep.ar : currentStep.en}
            </Text>
          </Animated.View>
        )}

        {isDone && !showTransformation && (
          <View style={styles.doneState}>
            <Text style={styles.doneEmoji}>🌟</Text>
            <Text style={styles.doneTitle}>
              {language === 'ar' ? 'أتممت الجلسة' : 'Session Complete'}
            </Text>
            <Text style={[styles.postMoodPrompt, isRTL && { textAlign: 'right' }]}>
              {language === 'ar' ? 'كيف تشعر الآن؟' : 'How do you feel now?'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moodRow}>
              {MOODS.map((mood) => (
                <Pressable
                  key={mood.key}
                  onPress={() => handleSelectPostMood(mood.key)}
                  style={[styles.moodChip]}
                >
                  <Text style={styles.moodChipEmoji}>{mood.emoji}</Text>
                  <Text style={styles.moodChipLabel}>
                    {language === 'ar' ? mood.labelAr : mood.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {isDone && showTransformation && preMood && postMood && (() => {
          const pre = MOODS.find(m => m.key === preMood);
          const post = MOODS.find(m => m.key === postMood);
          return pre && post ? (
            <View style={styles.doneState}>
              <Text style={styles.doneEmoji}>🌟</Text>
              <Text style={styles.doneTitle}>
                {language === 'ar' ? 'أتممت الجلسة' : 'Session Complete'}
              </Text>
              <View style={styles.transformCard}>
                <View style={styles.transformRow}>
                  <View style={styles.transformBubble}>
                    <Text style={styles.transformEmoji}>{pre.emoji}</Text>
                    <Text style={styles.transformLabel}>{language === 'ar' ? pre.labelAr : pre.label}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.35)" />
                  <View style={styles.transformBubble}>
                    <Text style={styles.transformEmoji}>{post.emoji}</Text>
                    <Text style={[styles.transformLabel, { color: post.color }]}>
                      {language === 'ar' ? post.labelAr : post.label}
                    </Text>
                  </View>
                </View>
                <Text style={styles.transformMsg}>
                  {language === 'ar'
                    ? `انتقلت من ${pre.labelAr} إلى ${post.labelAr}. عمل رائع.`
                    : `You shifted from ${pre.label} to ${post.label}. Great work.`}
                </Text>
              </View>
            </View>
          ) : null;
        })()}

        {isDone && showTransformation && (!preMood || !postMood) && (
          <View style={styles.doneState}>
            <Text style={styles.doneEmoji}>🌟</Text>
            <Text style={styles.doneTitle}>
              {language === 'ar' ? 'أتممت الجلسة' : 'Session Complete'}
            </Text>
            <Text style={[styles.doneDesc, isRTL && { textAlign: 'right' }]}>
              {language === 'ar'
                ? 'خذ لحظة لتلاحظ كيف تشعر الآن.'
                : 'Take a moment to notice how you feel.'}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.controls, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}>
        {!isRunning ? (
          <Pressable
            onPress={isDone ? () => { setIsDone(false); setPostMood(null); setShowTransformation(false); progressAnim.setValue(0); } : handleStart}
            style={({ pressed }) => [
              styles.startBtn,
              { backgroundColor: selectedSession.color },
              pressed && { opacity: 0.88 },
            ]}
          >
            <Ionicons name={isDone ? 'refresh' : 'play'} size={20} color="#FFF" />
            <Text style={styles.startBtnText}>
              {isDone
                ? (language === 'ar' ? 'مرة أخرى' : 'Again')
                : (language === 'ar' ? 'ابدأ الجلسة' : 'Begin Session')}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleStop}
            style={({ pressed }) => [styles.stopBtn, pressed && { opacity: 0.88 }]}
          >
            <Ionicons name="stop" size={18} color="rgba(255,255,255,0.85)" />
            <Text style={styles.stopBtnText}>{language === 'ar' ? 'إيقاف' : 'End Session'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function makeStyles(Colors: ReturnType<typeof useColors>, isDark: boolean) {
  return StyleSheet.create({
    container: { flex: 1 },
    header: {
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerTitle: {
      fontSize: 22,
      fontFamily: 'Inter_700Bold',
      color: '#FFF',
      letterSpacing: -0.3,
    },
    headerSub: {
      fontSize: 13,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.6)',
      marginTop: 4,
    },
    backBtn: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sessionList: { padding: 16, gap: 12 },
    sessionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: Colors.surface,
      borderRadius: 18,
      padding: 16,
      shadowColor: isDark ? '#000' : Colors.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.3 : 0.06,
      shadowRadius: 8,
      elevation: 2,
      borderWidth: 1,
      borderColor: Colors.borderLight,
    },
    sessionIconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sessionName: {
      fontSize: 16,
      fontFamily: 'Inter_600SemiBold',
      color: Colors.text,
    },
    sessionDesc: {
      fontSize: 13,
      fontFamily: 'Inter_400Regular',
      color: Colors.textSecondary,
      lineHeight: 18,
    },
    sessionMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 2,
    },
    sessionMetaText: {
      fontSize: 11,
      fontFamily: 'Inter_400Regular',
      color: Colors.textTertiary,
    },
    sessionMetaDot: {
      fontSize: 11,
      color: Colors.textTertiary,
    },
    sessionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingBottom: 8,
    },
    sessionHeaderTitle: {
      fontSize: 17,
      fontFamily: 'Inter_600SemiBold',
      color: 'rgba(255,255,255,0.9)',
    },
    progressBarWrap: {
      height: 3,
      backgroundColor: 'rgba(255,255,255,0.12)',
      marginHorizontal: 20,
      borderRadius: 2,
    },
    progressBar: {
      height: 3,
      borderRadius: 2,
    },
    sessionBody: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
    },
    readyState: { alignItems: 'center', gap: 16 },
    sessionBigIcon: {
      width: 100,
      height: 100,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
    },
    readyTitle: {
      fontSize: 26,
      fontFamily: 'Inter_700Bold',
      color: 'rgba(255,255,255,0.95)',
      textAlign: 'center',
    },
    readyDesc: {
      fontSize: 15,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.65)',
      textAlign: 'center',
      lineHeight: 22,
    },
    readyMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 4,
    },
    readyMetaText: {
      fontSize: 13,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.5)',
    },
    stepContainer: { alignItems: 'center', gap: 24 },
    stepCounter: {
      backgroundColor: 'rgba(255,255,255,0.1)',
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 6,
    },
    stepCounterText: {
      fontSize: 12,
      fontFamily: 'Inter_500Medium',
      color: 'rgba(255,255,255,0.6)',
    },
    timerRing: {
      width: 140,
      height: 140,
      borderRadius: 70,
      borderWidth: 3,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      backgroundColor: 'rgba(255,255,255,0.06)',
    },
    timerNumber: {
      fontSize: 48,
      fontFamily: 'Inter_700Bold',
      color: '#FFF',
      letterSpacing: -2,
    },
    timerLabel: {
      fontSize: 12,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.55)',
    },
    stepText: {
      fontSize: 16,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.85)',
      textAlign: 'center',
      lineHeight: 26,
    },
    doneState: { alignItems: 'center', gap: 14, width: '100%' },
    doneEmoji: { fontSize: 56 },
    doneTitle: {
      fontSize: 26,
      fontFamily: 'Inter_700Bold',
      color: 'rgba(255,255,255,0.95)',
    },
    doneDesc: {
      fontSize: 15,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.65)',
      textAlign: 'center',
      lineHeight: 22,
    },
    postMoodPrompt: {
      fontSize: 15,
      fontFamily: 'Inter_500Medium',
      color: 'rgba(255,255,255,0.7)',
      marginTop: 4,
    },
    preMoodSection: {
      width: '100%',
      alignItems: 'center',
      marginTop: 16,
      gap: 10,
    },
    preMoodLabel: {
      fontSize: 13,
      fontFamily: 'Inter_500Medium',
      color: 'rgba(255,255,255,0.5)',
    },
    moodRow: {
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 4,
    },
    moodChip: {
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)',
      minWidth: 52,
    },
    moodChipEmoji: { fontSize: 22 },
    moodChipLabel: {
      fontSize: 10,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.5)',
      textAlign: 'center',
    },
    transformCard: {
      width: '100%',
      padding: 16,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.08)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.12)',
      alignItems: 'center',
      gap: 12,
    },
    transformRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    transformBubble: { alignItems: 'center', gap: 4 },
    transformEmoji: { fontSize: 30 },
    transformLabel: {
      fontSize: 11,
      fontFamily: 'Inter_500Medium',
      color: 'rgba(255,255,255,0.55)',
    },
    transformMsg: {
      fontSize: 13,
      fontFamily: 'Inter_400Regular',
      color: 'rgba(255,255,255,0.6)',
      textAlign: 'center',
      lineHeight: 18,
    },
    controls: {
      paddingHorizontal: 28,
      paddingTop: 8,
    },
    startBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      borderRadius: 18,
      paddingVertical: 18,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 4,
    },
    startBtnText: {
      fontSize: 17,
      fontFamily: 'Inter_600SemiBold',
      color: '#FFF',
    },
    stopBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 18,
      paddingVertical: 16,
      backgroundColor: 'rgba(255,255,255,0.08)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.14)',
    },
    stopBtnText: {
      fontSize: 15,
      fontFamily: 'Inter_500Medium',
      color: 'rgba(255,255,255,0.75)',
    },
  });
}
