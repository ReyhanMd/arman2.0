import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAppContext } from '../src/context/AppContext';
import { isOnboarded } from '../src/utils/storage';
import { COLORS } from '../src/utils/theme';

export default function Index() {
  const router = useRouter();
  const { isLoading, activeGoal } = useAppContext();

  useEffect(() => {
    if (isLoading) return;
    const check = async () => {
      const onboarded = await isOnboarded();
      if (!onboarded) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)');
      }
    };
    check();
  }, [isLoading]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={COLORS.violet} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
