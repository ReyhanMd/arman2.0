import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  BackHandler, Dimensions, Alert, Animated,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useAppContext } from '../../src/context/AppContext';
import { api } from '../../src/utils/api';
import { COLORS, FONTS, SPACING } from '../../src/utils/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { GRADIENTS } from '../../src/utils/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const CIRCLE_SIZE = Math.min(SCREEN_W * 0.75, 280);
const RADIUS = (CIRCLE_SIZE - 16) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ExecuteTab() {
  const router = useRouter();
  const { activeGoal, isTimerRunning, setIsTimerRunning, refreshGoal, agencyScore } = useAppContext();

  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [taskStarted, setTaskStarted] = useState(false);
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);

  const timerRef = useRef<any>(null);
  const progressAnim = useRef(new Animated.Value(1)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  const pendingTasks = activeGoal?.tasks?.filter((t: any) => t.status === 'pending') || [];
  const currentTask = pendingTasks[currentTaskIndex] || pendingTasks[0] || null;
  const allTasks = activeGoal?.tasks || [];

  const startTimer = useCallback((durationMinutes: number) => {
    const secs = durationMinutes * 60;
    setTimeLeft(secs);
    setTotalTime(secs);
    setTaskStarted(true);
    setIsTimerRunning(true);
    setIsPaused(false);
    progressAnim.setValue(1);

    animRef.current = Animated.timing(progressAnim, {
      toValue: 0,
      duration: secs * 1000,
      useNativeDriver: false,
    });
    animRef.current.start(({ finished }) => {
      if (finished) {
        setIsTimerRunning(false);
      }
    });
  }, [progressAnim, setIsTimerRunning]);

  useEffect(() => {
    if (!taskStarted || isPaused) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setIsTimerRunning(false);
          setTaskStarted(false);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          if (currentTask) {
            router.push(`/debrief?taskId=${currentTask.task_id}&goalId=${activeGoal?.goal_id}`);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [taskStarted, isPaused]);

  // Intercept back button when timer is running
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isTimerRunning) return true;
      return false;
    });
    return () => handler.remove();
  }, [isTimerRunning]);

  const handlePause = () => {
    setIsPaused(p => !p);
    if (!isPaused) {
      clearInterval(timerRef.current);
      animRef.current?.stop();
    } else {
      // Resume animation
      const remainingFraction = timeLeft / totalTime;
      animRef.current = Animated.timing(progressAnim, {
        toValue: 0,
        duration: timeLeft * 1000,
        useNativeDriver: false,
      });
      animRef.current.start();
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSkip = () => {
    Alert.alert(
      'Skip this task?',
      'This will mark the task as skipped.',
      [
        { text: 'Keep going', style: 'cancel' },
        {
          text: 'Skip', style: 'destructive',
          onPress: async () => {
            clearInterval(timerRef.current);
            animRef.current?.stop();
            setTaskStarted(false);
            setIsTimerRunning(false);
            if (currentTask) {
              await api.updateTask(currentTask.task_id, { status: 'skipped' });
              await refreshGoal();
            }
          },
        },
      ]
    );
  };

  const handleDone = async () => {
    clearInterval(timerRef.current);
    animRef.current?.stop();
    setTaskStarted(false);
    setIsTimerRunning(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (currentTask) {
      router.push(`/debrief?taskId=${currentTask.task_id}&goalId=${activeGoal?.goal_id}`);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0],
  });

  const AnimatedCircle = Animated.createAnimatedComponent(Circle);

  // No active goal
  if (!activeGoal || pendingTasks.length === 0) {
    return (
      <LinearGradient colors={GRADIENTS.page} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={styles.flex}>
        <SafeAreaView style={styles.flex}>
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No active task</Text>
            <Text style={styles.emptySubtext}>
              {!activeGoal ? 'Set a goal first.' : 'All tasks for this goal are done.'}
            </Text>
            <TouchableOpacity testID="go-to-mission-btn" onPress={() => router.push('/(tabs)')}>
              <Text style={styles.ghostLink}>
                {!activeGoal ? 'Set a goal →' : 'Back to Mission →'}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const taskNumber = allTasks.findIndex((t: any) => t.task_id === currentTask?.task_id) + 1;

  return (
    <View style={styles.darkScreen}>
      {!taskStarted ? (
        /* Ready to start state */
        <SafeAreaView style={styles.readyContainer}>
          <Text style={styles.readyLabel}>NEXT TASK</Text>
          <Text style={styles.readyTitle}>{currentTask?.title}</Text>
          <Text style={styles.readyDuration}>{currentTask?.duration_minutes} min</Text>
          <TouchableOpacity
            testID="begin-task-btn"
            onPress={() => startTimer(currentTask?.duration_minutes || 25)}
          >
            <View style={styles.beginButton}>
              <Text style={styles.beginButtonText}>BEGIN</Text>
            </View>
          </TouchableOpacity>
        </SafeAreaView>
      ) : (
        /* Active timer state */
        <View style={styles.timerContainer}>
          {/* SVG Timer Circle */}
          <View style={styles.circleWrapper}>
            <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} style={styles.svg}>
              {/* Background circle */}
              <Circle
                cx={CIRCLE_SIZE / 2}
                cy={CIRCLE_SIZE / 2}
                r={RADIUS}
                stroke="#1E1E2E"
                strokeWidth={8}
                fill="none"
              />
              {/* Progress circle */}
              <AnimatedCircle
                cx={CIRCLE_SIZE / 2}
                cy={CIRCLE_SIZE / 2}
                r={RADIUS}
                stroke={COLORS.coral}
                strokeWidth={8}
                fill="none"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation={-90}
                origin={`${CIRCLE_SIZE / 2}, ${CIRCLE_SIZE / 2}`}
              />
            </Svg>
            <View style={styles.timerInner}>
              <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
            </View>
          </View>

          {/* Task Info */}
          <Text style={styles.taskName} numberOfLines={2}>{currentTask?.title}</Text>
          <Text style={styles.taskProgress}>
            Task {taskNumber} of {allTasks.length}
          </Text>

          {/* Controls */}
          <View style={styles.controls}>
            <TouchableOpacity testID="pause-btn" onPress={handlePause} style={styles.controlBtn}>
              <Text style={styles.controlText}>{isPaused ? 'Resume' : 'Pause'}</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="skip-btn" onPress={handleSkip} style={styles.controlBtn}>
              <Text style={styles.controlText}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="done-btn" onPress={handleDone} style={styles.controlBtn}>
              <Text style={styles.doneText}>Done ✓</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  darkScreen: { flex: 1, backgroundColor: COLORS.bgExecute },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.textPrimary, marginBottom: 8 },
  emptySubtext: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.l },
  ghostLink: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.violet, textDecorationLine: 'underline' },
  readyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  readyLabel: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 3,
    marginBottom: SPACING.m,
  },
  readyTitle: {
    fontFamily: FONTS.heading,
    fontSize: 24,
    color: '#fff',
    textAlign: 'center',
    marginBottom: SPACING.s,
    lineHeight: 32,
  },
  readyDuration: {
    fontFamily: FONTS.mono,
    fontSize: 14,
    color: 'rgba(255,255,255,0.4)',
    marginBottom: SPACING.xxl,
  },
  beginButton: {
    borderWidth: 1,
    borderColor: COLORS.coral,
    borderRadius: 50,
    paddingHorizontal: 48,
    paddingVertical: 16,
  },
  beginButtonText: {
    fontFamily: FONTS.mono,
    fontSize: 18,
    color: COLORS.coral,
    letterSpacing: 4,
  },
  timerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.l,
  },
  circleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  svg: {},
  timerInner: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontFamily: FONTS.mono,
    fontSize: 36,
    color: '#fff',
    letterSpacing: 2,
  },
  taskName: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginBottom: SPACING.s,
    paddingHorizontal: SPACING.l,
    lineHeight: 26,
  },
  taskProgress: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: '#4B5563',
    marginBottom: SPACING.xxl,
    letterSpacing: 0.5,
  },
  controls: {
    flexDirection: 'row',
    gap: SPACING.xl,
    alignItems: 'center',
  },
  controlBtn: { padding: SPACING.s },
  controlText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: 'rgba(255,255,255,0.35)',
  },
  doneText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: 'rgba(252,165,165,0.8)',
  },
});
