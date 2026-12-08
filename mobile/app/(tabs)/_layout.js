import { Tabs } from 'expo-router';
import React, { useContext } from 'react';
import { StyleSheet, Platform, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

import { Colors } from '@/constants/theme';
import { APP_FONTS } from '../../src/theme/fonts';
import { AuthContext } from '../../src/context/AuthContext';

export default function TabLayout() {
  const palette = Colors.light;
  const { userInfo } = useContext(AuthContext);
  const isAdmin = userInfo?.role === 'admin';
  const insets = useSafeAreaInsets();

  const handleTabPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <Tabs
      screenListeners={{
        tabPress: handleTabPress,
      }}
      screenOptions={{
        tabBarActiveTintColor: palette.tabIconSelected,
        tabBarInactiveTintColor: palette.tabIconDefault,
        headerShown: false,
        freezeOnBlur: true,
        lazy: true,
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: true,
        sceneStyle: { backgroundColor: '#ffffff' },
        tabBarStyle: {
          position: 'absolute',
          bottom: Math.max(insets.bottom, 12),
          left: 16,
          right: 16,
          elevation: 6,
          backgroundColor: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.72)' : 'transparent',
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.7)',
          height: 64,
          borderRadius: 32,
          paddingBottom: 0,
          paddingTop: 5,
          shadowColor: '#0e3525',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 20,
          overflow: 'hidden',
        },
        tabBarBackground: () => (
          Platform.OS === 'web' ? (
            <View style={{ flex: 1, backgroundColor: 'rgba(255, 255, 255, 0.72)', backdropFilter: 'blur(20px)', borderRadius: 32 }} />
          ) : (
            <BlurView intensity={95} tint="light" style={{ flex: 1, backgroundColor: 'rgba(255, 255, 255, 0.45)', borderRadius: 32, overflow: 'hidden' }} />
          )
        ),
        tabBarItemStyle: { paddingVertical: 2 },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: APP_FONTS.bold,
          paddingBottom: 6,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={22} name={focused ? 'home' : 'home-outline'} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          href: isAdmin ? null : '/search',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={22} name={focused ? 'search' : 'search-outline'} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          href: isAdmin ? null : '/orders',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={22} name={focused ? 'receipt' : 'receipt-outline'} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          href: isAdmin ? null : '/cart',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons size={22} name={focused ? 'cart' : 'cart-outline'} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: isAdmin ? 'Admin' : 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              size={22}
              name={isAdmin ? (focused ? 'shield' : 'shield-outline') : focused ? 'person' : 'person-outline'}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
