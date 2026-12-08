import React, { useContext, useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AuthContext } from '../src/context/AuthContext';
import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST } from '../src/theme/foodnest';

export default function SplashScreen() {
  const { userToken, userInfo, isLoading } = useContext(AuthContext);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1600,
        useNativeDriver: false,
      }),
    ]).start();
  }, [fadeAnim, progressAnim, scaleAnim]);

  useEffect(() => {
    if (isLoading) return undefined;
    const timer = setTimeout(() => {
      router.replace(userToken ? (userInfo?.role === 'admin' ? '/adminDashboard' : '/(tabs)') : '/onboarding');
    }, 1800);
    return () => clearTimeout(timer);
  }, [isLoading, userInfo?.role, userToken]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.pattern}>
        {['cafe-outline', 'sparkles-outline', 'leaf-outline', 'heart-outline'].map((icon, index) => (
          <Ionicons
            key={icon}
            name={icon}
            size={index % 2 ? 64 : 48}
            color="#edf5f0"
            style={[styles.patternIcon, styles[`patternIcon${index}`]]}
          />
        ))}
      </View>

      <Animated.View style={[styles.brand, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.mark}>
          <Image
            source={require('../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.wordmark}>
          Morning <Text style={styles.wordmarkAccent}>Mug</Text>
        </Text>
        <Text style={styles.tagline}>Artisan Coffee & Roastery</Text>
      </Animated.View>

      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressValue, { width: progressWidth }]} />
        </View>
        <Text style={styles.loadingText}>Brewing your experience...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pattern: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  patternIcon: {
    position: 'absolute',
    opacity: 0.8,
  },
  patternIcon0: { top: 80, left: 24, transform: [{ rotate: '-18deg' }] },
  patternIcon1: { top: 160, right: 28, transform: [{ rotate: '16deg' }] },
  patternIcon2: { bottom: 180, left: 28, transform: [{ rotate: '12deg' }] },
  patternIcon3: { bottom: 85, right: 32, transform: [{ rotate: '-12deg' }] },
  brand: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  mark: {
    width: 120,
    height: 120,
    borderRadius: 36,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#176447',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#edf5f0',
  },
  logoImage: {
    width: 90,
    height: 90,
  },
  wordmark: {
    fontFamily: APP_FONTS.black,
    fontSize: 34,
    color: '#0f172a',
    letterSpacing: -1,
  },
  wordmarkAccent: {
    color: FOODNEST.orange,
  },
  tagline: {
    marginTop: 8,
    fontFamily: APP_FONTS.medium,
    color: '#64748b',
    fontSize: 14,
    letterSpacing: 0.3,
  },
  progressContainer: {
    position: 'absolute',
    bottom: 52,
    alignItems: 'center',
  },
  progressTrack: {
    width: 140,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#edf5f0',
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressValue: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: FOODNEST.orange,
  },
  loadingText: {
    fontFamily: APP_FONTS.medium,
    fontSize: 12,
    color: '#94a3b8',
    letterSpacing: 0.2,
  },
});

