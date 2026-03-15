import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Animated, Easing, Platform, KeyboardAvoidingView,
  ActivityIndicator, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronRight, User, Target, Clock, TrendingUp } from 'lucide-react-native';
import { useAppContext } from '../../src/context/AppContext';
import { api } from '../../src/utils/api';
import { getBeliefSystem } from '../../src/utils/storage';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW, agencyScoreColor, GRADIENTS } from '../../src/utils/theme';

function TypewriterText({ text, style, onDone }: { text: string; style: any; onDone?: () => void }) {
  const [displayed, setDisplayed] = useState('');
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setDisplayed('');
    setIdx(0);
  }, [text]);

  useEffect(() => {
    if (idx >= text.length) {
      onDone?.();
      return;
    }
    const timeout = setTimeout(() => {
      setDisplayed(text.slice(0, idx + 1));
      setIdx(i => i + 1);
    }, 38);
    return () => clearTimeout(timeout);
  }, [idx, text]);

  return <Text style={style}>{displayed}</Text>;
}

function AgencyRing({ score }: { score: number }) {
  const color = agencyScoreColor(score);
  const pct = score / 100;
  const size = 72;
  const stroke = 5;
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct);

  return (
    <View style={[styles.ringContainer, { width: size, height: size }]}>
      <View style={[styles.ringBg, { width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: 'rgba(0,0,0,0.06)' }]} />
      <View style={[styles.ringFg, { width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: color, opacity: pct > 0 ? 1 : 0 }]} />
      <View style={styles.ringInner}>
        <Text style={[styles.ringScore, { color }]}>{score}</Text>
      </View>
    </View>
  );
}

export default function MissionTab() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeGoal, agencyScore, isLoading, setActiveGoal, refreshScore, userId } = useAppContext();

  const [goalText, setGoalText] = useState('');
  const [deadline, setDeadline] = useState('');
  const [deadlineDisplay, setDeadlineDisplay] = useState('');
  const [typingDone, setTypingDone] = useState(false);
  const [auditResult, setAuditResult] = useState<{ score: number; reason: string } | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);

  // Future simulation state
  const [showFutureSim, setShowFutureSim] = useState(false);
  const [futureSimData, setFutureSimData] = useState<any>(null);
  const [loadingFutureSim, setLoadingFutureSim] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (activeGoal?.consecutive_misses >= 2 && !showFutureSim) {
      setTimeout(() => setShowFutureSim(true), 800);
    }
  }, [activeGoal]);

  const handleSetDeadline = (text: string) => {
    // Accept YYYY-MM-DD or DD/MM/YYYY
    setDeadlineDisplay(text);
    const parts = text.split('/');
    if (parts.length === 3 && parts[2].length === 4) {
      setDeadline(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
    } else if (text.match(/^\d{4}-\d{2}-\d{2}$/)) {
      setDeadline(text);
    } else {
      setDeadline(text);
    }
  };

  const handleAudit = async () => {
    if (!goalText.trim() || !deadline.trim()) {
      Alert.alert('Fill it in', 'Enter your goal and deadline before continuing.');
      return;
    }
    setAuditing(true);
    try {
      const result = await api.auditDeadline(goalText, deadline) as any;
      setAuditResult(result);
    } catch {
      setAuditResult({ score: 6, reason: 'This looks achievable with consistent daily effort.' });
    } finally {
      setAuditing(false);
    }
  };

  const handleProceed = async () => {
    if (!goalText.trim() || !deadline.trim()) return;
    try {
      const goal = await api.createGoal({
        title: goalText,
        deadline,
        deadline_score: auditResult?.score || 5,
        deadline_reason: auditResult?.reason || '',
      }) as any;
      await setActiveGoal(goal);
      router.push(`/wellness-gate?goalId=${goal.goal_id}`);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not create goal');
    }
  };

  const handleStartTask = () => {
    if (!activeGoal?.tasks) return;
    const pendingTasks = activeGoal.tasks.filter((t: any) => t.status === 'pending');
    if (pendingTasks.length === 0) {
      Alert.alert('All tasks done', 'You\'ve completed all tasks for this goal. Great work.');
      return;
    }
    router.push('/(tabs)/execute');
  };

  const loadFutureSim = async () => {
    if (!activeGoal) return;
    setLoadingFutureSim(true);
    try {
      const belief = await getBeliefSystem();
      const deadlineDate = new Date(activeGoal.deadline);
      const today = new Date();
      const daysLeft = Math.max(0, Math.ceil((deadlineDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
      const result = await api.generateFutureSimulation({
        goal: activeGoal.title,
        missed_tasks: activeGoal.consecutive_misses,
        days_remaining: daysLeft,
      }) as any;
      setFutureSimData(result);
    } catch {
      setFutureSimData({
        failure_path: "Eighteen months from now, this goal is still on your list. Not abandoned — just deferred. The version of you that finished it never got built.",
        success_path: "Eighteen months from now, this goal is behind you. You built the habit of responding to failure with re-engagement. That habit is now the foundation of everything you attempt.",
        days_remaining: 30,
      });
    } finally {
      setLoadingFutureSim(false);
    }
  };

  useEffect(() => {
    if (showFutureSim && !futureSimData) {
      loadFutureSim();
    }
  }, [showFutureSim]);

  if (isLoading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator color={COLORS.violet} size="large" />
      </View>
    );
  }

  const pendingTasks = activeGoal?.tasks?.filter((t: any) => t.status === 'pending') || [];
  const nextTask = pendingTasks[0];
  const daysLeft = activeGoal ? Math.max(0, Math.ceil((new Date(activeGoal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;

  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        {/* Header with Avatar */}
        <View style={[styles.header, { paddingTop: SPACING.s }]}>
          <Text style={styles.appName}>ARMAAN</Text>
          <TouchableOpacity
            testID="profile-avatar-btn"
            style={styles.avatar}
            onPress={() => router.push('/profile')}
          >
            <User size={18} color={COLORS.violet} />
          </TouchableOpacity>
        </View>

        {/* No active goal — Goal Entry */}
        {!activeGoal ? (
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <ScrollView contentContainerStyle={styles.goalEntryContainer} keyboardShouldPersistTaps="handled">
              <Animated.View style={{ opacity: fadeAnim }}>
                <TypewriterText
                  text="What is the one thing you will finish no matter what?"
                  style={styles.typewriterText}
                  onDone={() => setTypingDone(true)}
                />

                {typingDone && (
                  <Animated.View style={{ opacity: fadeAnim }}>
                    <TextInput
                      testID="goal-input"
                      style={[styles.goalInput, inputFocused && styles.goalInputFocused]}
                      placeholder="Type your goal here..."
                      placeholderTextColor={COLORS.textMuted}
                      value={goalText}
                      onChangeText={setGoalText}
                      onFocus={() => setInputFocused(true)}
                      onBlur={() => setInputFocused(false)}
                      multiline
                      returnKeyType="done"
                    />

                    <View style={styles.deadlineRow}>
                      <Clock size={16} color={COLORS.textMuted} />
                      <TextInput
                        testID="deadline-input"
                        style={styles.deadlineInput}
                        placeholder="Deadline  (DD/MM/YYYY)"
                        placeholderTextColor={COLORS.textMuted}
                        value={deadlineDisplay}
                        onChangeText={handleSetDeadline}
                        keyboardType="numbers-and-punctuation"
                      />
                    </View>

                    {auditResult && (
                      <View style={[styles.auditCard, { backgroundColor: auditResult.score >= 6 ? '#F0FDF4' : '#FFFBEB', borderColor: auditResult.score >= 6 ? '#86EFAC' : '#FDE68A' }]}>
                        <Text style={styles.auditScore}>Deadline confidence: {auditResult.score}/10</Text>
                        <Text style={styles.auditReason}>{auditResult.reason}</Text>
                        {auditResult.score < 6 && (
                          <View style={styles.auditActions}>
                            <TouchableOpacity testID="adjust-deadline-btn" onPress={() => { setAuditResult(null); setDeadline(''); setDeadlineDisplay(''); }}>
                              <Text style={styles.ghostLink}>Adjust deadline</Text>
                            </TouchableOpacity>
                            <TouchableOpacity testID="proceed-anyway-btn" onPress={handleProceed}>
                              <Text style={styles.ghostLink}>I'll do it anyway</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    )}

                    <TouchableOpacity
                      testID="set-goal-btn"
                      onPress={auditResult?.score >= 6 ? handleProceed : handleAudit}
                      disabled={auditing}
                    >
                      <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryButton}>
                        {auditing ? (
                          <ActivityIndicator color="#fff" />
                        ) : (
                          <Text style={styles.primaryButtonText}>
                            {auditResult?.score >= 6 ? 'Begin Mission →' : 'Set My Goal →'}
                          </Text>
                        )}
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animated.View>
                )}
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        ) : (
          /* Active Goal View */
          <ScrollView contentContainerStyle={styles.activeGoalContainer} showsVerticalScrollIndicator={false}>
            {/* Goal pill */}
            <View style={styles.goalPill}>
              <Target size={12} color={COLORS.violet} />
              <Text style={styles.goalPillText} numberOfLines={1}>
                {activeGoal.title.slice(0, 24)}{activeGoal.title.length > 24 ? '...' : ''}
              </Text>
              <Text style={styles.daysLeft}>{daysLeft}d left</Text>
            </View>

            {/* Mission card */}
            <View style={styles.missionCard}>
              <View style={styles.missionCardTop}>
                <View style={styles.missionCardInfo}>
                  <Text style={styles.missionTitle} numberOfLines={2}>{activeGoal.title}</Text>
                  <View style={styles.progressBarBg}>
                    <LinearGradient
                      colors={GRADIENTS.primary}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.progressBarFill, { width: `${activeGoal.progress_percent || 0}%` }]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {activeGoal.tasks?.filter((t: any) => t.status === 'completed').length || 0} of {activeGoal.tasks?.length || 0} tasks done
                  </Text>
                </View>
                <AgencyRing score={agencyScore} />
              </View>
            </View>

            {/* Next task */}
            {nextTask && (
              <View style={styles.nextTaskCard}>
                <Text style={styles.nextTaskLabel}>Next task</Text>
                <Text style={styles.nextTaskTitle}>{nextTask.title}</Text>
                <Text style={styles.nextTaskDuration}>{nextTask.duration_minutes} min · {nextTask.task_type}</Text>
                <TouchableOpacity
                  testID="start-task-btn"
                  onPress={handleStartTask}
                >
                  <LinearGradient
                    colors={GRADIENTS.primary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.startTaskButton}
                  >
                    <Text style={styles.primaryButtonText}>Start Task →</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {pendingTasks.length === 0 && (
              <View style={styles.allDoneCard}>
                <Text style={styles.allDoneText}>All tasks completed.</Text>
                <Text style={styles.allDoneSubtext}>Take a moment. Then set your next goal.</Text>
                <TouchableOpacity testID="new-goal-btn" onPress={() => setActiveGoal(null)}>
                  <Text style={styles.ghostLink}>Set next goal</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Agency Score explanation */}
            <View style={styles.agencyCard}>
              <View style={styles.agencyRow}>
                <TrendingUp size={16} color={COLORS.violet} />
                <Text style={styles.agencyLabel}>Agency Score</Text>
                <Text style={[styles.agencyNumber, { color: agencyScoreColor(agencyScore) }]}>{agencyScore}</Text>
              </View>
              <Text style={styles.agencyHint}>Goes up when you complete work and journal honestly after misses.</Text>
            </View>
          </ScrollView>
        )}

        {/* Future Simulation Modal */}
        {showFutureSim && (
          <View style={styles.futurSimOverlay}>
            <View style={styles.futureSimCard}>
              <Text style={styles.futureSimHeading}>A message from 18 months from now</Text>
              {loadingFutureSim ? (
                <ActivityIndicator color={COLORS.violet} style={{ marginVertical: 24 }} />
              ) : futureSimData ? (
                <>
                  <Text style={styles.futureSimBody}>{futureSimData.failure_path}</Text>
                  <View style={styles.futureSimDivider} />
                  <Text style={styles.futureSimSuccess}>{futureSimData.success_path}</Text>
                  <Text style={styles.futureSimFinal}>
                    The choice is yours. You have {futureSimData.days_remaining} days.
                  </Text>
                </>
              ) : null}
              <TouchableOpacity testID="future-sim-back-btn" onPress={() => { setShowFutureSim(false); router.push('/(tabs)/execute'); }}>
                <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>I'm back. Let's go.</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity testID="remind-tomorrow-btn" onPress={() => setShowFutureSim(false)}>
                <Text style={[styles.ghostLink, { textAlign: 'center', marginTop: 12 }]}>Remind me tomorrow</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loadingScreen: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.l,
    paddingVertical: SPACING.m,
  },
  appName: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textDark, letterSpacing: 2 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(167,139,250,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalEntryContainer: {
    flexGrow: 1,
    paddingHorizontal: SPACING.l,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xxl,
  },
  typewriterText: {
    fontFamily: FONTS.heading,
    fontSize: 26,
    color: COLORS.textDark,
    lineHeight: 36,
    marginBottom: SPACING.xl,
    textAlign: 'center',
  },
  goalInput: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.m,
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: SPACING.m,
  },
  goalInputFocused: {
    borderColor: COLORS.violet,
    shadowColor: COLORS.violet,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    paddingHorizontal: SPACING.m,
    marginBottom: SPACING.m,
  },
  deadlineInput: {
    flex: 1,
    paddingVertical: SPACING.m,
    paddingLeft: SPACING.s,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  auditCard: {
    borderRadius: RADIUS.m,
    borderWidth: 1,
    padding: SPACING.m,
    marginBottom: SPACING.m,
  },
  auditScore: { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textPrimary, marginBottom: 4 },
  auditReason: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
  auditActions: { flexDirection: 'row', gap: 16, marginTop: SPACING.s },
  primaryButton: {
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  primaryButtonText: { fontFamily: FONTS.heading, fontSize: 16, color: '#fff', letterSpacing: 0.3 },
  ghostLink: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.violet, textDecorationLine: 'underline' },
  activeGoalContainer: { paddingHorizontal: SPACING.l, paddingBottom: 100 },
  goalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(167,139,250,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: SPACING.m,
    marginTop: SPACING.s,
  },
  goalPillText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.violet, flex: 1 },
  daysLeft: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted },
  missionCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.borderCard,
    padding: SPACING.l,
    marginBottom: SPACING.m,
    ...SHADOW.card,
  },
  missionCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.m },
  missionCardInfo: { flex: 1 },
  missionTitle: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textPrimary, marginBottom: SPACING.m },
  progressBarBg: { height: 4, backgroundColor: 'rgba(167,139,250,0.15)', borderRadius: 2, overflow: 'hidden', marginBottom: SPACING.s },
  progressBarFill: { height: '100%', borderRadius: 2 },
  progressText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  ringContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  ringBg: { position: 'absolute' },
  ringFg: { position: 'absolute' },
  ringInner: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ringScore: { fontFamily: FONTS.mono, fontSize: 16, fontWeight: '700' },
  nextTaskCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.borderCard,
    padding: SPACING.l,
    marginBottom: SPACING.m,
    ...SHADOW.card,
  },
  nextTaskLabel: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted, letterSpacing: 1, marginBottom: SPACING.s },
  nextTaskTitle: { fontFamily: FONTS.heading, fontSize: 17, color: COLORS.textPrimary, marginBottom: 4 },
  nextTaskDuration: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, marginBottom: SPACING.m },
  startTaskButton: { borderRadius: RADIUS.pill, paddingVertical: 14, alignItems: 'center' },
  allDoneCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.l,
    padding: SPACING.l,
    alignItems: 'center',
    marginBottom: SPACING.m,
    ...SHADOW.card,
  },
  allDoneText: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textPrimary, marginBottom: 4 },
  allDoneSubtext: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, marginBottom: SPACING.m, textAlign: 'center' },
  agencyCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.l,
    padding: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.borderCard,
  },
  agencyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  agencyLabel: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, flex: 1 },
  agencyNumber: { fontFamily: FONTS.mono, fontSize: 20, fontWeight: '700' },
  agencyHint: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  futurSimOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(15,15,26,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.l,
  },
  futureSimCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: SPACING.xl,
    width: '100%',
  },
  futureSimHeading: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginBottom: SPACING.m,
    textAlign: 'center',
  },
  futureSimBody: { fontFamily: FONTS.body, fontSize: 15, color: '#374151', lineHeight: 22, marginBottom: SPACING.m },
  futureSimDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginBottom: SPACING.m },
  futureSimSuccess: { fontFamily: FONTS.body, fontSize: 15, color: '#374151', lineHeight: 22, marginBottom: SPACING.m },
  futureSimFinal: { fontFamily: FONTS.heading, fontSize: 15, color: COLORS.violet, textAlign: 'center', marginBottom: SPACING.l },
});
