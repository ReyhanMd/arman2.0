import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Animated, Alert, Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Edit3 } from 'lucide-react-native';
import { api } from '../src/utils/api';
import { getBeliefSystem } from '../src/utils/storage';
import { useAppContext } from '../src/context/AppContext';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW, GRADIENTS } from '../src/utils/theme';

type Anomaly = { threat: string; counter_move: string };
type Task = { title: string; duration_minutes: number; task_type: string; deadline_offset_days: number; order: number };

export default function MissionPlan() {
  const router = useRouter();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const { activeGoal, refreshGoal } = useAppContext();

  const [loading, setLoading] = useState(true);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [accountabilityMsg, setAccountabilityMsg] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [autoSend, setAutoSend] = useState(true);
  const [saving, setSaving] = useState(false);

  // Staggered entrance animations
  const card1Opacity = useRef(new Animated.Value(0)).current;
  const card1Y = useRef(new Animated.Value(24)).current;
  const card2Opacity = useRef(new Animated.Value(0)).current;
  const card2Y = useRef(new Animated.Value(24)).current;
  const card3Opacity = useRef(new Animated.Value(0)).current;
  const card3Y = useRef(new Animated.Value(24)).current;

  const animateCard = (opacity: Animated.Value, y: Animated.Value, delay: number) => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, delay, useNativeDriver: true }),
      Animated.timing(y, { toValue: 0, duration: 500, delay, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    const load = async () => {
      if (!activeGoal) return;
      const belief = await getBeliefSystem();
      try {
        // Build conversation data from goal
        const plan = await api.generateMissionPlan({
          goal: activeGoal.title,
          deadline: activeGoal.deadline,
          confidence: activeGoal.deadline_score || 6,
          weekly_load: 'Normal schedule with classes/work',
          hours_per_day: 2,
          blockers: 'Distractions, procrastination',
          belief_system: belief || undefined,
        }) as any;

        setAnomalies(plan.anomalies || []);
        setTasks(plan.tasks || []);
        setAccountabilityMsg(plan.accountability_message || `I set a goal: ${activeGoal.title}. Deadline: ${activeGoal.deadline}. Hold me to it.`);
      } catch {
        setAnomalies([
          { threat: 'Social media and low-priority tasks', counter_move: 'Phone on airplane mode during work blocks' },
          { threat: 'Procrastination disguised as preparation', counter_move: 'Start with the smallest possible action' },
          { threat: 'Energy depletion from poor recovery', counter_move: 'Protect your first 2 hours for this goal' },
        ]);
        setTasks([
          { title: 'Define the exact outcome', duration_minutes: 30, task_type: 'self-reported', deadline_offset_days: 1, order: 1 },
          { title: 'Complete first work block', duration_minutes: 90, task_type: 'digital', deadline_offset_days: 2, order: 2 },
          { title: 'Review and adjust', duration_minutes: 30, task_type: 'self-reported', deadline_offset_days: 4, order: 3 },
          { title: 'Final push and completion', duration_minutes: 120, task_type: 'self-reported', deadline_offset_days: 7, order: 4 },
        ]);
        setAccountabilityMsg(activeGoal ? `I set a goal: ${activeGoal.title}. Deadline: ${activeGoal.deadline}. If I miss it, hold me accountable.` : '');
      } finally {
        setLoading(false);
        // Stagger card animations
        setTimeout(() => animateCard(card1Opacity, card1Y, 0), 100);
        setTimeout(() => animateCard(card2Opacity, card2Y, 300), 100);
        setTimeout(() => animateCard(card3Opacity, card3Y, 600), 100);
      }
    };
    load();
  }, [activeGoal]);

  const handleLockPlan = async () => {
    if (!goalId) return;
    setSaving(true);
    try {
      await api.saveTasksAndAnomalies(goalId, {
        tasks,
        anomalies,
        accountability_message: accountabilityMsg,
        accountability_contact: contactPhone || undefined,
      });
      await refreshGoal();
      router.replace(`/ignition?goalId=${goalId}`);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not save plan');
    } finally {
      setSaving(false);
    }
  };

  const getTaskTypeColor = (type: string) => {
    switch (type) {
      case 'digital': return COLORS.blue;
      case 'physical': return COLORS.mint;
      default: return COLORS.violetLight;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator color={COLORS.violet} size="large" />
        <Text style={styles.loadingText}>Building your mission...</Text>
      </View>
    );
  }

  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <Text style={styles.pageTitle}>Your Plan</Text>

          {/* Card 1 — Anomaly Radar */}
          <Animated.View style={{ opacity: card1Opacity, transform: [{ translateY: card1Y }] }}>
            <View style={styles.anomalyCard}>
              <View style={styles.cardPill}>
                <Text style={styles.cardPillText}>⚠ Things that will try to stop you</Text>
              </View>
              {anomalies.map((a, i) => (
                <View key={i} style={styles.anomalyRow}>
                  <Text style={styles.threat}>{a.threat}</Text>
                  <Text style={styles.counterMove}>→ {a.counter_move}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          {/* Card 2 — Mission Breakdown */}
          <Animated.View style={{ opacity: card2Opacity, transform: [{ translateY: card2Y }] }}>
            <View style={styles.tasksCard}>
              <View style={styles.cardPill}>
                <Text style={styles.cardPillText}>📋 Your tasks</Text>
              </View>
              {tasks.map((t, i) => (
                <View key={i} style={styles.taskRow}>
                  <Text style={styles.taskTitle} numberOfLines={2}>{t.title}</Text>
                  <View style={styles.taskMeta}>
                    <View style={styles.durationPill}>
                      <Text style={styles.durationText}>{t.duration_minutes}m</Text>
                    </View>
                    <View style={[styles.typePill, { backgroundColor: getTaskTypeColor(t.task_type) + '22' }]}>
                      <Text style={[styles.typeText, { color: getTaskTypeColor(t.task_type) }]}>{t.task_type}</Text>
                    </View>
                    <TouchableOpacity
                      testID={`edit-task-${i}`}
                      onPress={() => {
                        const newTasks = [...tasks];
                        const mins = parseInt(String(t.duration_minutes));
                        newTasks[i] = { ...t, duration_minutes: mins === 30 ? 60 : mins === 60 ? 90 : 30 };
                        setTasks(newTasks);
                      }}
                    >
                      <Edit3 size={14} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>

          {/* Card 3 — Accountability */}
          <Animated.View style={{ opacity: card3Opacity, transform: [{ translateY: card3Y }] }}>
            <View style={styles.accountabilityCard}>
              <View style={styles.cardPill}>
                <Text style={styles.cardPillText}>🤝 Who holds you accountable</Text>
              </View>
              <TextInput
                testID="accountability-phone-input"
                style={styles.phoneInput}
                placeholder="WhatsApp number (optional)"
                placeholderTextColor={COLORS.textMuted}
                value={contactPhone}
                onChangeText={setContactPhone}
                keyboardType="phone-pad"
              />
              <TextInput
                testID="accountability-msg-input"
                style={styles.msgInput}
                value={accountabilityMsg}
                onChangeText={setAccountabilityMsg}
                multiline
              />
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Send automatically if I miss deadline</Text>
                <Switch
                  testID="auto-send-toggle"
                  value={autoSend}
                  onValueChange={setAutoSend}
                  trackColor={{ true: COLORS.violet, false: '#E5E7EB' }}
                  thumbColor="#fff"
                />
              </View>
              <View style={styles.mockBadge}>
                <Text style={styles.mockBadgeText}>This will send automatically if you miss your deadline</Text>
              </View>
            </View>
          </Animated.View>

          <TouchableOpacity testID="lock-plan-btn" onPress={handleLockPlan} disabled={saving}>
            <LinearGradient
              colors={GRADIENTS.primary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.lockBtn}
            >
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.lockBtnText}>Lock My Plan →</Text>}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loadingScreen: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', gap: 16 },
  loadingText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textMuted },
  container: { paddingHorizontal: SPACING.l, paddingBottom: 100, paddingTop: SPACING.m },
  pageTitle: { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.textPrimary, marginBottom: SPACING.l },
  cardPill: {
    backgroundColor: 'rgba(167,139,250,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
    marginBottom: SPACING.m,
  },
  cardPillText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.violet },
  anomalyCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: SPACING.l,
    marginBottom: SPACING.m,
  },
  anomalyRow: { marginBottom: SPACING.m },
  threat: { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.textPrimary, marginBottom: 2 },
  counterMove: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, lineHeight: 18 },
  tasksCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.borderCard,
    padding: SPACING.l,
    marginBottom: SPACING.m,
    ...SHADOW.card,
  },
  taskRow: { marginBottom: SPACING.m },
  taskTitle: { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.textPrimary, marginBottom: 4 },
  taskMeta: { flexDirection: 'row', gap: SPACING.s, alignItems: 'center' },
  durationPill: {
    backgroundColor: 'rgba(125,211,252,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  durationText: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.blue },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  typeText: { fontFamily: FONTS.body, fontSize: 11 },
  accountabilityCard: {
    backgroundColor: '#FFF5F5',
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: SPACING.l,
    marginBottom: SPACING.m,
  },
  phoneInput: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    paddingHorizontal: SPACING.m,
    paddingVertical: 10,
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: SPACING.m,
  },
  msgInput: {
    backgroundColor: '#f9f9f9',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    paddingHorizontal: SPACING.m,
    paddingVertical: 10,
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.textSecondary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: SPACING.m,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleLabel: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  mockBadge: {
    backgroundColor: 'rgba(252,165,165,0.15)',
    borderRadius: RADIUS.s,
    padding: SPACING.s,
    marginTop: SPACING.s,
  },
  mockBadgeText: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.coral },
  lockBtn: {
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  lockBtnText: { fontFamily: FONTS.heading, fontSize: 16, color: '#fff' },
});
