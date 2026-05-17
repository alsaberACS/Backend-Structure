import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, Pressable, StyleSheet, Animated, Platform, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import { useLanguage } from '@/lib/i18n';
import { MOODS, MoodType } from '@/lib/types';

type Phase = 'idle' | 'inhale' | 'hold' | 'exhale' | 'done';

const TECHNIQUES = [
  {
    key: '4-7-8',
    nameEn: '4-7-8 Breathing',
    nameAr: 'تنفس ٤-٧-٨',
    descEn: 'Calms the nervous system. Great for anxiety and before sleep.',
    descAr: 'يهدئ الجهاز العصبي. مثالي للقلق وقبل النوم.',
    phases: [
      { phase: 'inhale' as Phase, durationMs: 4000, labelEn: 'Breathe in', labelAr: 'تنفس للداخل' },
      { phase: 'hold' as Phase, durationMs: 7000, labelEn: 'Hold', labelAr: 'احتفظ' },
      { phase: 'exhale' as Phase, durationMs: 8000, labelEn: 'Breathe out', labelAr: 'تنفس للخارج' },
    ],
    cycles: 4,
    color: Colors.sky,
  },
  {
    key: 'box',
    nameEn: 'Box Breathing',
    nameAr: 'التنفس المربع',
    descEn: 'Used by Navy SEALs for focus and calm under stress.',
    descAr: 'يُستخدم لتحقيق التركيز والهدوء تحت الضغط.',
    phases: [
      { phase: 'inhale' as Phase, durationMs: 4000, labelEn: 'Breathe in', labelAr: 'تنفس للداخل' },
      { phase: 'hold' as Phase, durationMs: 4000, labelEn: 'Hold', labelAr: 'احتفظ' },
      { phase: 'exhale' as Phase, durationMs: 4000, labelEn: 'Breathe out', labelAr: 'تنفس للخارج' },
      { phase: 'hold' as Phase, durationMs: 4000, labelEn: 'Hold', labelAr: 'احتفظ' },
    ],
    cycles: 4,
    color: Colors.secondary,
  },
  {
    key: '5-5',
    nameEn: 'Calm Breathing',
    nameAr: 'التنفس الهادئ',
    descEn: 'Simple and effective. Reduces heart rate and tension.',
    descAr: 'بسيط وفعّال. يخفض معدل ضربات القلب والتوتر.',
    phases: [
      { phase: 'inhale' as Phase, durationMs: 5000, labelEn: 'Breathe in', labelAr: 'تنفس للداخل' },
      { phase: 'exhale' as Phase, durationMs: 5000, labelEn: 'Breathe out', labelAr: 'تنفس للخارج' },
    ],
    cycles: 5,
    color: Colors.primary,
  },
];

export default function BreatheScreen() {
  const Colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, isRTL } = useLanguage();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [selectedTechnique, setSelectedTechnique] = useState(TECHNIQUES[0]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [phaseLabel, setPhaseLabel] = useState('');
  const [cyclesRemaining, setCyclesRemaining] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [preMood, setPreMood] = useState<MoodType | null>(null);
  const [postMood, setPostMood] = useState<MoodType | null>(null);
  const [showTransformation, setShowTransformation] = useState(false);

  const circleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const currentAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cycleRef = useRef(0);
  const phaseIndexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    Animated.timing(opacityAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
    return () => stopSession();
  }, []);

  function stopSession() {
    if (currentAnimRef.current) {
      currentAnimRef.current.stop();
      currentAnimRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function startCountdown(ms: number) {
    if (timerRef.current) clearInterval(timerRef.current);
    setSecondsLeft(Math.ceil(ms / 1000));
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }

  function runPhase(technique: typeof TECHNIQUES[0], phaseIndex: number, cycle: number) {
    if (cycle >= technique.cycles) {
      setPhase('done');
      setIsRunning(false);
      setPhaseLabel(language === 'ar' ? 'أحسنت! 🌟' : 'Well done! 🌟');
      circleAnim.stopAnimation();
      Animated.timing(circleAnim, {
        toValue: 0.5,
        duration: 1500,
        useNativeDriver: false,
      }).start();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }

    const currentPhase = technique.phases[phaseIndex % technique.phases.length];
    setPhase(currentPhase.phase);
    setPhaseLabel(language === 'ar' ? currentPhase.labelAr : currentPhase.labelEn);
    setCyclesRemaining(technique.cycles - cycle);
    startCountdown(currentPhase.durationMs);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const targetScale = currentPhase.phase === 'inhale' ? 1.0
      : currentPhase.phase === 'exhale' ? 0.3
      : circleAnim._value;

    const anim = Animated.timing(circleAnim, {
      toValue: targetScale,
      duration: currentPhase.durationMs,
      useNativeDriver: false,
    });

    currentAnimRef.current = anim;
    anim.start(() => {
      const nextIndex = (phaseIndex + 1) % technique.phases.length;
      const nextCycle = nextIndex === 0 ? cycle + 1 : cycle;
      timeoutRef.current = setTimeout(() => {
        runPhase(technique, nextIndex, nextCycle);
      }, 100);
    });
  }

  const handleStart = () => {
    stopSession();
    setIsRunning(true);
    setPhase('inhale');
    setPostMood(null);
    setShowTransformation(false);
    cycleRef.current = 0;
    phaseIndexRef.current = 0;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    runPhase(selectedTechnique, 0, 0);
  };

  const handleStop = () => {
    stopSession();
    setIsRunning(false);
    setPhase('idle');
    setPhaseLabel('');
    setSecondsLeft(0);
    setPostMood(null);
    setShowTransformation(false);
    Animated.timing(circleAnim, {
      toValue: 0.5,
      duration: 800,
      useNativeDriver: false,
    }).start();
  };

  const handleSelectTechnique = (technique: typeof TECHNIQUES[0]) => {
    if (isRunning) handleStop();
    setSelectedTechnique(technique);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSelectPreMood = (mood: MoodType) => {
    setPreMood(mood);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSelectPostMood = (mood: MoodType) => {
    setPostMood(mood);
    setShowTransformation(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const circleSize = circleAnim.interpolate({
    inputRange: [0.3, 1],
    outputRange: [120, 220],
  });

  const ringOpacity = circleAnim.interpolate({
    inputRange: [0.3, 1],
    outputRange: [0.2, 0.6],
  });

  const getPhaseColor = () => {
    switch (phase) {
      case 'inhale': return selectedTechnique.color;
      case 'hold': return Colors.accent;
      case 'exhale': return Colors.secondary;
      case 'done': return Colors.success;
      default: return selectedTechnique.color;
    }
  };

  const phaseColor = getPhaseColor();

  const preMoodInfo = preMood ? MOODS.find(m => m.key === preMood) : null;
  const postMoodInfo = postMood ? MOODS.find(m => m.key === postMood) : null;

  return (
    <Animated.View style={[styles.container, { opacity: opacityAnim, backgroundColor: Colors.background }]}>
      <LinearGradient
        colors={[Colors.hero, Colors.heroMid, `${phaseColor}33`]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable
          onPress={() => { handleStop(); router.back(); }}
          style={styles.backBtn}
          hitSlop={12}
        >
          <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color="rgba(255,255,255,0.85)" />
        </Pressable>
        <Text style={styles.headerTitle}>
          {language === 'ar' ? 'تمرين التنفس' : 'Breathing Exercise'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.techniqueRow}>
        {TECHNIQUES.map((tech) => (
          <Pressable
            key={tech.key}
            onPress={() => handleSelectTechnique(tech)}
            style={[
              styles.techChip,
              selectedTechnique.key === tech.key && [styles.techChipActive, { borderColor: tech.color }],
            ]}
          >
            <Text style={[
              styles.techChipText,
              selectedTechnique.key === tech.key && { color: tech.color },
            ]}>
              {language === 'ar' ? tech.nameAr : tech.nameEn}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.circleArea}>
        <Animated.View style={[styles.ringOuter, {
          width: Animated.add(circleSize, new Animated.Value(60)),
          height: Animated.add(circleSize, new Animated.Value(60)),
          borderRadius: Animated.divide(Animated.add(circleSize, new Animated.Value(60)), new Animated.Value(2)),
          borderColor: phaseColor,
          opacity: ringOpacity,
        }]} />
        <Animated.View style={[styles.circle, {
          width: circleSize,
          height: circleSize,
          borderRadius: Animated.divide(circleSize, new Animated.Value(2)),
          backgroundColor: phaseColor + '33',
          borderColor: phaseColor,
        }]}>
          <View style={styles.circleInner}>
            {phase === 'idle' && (
              <>
                <Ionicons name="leaf-outline" size={36} color="rgba(255,255,255,0.7)" />
                <Text style={styles.circleIdleText}>
                  {language === 'ar' ? 'استعد' : 'Ready'}
                </Text>
              </>
            )}
            {phase !== 'idle' && phase !== 'done' && (
              <>
                <Text style={[styles.circleCountdown, { color: '#FFF' }]}>{secondsLeft}</Text>
                <Text style={styles.circlePhaseLabel}>{phaseLabel}</Text>
              </>
            )}
            {phase === 'done' && !showTransformation && (
              <>
                <Text style={{ fontSize: 36 }}>🌟</Text>
                <Text style={styles.circlePhaseLabel}>
                  {language === 'ar' ? 'أحسنت' : 'Well done'}
                </Text>
              </>
            )}
            {phase === 'done' && showTransformation && preMoodInfo && postMoodInfo && (
              <>
                <Text style={{ fontSize: 28 }}>{preMoodInfo.emoji}</Text>
                <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)' }}>→</Text>
                <Text style={{ fontSize: 28 }}>{postMoodInfo.emoji}</Text>
              </>
            )}
          </View>
        </Animated.View>
      </View>

      {!isRunning && phase !== 'done' && (
        <View style={styles.infoArea}>
          <Text style={[styles.techName, { color: selectedTechnique.color }]}>
            {language === 'ar' ? selectedTechnique.nameAr : selectedTechnique.nameEn}
          </Text>
          <Text style={styles.techDesc}>
            {language === 'ar' ? selectedTechnique.descAr : selectedTechnique.descEn}
          </Text>
          <View style={styles.cycleInfo}>
            <Ionicons name="refresh-circle-outline" size={14} color="rgba(255,255,255,0.5)" />
            <Text style={styles.cycleText}>
              {language === 'ar'
                ? `${selectedTechnique.cycles} دورات`
                : `${selectedTechnique.cycles} cycles · ${selectedTechnique.phases.map(p => p.durationMs / 1000).join('-')}s`}
            </Text>
          </View>

          <View style={styles.moodPickerSection}>
            <Text style={styles.moodPickerLabel}>
              {language === 'ar' ? 'كيف تشعر الآن؟' : 'How are you feeling right now?'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moodRow}>
              {MOODS.map((mood) => (
                <Pressable
                  key={mood.key}
                  onPress={() => handleSelectPreMood(mood.key)}
                  style={[
                    styles.moodChip,
                    preMood === mood.key && { backgroundColor: mood.color + '33', borderColor: mood.color },
                  ]}
                >
                  <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                  <Text style={[styles.moodLabel, preMood === mood.key && { color: mood.color }]}>
                    {language === 'ar' ? mood.labelAr : mood.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      )}

      {isRunning && (
        <View style={styles.infoArea}>
          <Text style={styles.cycleRemaining}>
            {language === 'ar'
              ? `${cyclesRemaining} دورات متبقية`
              : `${cyclesRemaining} ${cyclesRemaining === 1 ? 'cycle' : 'cycles'} remaining`}
          </Text>
        </View>
      )}

      {phase === 'done' && !showTransformation && (
        <View style={styles.infoArea}>
          <Text style={styles.postMoodPrompt}>
            {language === 'ar' ? 'كيف تشعر الآن؟' : 'How do you feel now?'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moodRow}>
            {MOODS.map((mood) => (
              <Pressable
                key={mood.key}
                onPress={() => handleSelectPostMood(mood.key)}
                style={[styles.moodChip]}
              >
                <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                <Text style={styles.moodLabel}>
                  {language === 'ar' ? mood.labelAr : mood.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {phase === 'done' && showTransformation && preMoodInfo && postMoodInfo && (
        <View style={styles.transformationCard}>
          <View style={styles.transformationRow}>
            <View style={styles.transformMoodBubble}>
              <Text style={styles.transformEmoji}>{preMoodInfo.emoji}</Text>
              <Text style={styles.transformMoodLabel}>
                {language === 'ar' ? preMoodInfo.labelAr : preMoodInfo.label}
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={22} color="rgba(255,255,255,0.4)" />
            <View style={styles.transformMoodBubble}>
              <Text style={styles.transformEmoji}>{postMoodInfo.emoji}</Text>
              <Text style={[styles.transformMoodLabel, { color: postMoodInfo.color }]}>
                {language === 'ar' ? postMoodInfo.labelAr : postMoodInfo.label}
              </Text>
            </View>
          </View>
          <Text style={styles.transformMessage}>
            {language === 'ar'
              ? `انتقلت من ${preMoodInfo.labelAr} إلى ${postMoodInfo.labelAr}. عمل رائع.`
              : `You shifted from ${preMoodInfo.label} to ${postMoodInfo.label}. Great work.`}
          </Text>
        </View>
      )}

      <View style={[styles.btnArea, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}>
        {!isRunning ? (
          <Pressable
            onPress={phase === 'done' ? handleStop : handleStart}
            style={({ pressed }) => [
              styles.startBtn,
              { backgroundColor: selectedTechnique.color },
              pressed && { opacity: 0.88, transform: [{ scale: 0.97 }] },
            ]}
          >
            <Ionicons name={phase === 'done' ? 'refresh' : 'play'} size={20} color="#FFF" />
            <Text style={styles.startBtnText}>
              {phase === 'done'
                ? (language === 'ar' ? 'تمرين آخر' : 'Again')
                : (language === 'ar' ? 'ابدأ التمرين' : 'Start')}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleStop}
            style={({ pressed }) => [
              styles.stopBtn,
              pressed && { opacity: 0.88 },
            ]}
          >
            <Ionicons name="stop" size={18} color="rgba(255,255,255,0.85)" />
            <Text style={styles.stopBtnText}>
              {language === 'ar' ? 'إيقاف' : 'Stop'}
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.hero,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: -0.2,
  },
  techniqueRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  techChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  techChipActive: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1.5,
  },
  techChipText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.5)',
  },
  circleArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  ringOuter: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  circle: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  circleCountdown: {
    fontSize: 52,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -2,
  },
  circlePhaseLabel: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
  },
  circleIdleText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.55)',
    marginTop: 4,
  },
  infoArea: {
    paddingHorizontal: 24,
    paddingBottom: 12,
    gap: 8,
    alignItems: 'center',
  },
  techName: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.3,
  },
  techDesc: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 20,
  },
  cycleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  cycleText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.4)',
  },
  cycleRemaining: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.7)',
  },
  moodPickerSection: {
    width: '100%',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  moodPickerLabel: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.2,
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
    minWidth: 54,
  },
  moodEmoji: {
    fontSize: 22,
  },
  moodLabel: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
  },
  postMoodPrompt: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 4,
  },
  transformationCard: {
    marginHorizontal: 24,
    marginBottom: 8,
    padding: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    gap: 10,
  },
  transformationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  transformMoodBubble: {
    alignItems: 'center',
    gap: 4,
  },
  transformEmoji: {
    fontSize: 32,
  },
  transformMoodLabel: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.6)',
  },
  transformMessage: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    lineHeight: 18,
  },
  doneText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: 22,
  },
  btnArea: {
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
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  startBtnText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
    letterSpacing: 0.2,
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
