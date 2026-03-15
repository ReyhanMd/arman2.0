import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { COLORS, FONTS, SPACING } from '../src/utils/theme';

const LINES = [
  { text: 'Plan locked.', color: 'rgba(255,255,255,0.85)', size: 16, delay: 0 },
  { text: 'Anomalies identified.', color: 'rgba(255,255,255,0.85)', size: 16, delay: 700 },
  { text: 'Accountability set.', color: 'rgba(255,255,255,0.85)', size: 16, delay: 1400 },
  { text: 'Now.', color: COLORS.coral, size: 20, delay: 2400 },
  { text: 'EXECUTE.', color: COLORS.coral, size: 32, delay: 3200 },
];

export default function Ignition() {
  const router = useRouter();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();

  const anims = LINES.map(() => ({ opacity: useRef(new Animated.Value(0)).current, y: useRef(new Animated.Value(12)).current }));
  const flashOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    LINES.forEach((line, i) => {
      Animated.parallel([
        Animated.timing(anims[i].opacity, { toValue: 1, duration: 400, delay: line.delay, useNativeDriver: true }),
        Animated.timing(anims[i].y, { toValue: 0, duration: 400, delay: line.delay, useNativeDriver: true }),
      ]).start();
    });

    // Flash and navigate
    setTimeout(() => {
      Animated.sequence([
        Animated.timing(flashOpacity, { toValue: 0.6, duration: 150, useNativeDriver: true }),
        Animated.timing(flashOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(() => {
        router.replace('/(tabs)/execute');
      });
    }, 4200);
  }, []);

  return (
    <View style={styles.screen}>
      {LINES.map((line, i) => (
        <Animated.Text
          key={i}
          style={[
            styles.line,
            {
              color: line.color,
              fontSize: line.size,
              opacity: anims[i].opacity,
              transform: [{ translateY: anims[i].y }],
              fontFamily: i === 4 ? FONTS.mono : FONTS.body,
              fontWeight: i >= 3 ? '700' : '400',
              marginBottom: i === 2 ? 32 : 8,
            },
          ]}
        >
          {line.text}
        </Animated.Text>
      ))}

      {/* Flash overlay */}
      <Animated.View style={[styles.flash, { opacity: flashOpacity, pointerEvents: 'none' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0F0F1A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  line: {
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  flash: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: COLORS.coral,
  },
});
