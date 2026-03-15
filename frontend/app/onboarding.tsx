import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Platform, KeyboardAvoidingView, Alert, Animated,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useAppContext } from '../src/context/AppContext';
import { api } from '../src/utils/api';
import { setOnboarded, setBeliefSystem, setNotificationTime } from '../src/utils/storage';
import { COLORS, FONTS, SPACING, RADIUS, SHADOW, GRADIENTS } from '../src/utils/theme';

const BELIEF_OPTIONS = ['Islam', 'Hinduism', 'Christianity', 'Sikhism', 'Buddhism', 'Stoicism', 'Science', 'My Own'];
const NOTIFICATION_HOURS = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];

function TypewriterText({ text, style }: { text: string; style: any }) {
  const [displayed, setDisplayed] = useState('');
  const [idx, setIdx] = useState(0);
  useEffect(() => { setDisplayed(''); setIdx(0); }, [text]);
  useEffect(() => {
    if (idx >= text.length) return;
    const t = setTimeout(() => { setDisplayed(text.slice(0, idx + 1)); setIdx(i => i + 1); }, 38);
    return () => clearTimeout(t);
  }, [idx, text]);
  return <Text style={style}>{displayed}</Text>;
}

export default function Onboarding() {
  const router = useRouter();
  const { setActiveGoal, loadApp } = useAppContext();

  const [step, setStep] = useState(0); // 0=splash, 1=goal, 2=belief, 3=contact, 4=notif
  const [goalText, setGoalText] = useState('');
  const [deadline, setDeadline] = useState('');
  const [deadlineDisplay, setDeadlineDisplay] = useState('');
  const [auditing, setAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<any>(null);
  const [beliefChoice, setBeliefChoice] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [notifTime, setNotifTime] = useState('21:00');
  const [creatingGoal, setCreatingGoal] = useState(false);
  const [goalId, setGoalId] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [step]);

  const handleDeadlineChange = (t: string) => {
    setDeadlineDisplay(t);
    const parts = t.split('/');
    if (parts.length === 3 && parts[2].length === 4) {
      setDeadline(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
    } else {
      setDeadline(t);
    }
  };

  const handleAuditOrNext = async () => {
    if (!goalText.trim() || !deadline.trim()) {
      Alert.alert('Fill it in', 'Enter your goal and deadline to continue.');
      return;
    }
    if (!auditResult) {
      setAuditing(true);
      try {
        const result = await api.auditDeadline(goalText, deadline) as any;
        setAuditResult(result);
      } catch {
        setAuditResult({ score: 6, reason: 'This looks achievable with consistent daily effort.' });
      } finally {
        setAuditing(false);
      }
    } else {
      // Create goal and go to next step
      setCreatingGoal(true);
      try {
        const goal = await api.createGoal({
          title: goalText,
          deadline,
          deadline_score: auditResult.score || 5,
          deadline_reason: auditResult.reason || '',
        }) as any;
        setGoalId(goal.goal_id);
        await setActiveGoal(goal);
        setStep(2); // belief
      } catch (e: any) {
        Alert.alert('Error', e.message);
      } finally {
        setCreatingGoal(false);
      }
    }
  };

  const handleBeliefNext = async () => {
    if (beliefChoice) {
      await setBeliefSystem(beliefChoice);
      try { await api.updateUser({ belief_system: beliefChoice }); } catch {}
    }
    setStep(3);
  };

  const handleContactNext = async () => {
    if (contactName || contactPhone) {
      try {
        await api.updateUser({
          accountability_contact_name: contactName,
          accountability_contact_phone: contactPhone,
        });
      } catch {}
    }
    setStep(4);
  };

  const handleFinish = async () => {
    await setNotificationTime(notifTime);
    try { await api.updateUser({ journal_notification_time: notifTime }); } catch {}
    await setOnboarded();
    try { await loadApp(); } catch {}
    if (goalId) {
      router.replace(`/wellness-gate?goalId=${goalId}`);
    } else {
      router.replace('/(tabs)');
    }
  };

  // Step 0 — Splash
  if (step === 0) {
    return (
      <View style={styles.splashScreen}>
        <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
          <Text style={styles.splashName}>ARMAAN</Text>
          <Text style={styles.splashTagline}>The only app that refuses{'\n'}to let you stay the same.</Text>
          <TouchableOpacity testID="begin-btn" onPress={() => setStep(1)}>
            <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Begin</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  }

  // Step 1 — Goal Entry
  if (step === 1) {
    return (
      <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
        <SafeAreaView style={styles.flex}>
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={styles.stepContainer} keyboardShouldPersistTaps="handled">
              <TypewriterText
                text="What is the one thing you will finish no matter what?"
                style={styles.stepQuestion}
              />
              <TextInput
                testID="onboarding-goal-input"
                style={styles.goalInput}
                placeholder="Type your goal here..."
                placeholderTextColor={COLORS.textMuted}
                value={goalText}
                onChangeText={setGoalText}
                multiline
              />
              <TextInput
                testID="onboarding-deadline-input"
                style={styles.deadlineInput}
                placeholder="Deadline  (DD/MM/YYYY)"
                placeholderTextColor={COLORS.textMuted}
                value={deadlineDisplay}
                onChangeText={handleDeadlineChange}
                keyboardType="numbers-and-punctuation"
              />

              {auditResult && (
                <View style={[styles.auditCard, { backgroundColor: auditResult.score >= 6 ? '#F0FDF4' : '#FFFBEB', borderColor: auditResult.score >= 6 ? '#86EFAC' : '#FDE68A' }]}>
                  <Text style={styles.auditScore}>Deadline confidence: {auditResult.score}/10</Text>
                  <Text style={styles.auditReason}>{auditResult.reason}</Text>
                </View>
              )}

              <TouchableOpacity testID="goal-next-btn" onPress={handleAuditOrNext} disabled={auditing || creatingGoal}>
                <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryButton}>
                  {auditing || creatingGoal ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {auditResult ? 'Lock My Goal →' : 'Set My Goal →'}
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  // Step 2 — Belief System
  if (step === 2) {
    return (
      <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
        <SafeAreaView style={styles.flex}>
          <ScrollView contentContainerStyle={styles.stepContainer}>
            <Text style={styles.stepTitle}>Do you draw strength from any faith or philosophy?</Text>
            <Text style={styles.stepSubtitle}>This shapes how ARMAAN speaks to you. Optional.</Text>
            <View style={styles.beliefGrid}>
              {BELIEF_OPTIONS.map(opt => (
                <TouchableOpacity
                  testID={`belief-${opt}`}
                  key={opt}
                  style={[styles.beliefPill, beliefChoice === opt && styles.beliefPillActive]}
                  onPress={() => setBeliefChoice(opt === beliefChoice ? '' : opt)}
                >
                  <Text style={[styles.beliefPillText, beliefChoice === opt && styles.beliefPillTextActive]}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity testID="belief-next-btn" onPress={handleBeliefNext}>
              <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>{beliefChoice ? 'Continue →' : 'Skip →'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  // Step 3 — Accountability Contact
  if (step === 3) {
    return (
      <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
        <SafeAreaView style={styles.flex}>
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={styles.stepContainer} keyboardShouldPersistTaps="handled">
              <Text style={styles.stepTitle}>Who holds you accountable?</Text>
              <Text style={styles.stepSubtitle}>One person. They'll know when you miss. That's the point.</Text>
              <TextInput
                testID="contact-name-input"
                style={styles.textInput}
                placeholder="Their name"
                placeholderTextColor={COLORS.textMuted}
                value={contactName}
                onChangeText={setContactName}
              />
              <TextInput
                testID="contact-phone-input"
                style={styles.textInput}
                placeholder="Their WhatsApp number"
                placeholderTextColor={COLORS.textMuted}
                value={contactPhone}
                onChangeText={setContactPhone}
                keyboardType="phone-pad"
              />
              <TouchableOpacity testID="contact-next-btn" onPress={handleContactNext}>
                <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>{(contactName || contactPhone) ? 'Lock It In →' : 'Skip →'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  // Step 4 — Notification time
  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.stepContainer}>
          <Text style={styles.stepTitle}>When should I remind you to journal?</Text>
          <Text style={styles.stepSubtitle}>Your evening reflection. Choose a time that works.</Text>
          <View style={styles.timeGrid}>
            {NOTIFICATION_HOURS.map(h => (
              <TouchableOpacity
                testID={`time-${h}`}
                key={h}
                style={[styles.timePill, notifTime === h && styles.timePillActive]}
                onPress={() => setNotifTime(h)}
              >
                <Text style={[styles.timePillText, notifTime === h && styles.timePillTextActive]}>{h}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity testID="finish-onboarding-btn" onPress={handleFinish}>
            <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Start My Mission →</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  splashScreen: {
    flex: 1,
    backgroundColor: COLORS.bgExecute,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  splashName: {
    fontFamily: FONTS.heading,
    fontSize: 48,
    color: '#fff',
    letterSpacing: 8,
    marginBottom: SPACING.m,
  },
  splashTagline: {
    fontFamily: FONTS.body,
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: SPACING.xxl,
  },
  stepContainer: {
    flexGrow: 1,
    paddingHorizontal: SPACING.l,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xxl,
  },
  stepQuestion: {
    fontFamily: FONTS.heading,
    fontSize: 26,
    color: COLORS.textDark,
    lineHeight: 36,
    marginBottom: SPACING.xl,
    textAlign: 'center',
  },
  stepTitle: {
    fontFamily: FONTS.heading,
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: SPACING.s,
  },
  stepSubtitle: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.textMuted,
    marginBottom: SPACING.xl,
    lineHeight: 22,
  },
  goalInput: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    padding: SPACING.m,
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: SPACING.m,
  },
  deadlineInput: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.m,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: SPACING.m,
  },
  textInput: {
    backgroundColor: '#fff',
    borderRadius: RADIUS.m,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.m,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: SPACING.m,
  },
  auditCard: {
    borderRadius: RADIUS.m,
    borderWidth: 1,
    padding: SPACING.m,
    marginBottom: SPACING.m,
  },
  auditScore: { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textPrimary, marginBottom: 4 },
  auditReason: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
  primaryButton: {
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  primaryButtonText: { fontFamily: FONTS.heading, fontSize: 16, color: '#fff', letterSpacing: 0.3 },
  beliefGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.s, marginBottom: SPACING.xl },
  beliefPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    backgroundColor: '#fff',
  },
  beliefPillActive: { backgroundColor: COLORS.violet, borderColor: COLORS.violet },
  beliefPillText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary },
  beliefPillTextActive: { color: '#fff' },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.s, marginBottom: SPACING.xl },
  timePill: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
    backgroundColor: '#fff',
  },
  timePillActive: { backgroundColor: COLORS.violet, borderColor: COLORS.violet },
  timePillText: { fontFamily: FONTS.mono, fontSize: 14, color: COLORS.textSecondary },
  timePillTextActive: { color: '#fff' },
});
