import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, RefreshCw, CheckCircle2, Circle, AlertTriangle, TrendingUp, BookOpen, Zap } from 'lucide-react-native';
import { api } from '../src/utils/api';
import { agencyScoreColor, COLORS, FONTS, SPACING, RADIUS, GRADIENTS } from '../src/utils/theme';

export default function Admin() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const result = await api.getAdminAnalysis();
      setData(result);
    } catch (e) {
      console.error('Admin load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={COLORS.violet} size="large" />
        <Text style={styles.loaderText}>Analysing your patterns...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.loader}>
        <Text style={styles.loaderText}>Could not load data.</Text>
        <TouchableOpacity onPress={() => load()}>
          <Text style={styles.retryLink}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { user, goals, journals, stats, ai_insights, all_anomalies } = data;
  const scoreColor = agencyScoreColor(stats.agency_score);

  // Pending tasks across all goals
  const pendingTasks = goals.flatMap((g: any) =>
    (g.tasks || []).filter((t: any) => t.status === 'pending').map((t: any) => ({ ...t, goalTitle: g.title }))
  );

  // Recent mood tags with frequency
  const moodFreq: Record<string, number> = {};
  (stats.mood_tags || []).forEach((tag: string) => { moodFreq[tag] = (moodFreq[tag] || 0) + 1; });
  const topMoods = Object.entries(moodFreq).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity testID="back-admin-btn" onPress={() => router.back()} style={styles.backBtn}>
            <ChevronLeft size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Admin Intelligence</Text>
          <TouchableOpacity testID="refresh-admin-btn" onPress={() => load(true)} style={styles.refreshBtn}>
            <RefreshCw size={18} color={COLORS.violet} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={COLORS.violet} />}
        >
          {/* ── USER CONTEXT ─────────────────────────── */}
          <View style={styles.sectionLabel}><Text style={styles.sectionLabelText}>WHO YOU ARE</Text></View>
          <View style={styles.contextCard}>
            <View style={styles.contextRow}>
              <View style={styles.contextItem}>
                <Text style={[styles.bigNumber, { color: scoreColor }]}>{stats.agency_score}</Text>
                <Text style={styles.contextItemLabel}>Agency Score</Text>
              </View>
              <View style={styles.contextItem}>
                <Text style={styles.bigNumber}>{stats.completion_rate}%</Text>
                <Text style={styles.contextItemLabel}>Task Rate</Text>
              </View>
              <View style={styles.contextItem}>
                <Text style={styles.bigNumber}>{stats.journal_count}</Text>
                <Text style={styles.contextItemLabel}>Journals</Text>
              </View>
              <View style={styles.contextItem}>
                <Text style={styles.bigNumber}>{stats.wellness_sessions}</Text>
                <Text style={styles.contextItemLabel}>Wellness</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.userMetaRow}>
              {user.belief_system && (
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillText}>{user.belief_system}</Text>
                </View>
              )}
              <View style={styles.metaPill}>
                <Text style={styles.metaPillText}>{stats.active_goals} active {stats.active_goals === 1 ? 'goal' : 'goals'}</Text>
              </View>
              <View style={styles.metaPill}>
                <Text style={styles.metaPillText}>{stats.completed_tasks} done · {stats.skipped_tasks} skipped</Text>
              </View>
            </View>
          </View>

          {/* ── AI BEHAVIORAL SUMMARY ─────────────────── */}
          <View style={styles.sectionLabel}><Text style={styles.sectionLabelText}>AI READ ON YOU</Text></View>
          <View style={styles.aiCard}>
            <Text style={styles.aiSummaryText}>{ai_insights.behavioral_summary}</Text>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <TrendingUp size={14} color={COLORS.violet} />
              <Text style={styles.infoText}>{ai_insights.completion_pattern}</Text>
            </View>
          </View>

          {/* ── PENDING TO-DOs ────────────────────────── */}
          <View style={styles.sectionLabel}><Text style={styles.sectionLabelText}>PENDING TASKS ({pendingTasks.length})</Text></View>
          {pendingTasks.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No pending tasks. Set a goal to generate tasks.</Text>
            </View>
          ) : (
            <View style={styles.tasksCard}>
              {pendingTasks.slice(0, 10).map((task: any, i: number) => (
                <View key={task.task_id || i} style={[styles.taskRow, i < pendingTasks.length - 1 && styles.taskRowBorder]}>
                  <Circle size={16} color={COLORS.textMuted} />
                  <View style={styles.taskInfo}>
                    <Text style={styles.taskTitle}>{task.title}</Text>
                    <Text style={styles.taskMeta}>{task.goalTitle?.slice(0, 30)}... · {task.duration_minutes}m</Text>
                  </View>
                  <View style={[styles.typePill, { backgroundColor: task.task_type === 'digital' ? '#DBEAFE' : task.task_type === 'physical' ? '#D1FAE5' : '#EDE9FE' }]}>
                    <Text style={[styles.typeText, { color: task.task_type === 'digital' ? COLORS.blue : task.task_type === 'physical' ? '#059669' : COLORS.violet }]}>
                      {task.task_type}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* ── GOALS OVERVIEW ────────────────────────── */}
          <View style={styles.sectionLabel}><Text style={styles.sectionLabelText}>ALL GOALS ({goals.length})</Text></View>
          {goals.length === 0 ? (
            <View style={styles.emptyCard}><Text style={styles.emptyText}>No goals yet.</Text></View>
          ) : (
            <View style={styles.goalsCard}>
              {goals.map((goal: any, i: number) => {
                const done = (goal.tasks || []).filter((t: any) => t.status === 'completed').length;
                const total = (goal.tasks || []).length;
                const pct = total > 0 ? Math.round(done / total * 100) : 0;
                return (
                  <View key={goal.goal_id} style={[styles.goalRow, i < goals.length - 1 && styles.taskRowBorder]}>
                    <View style={[styles.goalDot, { backgroundColor: goal.status === 'active' ? COLORS.mint : COLORS.textMuted }]} />
                    <View style={styles.goalInfo}>
                      <Text style={styles.goalTitle} numberOfLines={1}>{goal.title}</Text>
                      <View style={styles.goalProgressRow}>
                        <View style={styles.goalBarBg}>
                          <LinearGradient
                            colors={GRADIENTS.primary}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                            style={[styles.goalBarFill, { width: `${pct}%` }]}
                          />
                        </View>
                        <Text style={styles.goalPct}>{pct}%</Text>
                      </View>
                    </View>
                    <Text style={styles.goalStatus}>{goal.status}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* ── ANOMALY ANALYSIS ─────────────────────── */}
          <View style={styles.sectionLabel}><Text style={styles.sectionLabelText}>ANOMALY ANALYSIS</Text></View>
          <View style={styles.anomalyCard}>
            {ai_insights.anomaly_analysis?.map((a: any, i: number) => (
              <View key={i} style={[styles.anomalyItem, i < ai_insights.anomaly_analysis.length - 1 && styles.taskRowBorder]}>
                <View style={styles.anomalyHeader}>
                  <AlertTriangle size={14} color="#F59E0B" />
                  <Text style={styles.anomalyPattern}>{a.pattern}</Text>
                </View>
                <Text style={styles.anomalyEvidence}>Evidence: {a.evidence}</Text>
                <Text style={styles.anomalyIntervention}>→ {a.intervention}</Text>
              </View>
            ))}
          </View>

          {/* Stated anomalies from goals */}
          {all_anomalies.length > 0 && (
            <>
              <Text style={styles.subSectionLabel}>Stated blockers across goals</Text>
              <View style={styles.statedCard}>
                {all_anomalies.slice(0, 6).map((a: any, i: number) => (
                  <View key={i} style={styles.statedRow}>
                    <Text style={styles.statedThreat}>• {a.threat}</Text>
                    <Text style={styles.statedCounter}>↳ {a.counter_move}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* ── KEY INSIGHTS ─────────────────────────── */}
          <View style={styles.sectionLabel}><Text style={styles.sectionLabelText}>KEY INSIGHTS</Text></View>
          <View style={styles.insightGrid}>
            <View style={styles.insightCard}>
              <Text style={styles.insightIcon}>✓</Text>
              <Text style={styles.insightLabel}>What's Working</Text>
              <Text style={styles.insightText}>{ai_insights.whats_working}</Text>
            </View>
            <View style={[styles.insightCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
              <Text style={styles.insightIcon}>◎</Text>
              <Text style={styles.insightLabel}>Blind Spot</Text>
              <Text style={styles.insightText}>{ai_insights.blind_spot}</Text>
            </View>
          </View>

          {/* Next Action */}
          <View style={styles.nextActionCard}>
            <Text style={styles.nextActionLabel}>ONE THING RIGHT NOW</Text>
            <Text style={styles.nextActionText}>{ai_insights.next_action}</Text>
            <TouchableOpacity testID="go-execute-from-admin" onPress={() => router.push('/(tabs)/execute')}>
              <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.executeBtn}>
                <Text style={styles.executeBtnText}>Go Execute →</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* ── JOURNAL FEED ─────────────────────────── */}
          {journals.length > 0 && (
            <>
              <View style={styles.sectionLabel}><Text style={styles.sectionLabelText}>RECENT JOURNALS ({journals.length})</Text></View>

              {/* Mood trend */}
              {topMoods.length > 0 && (
                <View style={styles.moodRow}>
                  {topMoods.map(([tag, count], i) => (
                    <View key={i} style={styles.moodChip}>
                      <Text style={styles.moodChipText}>{tag}</Text>
                      <Text style={styles.moodChipCount}>{count}</Text>
                    </View>
                  ))}
                </View>
              )}

              {journals.slice(0, 5).map((j: any, i: number) => (
                <View key={j.entry_id} style={styles.journalCard}>
                  <View style={styles.journalDateRow}>
                    <BookOpen size={12} color={COLORS.violet} />
                    <Text style={styles.journalDate}>{new Date(j.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
                    <View style={styles.journalTagRow}>
                      {(j.mood_tags || []).slice(0, 2).map((tag: string, ti: number) => (
                        <View key={ti} style={styles.journalTag}>
                          <Text style={styles.journalTagText}>{tag}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                  {j.ai_summary && <Text style={styles.journalSummary}>{j.ai_summary}</Text>}
                  <Text style={styles.journalContent} numberOfLines={3}>{j.content}</Text>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loader: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loaderText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted },
  retryLink: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.violet, textDecorationLine: 'underline' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.m, paddingVertical: SPACING.m },
  backBtn: { padding: 4 },
  refreshBtn: { padding: 4 },
  headerTitle: { flex: 1, fontFamily: FONTS.heading, fontSize: 18, color: COLORS.textPrimary, textAlign: 'center' },
  container: { paddingHorizontal: SPACING.l, paddingBottom: 100 },

  sectionLabel: { marginBottom: SPACING.s, marginTop: SPACING.m },
  sectionLabelText: { fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textMuted, letterSpacing: 2 },
  subSectionLabel: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, marginTop: SPACING.s, marginBottom: SPACING.s },

  // Context card
  contextCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: RADIUS.l, borderWidth: 1, borderColor: 'rgba(167,139,250,0.15)', padding: SPACING.m, marginBottom: SPACING.s },
  contextRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: SPACING.m },
  contextItem: { alignItems: 'center' },
  bigNumber: { fontFamily: FONTS.mono, fontSize: 22, color: COLORS.textPrimary, fontWeight: '700' },
  contextItemLabel: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: 'rgba(167,139,250,0.1)', marginBottom: SPACING.m },
  userMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.s },
  metaPill: { backgroundColor: 'rgba(167,139,250,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  metaPillText: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.violet },

  // AI card
  aiCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: RADIUS.l, borderWidth: 1, borderColor: 'rgba(167,139,250,0.15)', padding: SPACING.m, marginBottom: SPACING.s },
  aiSummaryText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary, lineHeight: 22, marginBottom: SPACING.m, fontStyle: 'italic' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  infoText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, flex: 1, lineHeight: 18 },

  // Tasks
  emptyCard: { backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: RADIUS.m, padding: SPACING.m, marginBottom: SPACING.s },
  emptyText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted },
  tasksCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: RADIUS.l, borderWidth: 1, borderColor: 'rgba(167,139,250,0.15)', overflow: 'hidden', marginBottom: SPACING.s },
  taskRow: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, gap: SPACING.s },
  taskRowBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(167,139,250,0.08)' },
  taskInfo: { flex: 1 },
  taskTitle: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textPrimary },
  taskMeta: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  typePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill },
  typeText: { fontFamily: FONTS.body, fontSize: 10 },

  // Goals
  goalsCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: RADIUS.l, borderWidth: 1, borderColor: 'rgba(167,139,250,0.15)', overflow: 'hidden', marginBottom: SPACING.s },
  goalRow: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, gap: SPACING.s },
  goalDot: { width: 8, height: 8, borderRadius: 4 },
  goalInfo: { flex: 1 },
  goalTitle: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textPrimary, marginBottom: 4 },
  goalProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goalBarBg: { flex: 1, height: 3, backgroundColor: 'rgba(167,139,250,0.15)', borderRadius: 2, overflow: 'hidden' },
  goalBarFill: { height: '100%', borderRadius: 2 },
  goalPct: { fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textMuted, width: 30, textAlign: 'right' },
  goalStatus: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted },

  // Anomaly analysis
  anomalyCard: { backgroundColor: '#FFFBEB', borderRadius: RADIUS.l, borderWidth: 1, borderColor: '#FDE68A', overflow: 'hidden', marginBottom: SPACING.s },
  anomalyItem: { padding: SPACING.m },
  anomalyHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 4 },
  anomalyPattern: { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.textPrimary, flex: 1, lineHeight: 18 },
  anomalyEvidence: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, marginBottom: 4, marginLeft: 20 },
  anomalyIntervention: { fontFamily: FONTS.body, fontSize: 12, color: '#92400E', marginLeft: 20 },
  statedCard: { backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: RADIUS.m, borderWidth: 1, borderColor: 'rgba(167,139,250,0.1)', padding: SPACING.m, marginBottom: SPACING.s },
  statedRow: { marginBottom: SPACING.s },
  statedThreat: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  statedCounter: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginLeft: 8 },

  // Insights grid
  insightGrid: { flexDirection: 'row', gap: SPACING.s, marginBottom: SPACING.s },
  insightCard: { flex: 1, backgroundColor: '#F0FDF4', borderRadius: RADIUS.l, borderWidth: 1, borderColor: '#86EFAC', padding: SPACING.m },
  insightIcon: { fontSize: 16, color: COLORS.mint, marginBottom: 4 },
  insightLabel: { fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textMuted, letterSpacing: 0.5, marginBottom: 4 },
  insightText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, lineHeight: 17 },

  // Next action
  nextActionCard: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: RADIUS.l, borderWidth: 1, borderColor: 'rgba(167,139,250,0.2)', padding: SPACING.l, marginBottom: SPACING.m },
  nextActionLabel: { fontFamily: FONTS.mono, fontSize: 10, color: COLORS.violet, letterSpacing: 1.5, marginBottom: SPACING.s },
  nextActionText: { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.textPrimary, lineHeight: 24, marginBottom: SPACING.l },
  executeBtn: { borderRadius: RADIUS.pill, paddingVertical: 14, alignItems: 'center' },
  executeBtnText: { fontFamily: FONTS.heading, fontSize: 15, color: '#fff' },

  // Journal feed
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: SPACING.m },
  moodChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(167,139,250,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  moodChipText: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.violet },
  moodChipCount: { fontFamily: FONTS.mono, fontSize: 10, color: COLORS.violetLight },
  journalCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: RADIUS.l, borderWidth: 1, borderColor: 'rgba(167,139,250,0.1)', padding: SPACING.m, marginBottom: SPACING.s },
  journalDateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.s },
  journalDate: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted },
  journalTagRow: { flexDirection: 'row', gap: 4, flex: 1, justifyContent: 'flex-end' },
  journalTag: { backgroundColor: 'rgba(167,139,250,0.1)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.pill },
  journalTagText: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.violet },
  journalSummary: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.violet, fontStyle: 'italic', lineHeight: 20, marginBottom: SPACING.s },
  journalContent: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
});
