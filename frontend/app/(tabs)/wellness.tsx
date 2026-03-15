import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, FlatList,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Lock } from 'lucide-react-native';
import { api } from '../../src/utils/api';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW, GRADIENTS } from '../../src/utils/theme';

const CATEGORIES = [
  { id: 'breathing', label: '🌬  Breathing', gradient: GRADIENTS.breathing },
  { id: 'grounding', label: '🌍  Grounding', gradient: GRADIENTS.grounding },
  { id: 'focus', label: '⚡  Focus', gradient: GRADIENTS.focus },
  { id: 'mindfulness', label: '🧠  Mindfulness', gradient: GRADIENTS.mindfulness },
  { id: 'movement', label: '🤸  Movement', gradient: GRADIENTS.movement },
  { id: 'recovery', label: '😴  Recovery', gradient: GRADIENTS.recovery },
];

const CLARITY_COLORS: Record<string, string> = {
  'Calm CP': '#7DD3FC',
  'Anchor CP': '#86EFAC',
  'Sharp CP': '#FDE68A',
  'Clear CP': '#C4B5FD',
  'Energy CP': '#FCA5A5',
  'Restored CP': '#A5F3FC',
};

export default function WellnessTab() {
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeExercise, setActiveExercise] = useState<any | null>(null);
  const [sessionComplete, setSessionComplete] = useState(false);

  const loadExercises = useCallback(async () => {
    try {
      const data = await api.getWellnessExercises() as any[];
      setExercises(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadExercises(); }, []);

  const handleExercisePress = (exercise: any) => {
    if (!exercise.is_unlocked) {
      Alert.alert('Locked', exercise.unlock_condition || 'Keep going to unlock this.');
      return;
    }
    setActiveExercise(exercise);
    setSessionComplete(false);
  };

  const handleCompleteSession = async () => {
    if (!activeExercise) return;
    try {
      await api.recordWellnessSession(activeExercise.id, activeExercise.category);
      setSessionComplete(true);
      await loadExercises(); // refresh unlock states
    } catch {}
  };

  const renderExercise = (exercise: any) => (
    <TouchableOpacity
      testID={`exercise-${exercise.id}`}
      key={exercise.id}
      style={[styles.exerciseCard, !exercise.is_unlocked && styles.lockedCard]}
      onPress={() => handleExercisePress(exercise)}
    >
      <LinearGradient
        colors={exercise.is_unlocked ? [exercise.color_start, exercise.color_end] : ['#F3F4F6', '#E5E7EB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.exerciseGradient}
      >
        {!exercise.is_unlocked && (
          <View style={styles.lockIcon}>
            <Lock size={12} color="#9CA3AF" />
          </View>
        )}
        <Text style={[styles.exerciseName, !exercise.is_unlocked && styles.lockedText]}>
          {exercise.name}
        </Text>
        <Text style={[styles.exerciseDuration, !exercise.is_unlocked && styles.lockedText]}>
          {Math.round(exercise.duration_seconds / 60)} min
        </Text>
        <View style={[styles.clarityPill, { backgroundColor: exercise.is_unlocked ? (CLARITY_COLORS[exercise.clarity_point] || COLORS.violet) + '33' : '#E5E7EB' }]}>
          <Text style={[styles.clarityText, !exercise.is_unlocked && styles.lockedText]}>
            {exercise.clarity_point}
          </Text>
        </View>
        {!exercise.is_unlocked && exercise.unlock_condition && (
          <Text style={styles.unlockCondition} numberOfLines={2}>{exercise.unlock_condition}</Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );

  if (activeExercise) {
    return (
      <LinearGradient
        colors={[activeExercise.color_start, activeExercise.color_end]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.flex}
      >
        <SafeAreaView style={styles.flex}>
          <View style={styles.activeExercise}>
            <Text style={styles.activeCategory}>{activeExercise.category.toUpperCase()}</Text>
            <Text style={styles.activeName}>{activeExercise.name}</Text>
            <Text style={styles.activeDesc}>{activeExercise.description}</Text>
            <Text style={styles.activeDuration}>
              {Math.floor(activeExercise.duration_seconds / 60)}:{String(activeExercise.duration_seconds % 60).padStart(2, '0')}
            </Text>

            {sessionComplete ? (
              <>
                <Text style={styles.completeText}>Complete ✓</Text>
                <TouchableOpacity testID="back-to-wellness-btn" onPress={() => setActiveExercise(null)}>
                  <View style={styles.backBtn}>
                    <Text style={styles.backBtnText}>Back to Arsenal</Text>
                  </View>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  testID="mark-complete-btn"
                  onPress={handleCompleteSession}
                >
                  <View style={styles.completeBtn}>
                    <Text style={styles.completeBtnText}>Mark Complete</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity testID="cancel-exercise-btn" onPress={() => setActiveExercise(null)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Wellness</Text>
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.violet} style={{ marginTop: 48 }} />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {CATEGORIES.map(cat => {
              const catExercises = exercises.filter(e => e.category === cat.id);
              if (catExercises.length === 0) return null;
              return (
                <View key={cat.id} style={styles.category}>
                  <Text style={styles.categoryLabel}>{cat.label}</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.exerciseRow}
                  >
                    {catExercises.map(renderExercise)}
                  </ScrollView>
                </View>
              );
            })}
          </ScrollView>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: SPACING.l, paddingVertical: SPACING.m },
  headerTitle: { fontFamily: FONTS.heading, fontSize: 24, color: COLORS.textPrimary },
  scrollContent: { paddingBottom: 100 },
  category: { marginBottom: SPACING.l },
  categoryLabel: {
    fontFamily: FONTS.heading,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingHorizontal: SPACING.l,
    marginBottom: SPACING.s,
  },
  exerciseRow: { paddingHorizontal: SPACING.l, gap: SPACING.m },
  exerciseCard: {
    width: 160,
    height: 120,
    borderRadius: RADIUS.m,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  lockedCard: { opacity: 0.55 },
  exerciseGradient: { flex: 1, padding: SPACING.m, justifyContent: 'space-between' },
  lockIcon: { position: 'absolute', top: 8, right: 8 },
  exerciseName: { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.textPrimary },
  exerciseDuration: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted },
  clarityPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  clarityText: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textPrimary },
  lockedText: { color: '#9CA3AF' },
  unlockCondition: { fontFamily: FONTS.body, fontSize: 9, color: '#9CA3AF', marginTop: 2 },
  activeExercise: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  activeCategory: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.textMuted,
    letterSpacing: 2,
    marginBottom: SPACING.m,
  },
  activeName: { fontFamily: FONTS.heading, fontSize: 28, color: COLORS.textPrimary, textAlign: 'center', marginBottom: SPACING.s },
  activeDesc: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.l },
  activeDuration: { fontFamily: FONTS.mono, fontSize: 32, color: COLORS.textPrimary, marginBottom: SPACING.xxl },
  completeText: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.mint, marginBottom: SPACING.l },
  completeBtn: {
    borderWidth: 2,
    borderColor: COLORS.violet,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 40,
    paddingVertical: 14,
    marginBottom: SPACING.m,
  },
  completeBtnText: { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.violet },
  backBtn: {
    borderWidth: 1,
    borderColor: COLORS.textMuted,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  backBtnText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted },
  cancelText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textDecorationLine: 'underline', marginTop: SPACING.m },
});
