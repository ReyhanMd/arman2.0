import { getUserId } from './storage';

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const userId = await getUserId();
  const url = `${BASE_URL}${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': userId,
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`API error ${res.status}: ${errorText}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Users
  initUser: (userId: string) =>
    request('/api/users/init', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    }),

  updateUser: (data: Record<string, any>) =>
    request('/api/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  getUser: () => request('/api/users/me'),

  // AI
  auditDeadline: (goal: string, deadline: string) =>
    request('/api/ai/audit-deadline', {
      method: 'POST',
      body: JSON.stringify({ goal, deadline }),
    }),

  generateMissionPlan: (data: {
    goal: string;
    deadline: string;
    confidence: number;
    weekly_load: string;
    hours_per_day: number;
    blockers: string;
    belief_system?: string;
  }) =>
    request('/api/ai/mission-plan', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  generateJournalSummary: (content: string, belief_system?: string) =>
    request('/api/ai/journal-summary', {
      method: 'POST',
      body: JSON.stringify({ content, belief_system }),
    }),

  generateFutureSimulation: (data: {
    goal: string;
    missed_tasks: number;
    days_remaining: number;
    what_it_means?: string;
  }) =>
    request('/api/ai/future-simulation', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Goals
  createGoal: (data: {
    title: string;
    deadline: string;
    deadline_score: number;
    deadline_reason: string;
  }) =>
    request('/api/goals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getGoals: () => request<any[]>('/api/goals'),

  getGoal: (goalId: string) => request<any>(`/api/goals/${goalId}`),

  updateGoal: (goalId: string, data: Record<string, any>) =>
    request(`/api/goals/${goalId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  saveTasksAndAnomalies: (
    goalId: string,
    data: { tasks: any[]; anomalies: any[]; accountability_message: string; accountability_contact?: string }
  ) =>
    request(`/api/goals/${goalId}/plan`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getTasks: (goalId: string) => request<any[]>(`/api/goals/${goalId}/tasks`),

  updateTask: (taskId: string, data: Record<string, any>) =>
    request(`/api/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Journal
  createJournalEntry: (content: string) =>
    request('/api/journal', {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  getJournalEntries: () => request<any[]>('/api/journal'),

  updateJournalEntry: (entryId: string, data: Record<string, any>) =>
    request(`/api/journal/${entryId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Agency Score
  getAgencyScore: () => request<{ score: number }>('/api/agency-score'),

  updateAgencyScore: (delta: number, reason: string) =>
    request('/api/agency-score/update', {
      method: 'POST',
      body: JSON.stringify({ delta, reason }),
    }),

  // Debrief
  submitDebrief: (data: {
    task_id: string;
    goal_id: string;
    completed_text: string;
    difficulty_text: string;
    proof: string;
    learning: string;
  }) =>
    request('/api/debrief', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Wellness
  getWellnessExercises: () => request<any[]>('/api/wellness/exercises'),

  recordWellnessSession: (exercise_id: string, exercise_type: string) =>
    request('/api/wellness/session', {
      method: 'POST',
      body: JSON.stringify({ exercise_id, exercise_type }),
    }),

  // Profile
  getProfile: () => request<any>('/api/profile'),

  getAdminAnalysis: () => request<any>('/api/admin/analysis'),
};
