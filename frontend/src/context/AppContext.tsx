import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getUserId, setActiveGoalId, getActiveGoalId } from '../utils/storage';
import { api } from '../utils/api';

interface Task {
  task_id: string;
  title: string;
  duration_minutes: number;
  task_type: string;
  status: string;
  order: number;
  deadline: string;
}

interface Goal {
  goal_id: string;
  title: string;
  deadline: string;
  status: string;
  progress_percent: number;
  consecutive_misses: number;
  tasks?: Task[];
  anomalies?: any[];
  accountability_message?: string;
}

interface AppContextType {
  userId: string | null;
  agencyScore: number;
  activeGoal: Goal | null;
  activeTask: Task | null;
  isTimerRunning: boolean;
  isLoading: boolean;
  setIsTimerRunning: (val: boolean) => void;
  setActiveTask: (task: Task | null) => void;
  refreshGoal: () => Promise<void>;
  refreshScore: () => Promise<void>;
  setActiveGoal: (goal: Goal | null) => void;
  loadApp: () => Promise<void>;
}

const AppContext = createContext<AppContextType>({
  userId: null,
  agencyScore: 50,
  activeGoal: null,
  activeTask: null,
  isTimerRunning: false,
  isLoading: true,
  setIsTimerRunning: () => {},
  setActiveTask: () => {},
  refreshGoal: async () => {},
  refreshScore: async () => {},
  setActiveGoal: () => {},
  loadApp: async () => {},
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [agencyScore, setAgencyScore] = useState(50);
  const [activeGoal, setActiveGoalState] = useState<Goal | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadApp = useCallback(async () => {
    try {
      setIsLoading(true);
      const uid = await getUserId();
      setUserId(uid);

      // Init user
      await api.initUser(uid);

      // Load score
      try {
        const scoreData = await api.getAgencyScore() as any;
        setAgencyScore(scoreData.score ?? 50);
      } catch {}

      // Load active goal
      const storedGoalId = await getActiveGoalId();
      if (storedGoalId) {
        try {
          const goal = await api.getGoal(storedGoalId) as Goal;
          if (goal && goal.status === 'active') {
            setActiveGoalState(goal);
          } else {
            await setActiveGoalId(null);
          }
        } catch {
          await setActiveGoalId(null);
        }
      } else {
        // Try to get most recent active goal
        try {
          const goals = await api.getGoals() as Goal[];
          const activeGoals = goals.filter(g => g.status === 'active');
          if (activeGoals.length > 0) {
            const goal = await api.getGoal(activeGoals[0].goal_id) as Goal;
            setActiveGoalState(goal);
            await setActiveGoalId(goal.goal_id);
          }
        } catch {}
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshGoal = useCallback(async () => {
    const storedGoalId = await getActiveGoalId();
    if (storedGoalId) {
      try {
        const goal = await api.getGoal(storedGoalId) as Goal;
        setActiveGoalState(goal);
      } catch {}
    }
  }, []);

  const refreshScore = useCallback(async () => {
    try {
      const scoreData = await api.getAgencyScore() as any;
      setAgencyScore(scoreData.score ?? 50);
    } catch {}
  }, []);

  const setActiveGoal = useCallback(async (goal: Goal | null) => {
    setActiveGoalState(goal);
    if (goal) {
      await setActiveGoalId(goal.goal_id);
    } else {
      await setActiveGoalId(null);
    }
  }, []);

  useEffect(() => {
    loadApp();
  }, []);

  return (
    <AppContext.Provider value={{
      userId,
      agencyScore,
      activeGoal,
      activeTask,
      isTimerRunning,
      isLoading,
      setIsTimerRunning,
      setActiveTask,
      refreshGoal,
      refreshScore,
      setActiveGoal: (goal) => setActiveGoal(goal),
      loadApp,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  return useContext(AppContext);
}
