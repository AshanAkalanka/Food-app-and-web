import React, { useContext, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { AuthContext } from '../../src/context/AuthContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST } from '../../src/theme/foodnest';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      alert('Please enter your email and password.');
      return;
    }
    setLoading(true);
    const cleanEmail = email.trim();
    const result = await login(cleanEmail, password);
    setLoading(false);
    if (result.success) {
      router.replace(result.user?.role === 'admin' ? '/adminDashboard' : '/(tabs)');
    } else {
      alert(result.message || 'Incorrect email or password.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.replace('/(tabs)')}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip login and open home">
            <Ionicons name="chevron-back" size={23} color={FOODNEST.ink} />
          </TouchableOpacity>

          <View style={styles.heading}>
            <Text style={styles.title}>Welcome Back!</Text>
            <Text style={styles.subtitle}>Login to continue</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputShell}>
              <Ionicons name="mail-outline" size={18} color={FOODNEST.faint} />
              <TextInput
                style={styles.input}
                placeholder="Email or Phone"
                placeholderTextColor={FOODNEST.faint}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            <View style={styles.inputShell}>
              <Ionicons name="lock-closed-outline" size={18} color={FOODNEST.faint} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={FOODNEST.faint}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword((value) => !value)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={FOODNEST.muted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.primaryButton} onPress={handleLogin} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Login</Text>}
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Don&apos;t have an account?</Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                <Text style={styles.link}> Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { flexGrow: 1, padding: 22 },
  backButton: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', alignSelf: 'flex-start' },
  heading: { marginTop: 44, marginBottom: 34 },
  title: { fontFamily: APP_FONTS.black, fontSize: 30, color: FOODNEST.ink, letterSpacing: -0.6 },
  subtitle: { fontFamily: APP_FONTS.regular, fontSize: 15, color: FOODNEST.muted, marginTop: 8 },
  form: { flex: 1 },
  inputShell: { height: 56, borderWidth: 1, borderColor: '#dddddd', borderRadius: 14, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 13 },
  input: { flex: 1, color: FOODNEST.ink, fontFamily: APP_FONTS.regular, fontSize: 15 },
  primaryButton: { marginTop: 10, height: 54, borderRadius: 50, backgroundColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 16 },
  footer: { marginTop: 34, flexDirection: 'row', justifyContent: 'center' },
  footerText: { color: FOODNEST.muted, fontFamily: APP_FONTS.regular, fontSize: 14 },
  link: { color: FOODNEST.orange, fontFamily: APP_FONTS.xbold, fontSize: 14 },
});
