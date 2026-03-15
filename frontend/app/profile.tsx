import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, CheckCircle, Circle, Brain } from 'lucide-react-native';
import { api } from '../src/utils/api';
import { useAppContext } from '../src/context/AppContext';
import { agencyScoreColor, COLORS, FONTS, SPACING, RADIUS, SHADOW, GRADIENTS } from '../src/utils/theme';

export default function Profile() {
  const router = useRouter();
  const { agencyScore, userId } = useAppContext();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const data = await api.getProfile() as any;
      setProfile(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProfile(); }, []);

  const ringColor = agencyScoreColor(agencyScore);
  const score = profile?.agency_score ?? agencyScore;

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator color={COLORS.violet} size="large" />
      </View>
    );
  }

  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <View style={styles.header}>
          <TouchableOpacity testID="back-from-profile-btn" onPress={() => router.back()}>
            <ChevronLeft size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* Agency Score */}
          <LinearGradient colors={['rgba(167,139,250,0.12)', 'rgba(125,211,252,0.08)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.scoreCard}>
            <Text style={styles.scoreLabel}>Agency Score</Text>
            <Text style={[styles.scoreNumber, { color: ringColor }]}>{score}</Text>
            <Text style={styles.scoreHint}>
              Goes up when you complete tasks and journal honestly.{'\n'}Goes down only when you go silent for 3+ days.
            </Text>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{profile?.journal_count || 0}</Text>
                <Text style={styles.statLabel}>Journals</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{profile?.wellness_sessions || 0}</Text>
                <Text style={styles.statLabel}>Sessions</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{profile?.goals?.filter((g: any) => g.status === 'active').length || 0}</Text>
                <Text style={styles.statLabel}>Active Goals</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Goals */}
          {/* Admin Button */}
          <TouchableOpacity
            testID="go-to-admin-btn"
            style={styles.adminBtn}
            onPress={() => router.push('/admin')}
          >
            <LinearGradient colors={['#1F1F2E', '#2D2D42']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.adminBtnInner}>
              <Brain size={18} color={COLORS.coral} />
              <View style={styles.adminBtnText}>
                <Text style={styles.adminBtnTitle}>Admin Intelligence</Text>
                <Text style={styles.adminBtnSub}>Goals · Tasks · Journal · Anomaly Analysis</Text>
              </View>
              <Text style={styles.adminArrow}>→</Text>
            </LinearGradient>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>All Goals</Text>
          {(profile?.goals || []).length === 0 && (
            <Text style={styles.emptyText}>No goals yet. Set your first one.</Text>
          )}
          {(profile?.goals || []).map((goal: any) => (
            <View key={goal.goal_id} style={styles.goalCard}>
              <TouchableOpacity
                testID={`goal-expand-${goal.goal_id}`}
                onPress={() => setExpandedGoal(expandedGoal === goal.goal_id ? null : goal.goal_id)}
                style={styles.goalHeader}
              >
                <View style={styles.goalTitleRow}>
                  <View style={[styles.goalStatusDot, { backgroundColor: goal.status === 'active' ? COLORS.mint : COLORS.textMuted }]} />
                  <Text style={styles.goalTitle} numberOfLines={2}>{goal.title}</Text>
                </View>
                <View style={styles.goalMeta}>
                  <Text style={styles.goalDeadline}>{new Date(goal.deadline).toLocaleDateString()}</Text>
                  <Text style={styles.goalProgress}>{goal.progress_percent || 0}%</Text>
                </View>
              </TouchableOpacity>

              {expandedGoal === goal.goal_id && (
                <View style={styles.goalExpanded}>
                  {/* Tasks */}
                  {(goal.tasks || []).map((task: any) => (
                    <View key={task.task_id} style={styles.taskRow}>
                      {task.status === 'completed' ? (
                        <CheckCircle size={14} color={COLORS.mint} />
                      ) : (
                        <Circle size={14} color={COLORS.textMuted} />
                      )}
                      <Text style={[styles.taskTitle, task.status === 'completed' && styles.taskDone]}>
                        {task.title}
                      </Text>
                    </View>
                  ))}

                  {/* Anomalies */}
                  {(goal.anomalies || []).length > 0 && (
                    <>
                      <Text style={styles.anomalyHeader}>⚠ Anomalies</Text>
                      {(goal.anomalies || []).map((a: any, i: number) => (
                        <Text key={i} style={styles.anomalyItem}>• {a.threat}</Text>
                      ))}
                    </>
                  )}
                </View>
              )}
            </View>
          ))}
        </ScrollView>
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
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.m,
  },
  headerTitle: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textPrimary },
  container: { paddingHorizontal: SPACING.l, paddingBottom: 100 },
  scoreCard: {
    borderRadius: RADIUS.l,
    padding: SPACING.l,
    marginBottom: SPACING.l,
    borderWidth: 1,
    borderColor: COLORS.borderCard,
  },
  scoreLabel: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted, letterSpacing: 1.5, marginBottom: SPACING.s },
  scoreNumber: { fontFamily: FONTS.mono, fontSize: 56, fontWeight: '700', marginBottom: SPACING.s },
  scoreHint: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, lineHeight: 20, marginBottom: SPACING.l },
  statsRow: { flexDirection: 'row', gap: SPACING.xl },
  stat: { alignItems: 'center' },
  statNum: { fontFamily: FONTS.mono, fontSize: 20, color: COLORS.textPrimary, fontWeight: '700' },
  statLabel: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted },
  sectionTitle: { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textPrimary, marginBottom: SPACING.m },
  emptyText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, marginBottom: SPACING.l },
  goalCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.borderCard,
    marginBottom: SPACING.m,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  goalHeader: { padding: SPACING.m },
  goalTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.s, marginBottom: SPACING.s },
  goalStatusDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  goalTitle: { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textPrimary, flex: 1 },
  goalMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  goalDeadline: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  goalProgress: { fontFamily: FONTS.mono, fontSize: 12, color: COLORS.violet },
  goalExpanded: {
    padding: SPACING.m,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(167,139,250,0.1)',
  },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: SPACING.s },
  taskTitle: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  taskDone: { textDecorationLine: 'line-through', color: COLORS.textMuted },
  anomalyHeader: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted, marginTop: SPACING.s, marginBottom: SPACING.s, letterSpacing: 0.5 },
  anomalyItem: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, marginBottom: 2 },
  adminBtn: { marginBottom: SPACING.l, borderRadius: RADIUS.l, overflow: 'hidden' },
  adminBtnInner: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, gap: SPACING.m, borderRadius: RADIUS.l },
  adminBtnText: { flex: 1 },
  adminBtnTitle: { fontFamily: FONTS.heading, fontSize: 15, color: '#fff' },
  adminBtnSub: { fontFamily: FONTS.body, fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  adminArrow: { fontFamily: FONTS.mono, fontSize: 16, color: COLORS.coral },
});
