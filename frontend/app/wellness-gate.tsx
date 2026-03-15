import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Animated, Easing, Alert, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { api } from '../src/utils/api';
import { COLORS, FONTS, SPACING, RADIUS, GRADIENTS } from '../src/utils/theme';

const EXERCISES = ['breathing', 'grounding', 'intention'] as const;
const GROUNDING_PROMPTS = [
  '5 things you can see right now',
  '4 things you can physically feel',
  '3 things you can hear',
  '2 things you can smell',
  '1 thing you can taste',
];

export default function WellnessGate() {
  const router = useRouter();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();

  const exercise = EXERCISES[Math.floor(Math.random() * EXERCISES.length)];
  const [currentExercise] = useState<typeof EXERCISES[number]>(exercise);
  const [phase, setPhase] = useState<'doing' | 'unlocked'>('doing');
  const [unlockOpacity] = useState(new Animated.Value(0));
  const flashOpacity = useRef(new Animated.Value(0)).current;

  // Box Breathing state
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale' | 'hold2'>('inhale');
  const [cycleCount, setCycleCount] = useState(0);
  const breathScale = useRef(new Animated.Value(0.6)).current;
  const breathAnim = useRef<Animated.CompositeAnimation | null>(null);

  // Grounding state
  const [groundingStep, setGroundingStep] = useState(0);
  const [groundingOpacity] = useState(new Animated.Value(1));

  // Intention state
  const [intentionText, setIntentionText] = useState('');

  // Flash on completion
  const doFlashAndUnlock = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.sequence([
      Animated.timing(flashOpacity, { toValue: 0.8, duration: 100, useNativeDriver: true }),
      Animated.timing(flashOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => {
      setPhase('unlocked');
      Animated.timing(unlockOpacity, { toValue: 1, duration: 600, useNativeDriver: true }).start(() => {
        setTimeout(() => {
          router.replace(`/mission-plan?goalId=${goalId}`);
        }, 1800);
      });
    });
  };

  // Box Breathing animation
  useEffect(() => {
    if (currentExercise !== 'breathing') return;
    if (phase !== 'doing') return;

    const phases: { phase: typeof breathPhase; duration: number; toScale: number }[] = [
      { phase: 'inhale', duration: 4000, toScale: 1 },
      { phase: 'hold', duration: 4000, toScale: 1 },
      { phase: 'exhale', duration: 4000, toScale: 0.6 },
      { phase: 'hold2', duration: 4000, toScale: 0.6 },
    ];

    let cycleIndex = 0;
    let phaseIndex = 0;

    const runPhase = () => {
      const { phase: ph, duration, toScale } = phases[phaseIndex];
      setBreathPhase(ph);
      breathAnim.current = Animated.timing(breathScale, {
        toValue: toScale,
        duration,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease),
      });
      breathAnim.current.start(() => {
        phaseIndex = (phaseIndex + 1) % 4;
        if (phaseIndex === 0) {
          cycleIndex++;
          setCycleCount(cycleIndex);
          if (cycleIndex >= 4) {
            doFlashAndUnlock();
            return;
          }
        }
        runPhase();
      });
    };

    runPhase();
    return () => breathAnim.current?.stop();
  }, [currentExercise, phase]);

  const handleGroundingStep = () => {
    if (groundingStep < GROUNDING_PROMPTS.length - 1) {
      Animated.timing(groundingOpacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
        setGroundingStep(s => s + 1);
        Animated.timing(groundingOpacity, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      });
    } else {
      doFlashAndUnlock();
    }
  };

  const handleIntentionDone = () => {
    if (!intentionText.trim()) return;
    doFlashAndUnlock();
  };

  const getBreathText = () => {
    switch (breathPhase) {
      case 'inhale': return 'Inhale';
      case 'hold': return 'Hold';
      case 'exhale': return 'Exhale';
      case 'hold2': return 'Hold';
    }
  };

  if (phase === 'unlocked') {
    return (
      <View style={styles.unlockScreen}>
        <Animated.View style={{ opacity: unlockOpacity, alignItems: 'center' }}>
          <Text style={styles.unlockStar}>✦</Text>
          <Text style={styles.unlockTitle}>UNLOCKED</Text>
          <Text style={styles.unlockSubtitle}>Your Mission Plan</Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <LinearGradient colors={['#F5F3FF', '#EDE9FE', '#FAF8FF']} start={{ x: 0, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        {/* Flash overlay */}
        <Animated.View style={[styles.flashOverlay, { opacity: flashOpacity, pointerEvents: 'none' }]} />

        <View style={styles.container}>
          <View style={styles.pillLabel}>
            <Text style={styles.pillText}>Before your plan unlocks...</Text>
          </View>

          {/* Box Breathing */}
          {currentExercise === 'breathing' && (
            <View style={styles.exerciseContainer}>
              <Text style={styles.exerciseTitle}>The Box</Text>
              <Text style={styles.exerciseSubtitle}>4 cycles of 4-4-4-4 breathing</Text>

              <View style={styles.circleOuter}>
                <Animated.View style={[styles.breathCircle, { transform: [{ scale: breathScale }] }]}>
                  <Text style={styles.breathText}>{getBreathText()}</Text>
                </Animated.View>
              </View>

              <View style={styles.cycleIndicator}>
                {[0, 1, 2, 3].map(i => (
                  <View key={i} style={[styles.cycleDot, cycleCount > i && styles.cycleDotActive]} />
                ))}
              </View>
            </View>
          )}

          {/* Grounding */}
          {currentExercise === 'grounding' && (
            <View style={styles.exerciseContainer}>
              <Text style={styles.exerciseTitle}>The Spy Scan</Text>
              <Text style={styles.exerciseSubtitle}>5-4-3-2-1 Sensory Grounding</Text>

              <Animated.View style={[styles.groundingCard, { opacity: groundingOpacity }]}>
                <Text style={styles.groundingNumber}>{5 - groundingStep}</Text>
                <Text style={styles.groundingPrompt}>{GROUNDING_PROMPTS[groundingStep]}</Text>
              </Animated.View>

              <TouchableOpacity
                testID="grounding-next-btn"
                style={styles.acknowledgeBtn}
                onPress={handleGroundingStep}
              >
                <Text style={styles.acknowledgeText}>
                  {groundingStep < GROUNDING_PROMPTS.length - 1 ? 'Done →' : 'Complete'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Intention Setting */}
          {currentExercise === 'intention' && (
            <View style={styles.exerciseContainer}>
              <Text style={styles.exerciseTitle}>Intention Setting</Text>
              <Text style={styles.exerciseSubtitle}>In one sentence, why does this goal matter to you?</Text>

              <TextInput
                testID="intention-input"
                style={styles.intentionInput}
                placeholder="This goal matters because..."
                placeholderTextColor={COLORS.textMuted}
                value={intentionText}
                onChangeText={setIntentionText}
                multiline
                autoFocus
              />

              <TouchableOpacity
                testID="intention-done-btn"
                onPress={handleIntentionDone}
                disabled={!intentionText.trim()}
              >
                <LinearGradient
                  colors={GRADIENTS.primary}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.lockBtn, !intentionText.trim() && styles.lockBtnDisabled]}
                >
                  <Text style={styles.lockBtnText}>Lock It In</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, paddingHorizontal: SPACING.l, alignItems: 'center', justifyContent: 'center' },
  pillLabel: {
    backgroundColor: 'rgba(167,139,250,0.12)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginBottom: SPACING.xl,
  },
  pillText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.violet },
  exerciseContainer: { width: '100%', alignItems: 'center' },
  exerciseTitle: { fontFamily: FONTS.heading, fontSize: 24, color: COLORS.textPrimary, marginBottom: 4 },
  exerciseSubtitle: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: SPACING.xl },
  circleOuter: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(167,139,250,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  breathCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(167,139,250,0.15)',
    borderWidth: 2,
    borderColor: COLORS.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breathText: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.violet },
  cycleIndicator: { flexDirection: 'row', gap: 8 },
  cycleDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: 'rgba(167,139,250,0.2)',
  },
  cycleDotActive: { backgroundColor: COLORS.violet },
  groundingCard: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.l,
    padding: SPACING.xl,
    width: '100%',
    alignItems: 'center',
    marginBottom: SPACING.l,
    shadowColor: COLORS.violet,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  groundingNumber: { fontFamily: FONTS.mono, fontSize: 48, color: COLORS.violet, marginBottom: SPACING.s },
  groundingPrompt: { fontFamily: FONTS.body, fontSize: 16, color: COLORS.textPrimary, textAlign: 'center', lineHeight: 24 },
  acknowledgeBtn: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.violet,
  },
  acknowledgeText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.violet },
  intentionInput: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    padding: SPACING.m,
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.textPrimary,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: SPACING.l,
  },
  lockBtn: { borderRadius: RADIUS.pill, paddingVertical: 16, paddingHorizontal: 40, alignItems: 'center' },
  lockBtnDisabled: { opacity: 0.5 },
  lockBtnText: { fontFamily: FONTS.heading, fontSize: 16, color: '#fff' },
  flashOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: COLORS.coral, zIndex: 100,
  },
  unlockScreen: {
    flex: 1,
    backgroundColor: '#0F0F1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockStar: { fontSize: 32, color: COLORS.violet, marginBottom: SPACING.m },
  unlockTitle: { fontFamily: FONTS.heading, fontSize: 32, color: COLORS.violet, letterSpacing: 4, marginBottom: SPACING.s },
  unlockSubtitle: { fontFamily: FONTS.body, fontSize: 16, color: 'rgba(255,255,255,0.6)', letterSpacing: 1 },
});
