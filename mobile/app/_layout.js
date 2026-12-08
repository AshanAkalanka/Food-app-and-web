import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Text, TextInput } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';
import {
  Roboto_400Regular,
  Roboto_500Medium,
  Roboto_700Bold,
  Roboto_900Black,
} from '@expo-google-fonts/roboto';

import { Colors } from '@/constants/theme';
import { AuthProvider } from '../src/context/AuthContext';
import { CartProvider } from '../src/context/CartContext';
import { FavoritesProvider } from '../src/context/FavoritesContext';
import { AppAlertProvider } from '../src/context/AppAlertContext';
import { APP_FONTS } from '../src/theme/fonts';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
    Roboto_900Black,
  });

  useEffect(() => {
    if (!fontsLoaded) {
      return;
    }

    Text.defaultProps = Text.defaultProps || {};
    Text.defaultProps.style = [Text.defaultProps.style, { fontFamily: APP_FONTS.regular }];

    TextInput.defaultProps = TextInput.defaultProps || {};
    TextInput.defaultProps.style = [TextInput.defaultProps.style, { fontFamily: APP_FONTS.regular }];
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  const navigationTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: Colors.light.background,
      card: Colors.light.surface,
      primary: Colors.light.tint,
      text: Colors.light.text,
      border: Colors.light.border,
    },
  };

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AuthProvider>
        <AppAlertProvider>
          <FavoritesProvider>
            <CartProvider>
              <ThemeProvider value={navigationTheme}>
                <Stack
                  initialRouteName="index"
                  screenOptions={{
                    headerShown: false,
                    freezeOnBlur: true,
                    contentStyle: { backgroundColor: '#ffffff' },
                    animation: 'slide_from_right',
                  }}>
                  <Stack.Screen name="index" options={{ headerShown: false }} />
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                </Stack>
                <StatusBar style="dark" backgroundColor="#f4f9f6" translucent={false} />
              </ThemeProvider>
            </CartProvider>
          </FavoritesProvider>
        </AppAlertProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
