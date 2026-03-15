import { Tabs, useRouter } from 'expo-router';
import { TouchableOpacity, View, StyleSheet, Platform } from 'react-native';
import { Zap, Timer, BookOpen, Image as ImageIcon, Leaf } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '../../src/context/AppContext';
import { COLORS } from '../../src/utils/theme';

function TabBarIcon({ Icon, focused }: { Icon: any; focused: boolean }) {
  return (
    <View style={styles.iconWrapper}>
      <Icon size={22} color={focused ? COLORS.violet : COLORS.navInactive} strokeWidth={focused ? 2.5 : 1.8} />
      {focused && <View style={styles.dot} />}
    </View>
  );
}

export default function TabLayout() {
  const { isTimerRunning } = useAppContext();
  const insets = useSafeAreaInsets();

  const tabBarStyle = isTimerRunning
    ? { display: 'none' as const }
    : {
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(167,139,250,0.12)',
        height: 60 + insets.bottom,
        paddingBottom: insets.bottom,
        paddingTop: 8,
        elevation: 0,
        shadowOpacity: 0,
      };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon Icon={Zap} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="execute"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon Icon={Timer} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon Icon={BookOpen} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="story"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon Icon={ImageIcon} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="wellness"
        options={{
          tabBarIcon: ({ focused }) => <TabBarIcon Icon={Leaf} focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 48,
    height: 40,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.violet,
    marginTop: 3,
  },
});
