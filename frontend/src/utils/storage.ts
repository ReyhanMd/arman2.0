import AsyncStorage from '@react-native-async-storage/async-storage';

// Simple UUID v4 generator (no external dependency)
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const KEYS = {
  USER_ID: 'armaan_user_id',
  ONBOARDED: 'armaan_onboarded',
  WISPR_TIP_SHOWN: 'armaan_wispr_tip_shown',
  ACTIVE_GOAL_ID: 'armaan_active_goal_id',
  BELIEF_SYSTEM: 'armaan_belief_system',
  NOTIFICATION_TIME: 'armaan_notification_time',
};

export async function getUserId(): Promise<string> {
  try {
    let userId = await AsyncStorage.getItem(KEYS.USER_ID);
    if (!userId) {
      userId = `user_${generateUUID().replace(/-/g, '').slice(0, 12)}`;
      await AsyncStorage.setItem(KEYS.USER_ID, userId);
    }
    return userId;
  } catch {
    return `user_${generateUUID().replace(/-/g, '').slice(0, 12)}`;
  }
}

export async function isOnboarded(): Promise<boolean> {
  const val = await AsyncStorage.getItem(KEYS.ONBOARDED);
  return val === 'true';
}

export async function setOnboarded(): Promise<void> {
  await AsyncStorage.setItem(KEYS.ONBOARDED, 'true');
}

export async function isWisprTipShown(): Promise<boolean> {
  const val = await AsyncStorage.getItem(KEYS.WISPR_TIP_SHOWN);
  return val === 'true';
}

export async function setWisprTipShown(): Promise<void> {
  await AsyncStorage.setItem(KEYS.WISPR_TIP_SHOWN, 'true');
}

export async function getActiveGoalId(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.ACTIVE_GOAL_ID);
}

export async function setActiveGoalId(id: string | null): Promise<void> {
  if (id) {
    await AsyncStorage.setItem(KEYS.ACTIVE_GOAL_ID, id);
  } else {
    await AsyncStorage.removeItem(KEYS.ACTIVE_GOAL_ID);
  }
}

export async function getBeliefSystem(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.BELIEF_SYSTEM);
}

export async function setBeliefSystem(belief: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.BELIEF_SYSTEM, belief);
}

export async function getNotificationTime(): Promise<string> {
  const val = await AsyncStorage.getItem(KEYS.NOTIFICATION_TIME);
  return val || '21:00';
}

export async function setNotificationTime(time: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.NOTIFICATION_TIME, time);
}
