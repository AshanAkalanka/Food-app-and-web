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
import { safeGoBack } from '../../src/utils/navigation';

const Field = ({ icon, ...props }) => (
  <View style={styles.inputShell}>
    <Ionicons name={icon} size={18} color={FOODNEST.faint} />
    <TextInput style={styles.input} placeholderTextColor={FOODNEST.faint} {...props} />
  </View>
);

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useContext(AuthContext);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      alert('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      alert('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    const result = await register(name.trim(), email.trim().toLowerCase(), password);
    setLoading(false);
    if (result.success) router.replace('/(tabs)');
    else alert(result.message || 'Registration failed');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.backButton} onPress={() => safeGoBack('/(auth)/login')}>
            <Ionicons name="chevron-back" size={22} color={FOODNEST.ink} />
          </TouchableOpacity>
          <View style={styles.heading}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Join Morning Mug and start your first order.</Text>
          </View>
          <Field icon="person-outline" placeholder="Full name" value={name} onChangeText={setName} />
          <Field icon="mail-outline" placeholder="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <Field icon="lock-closed-outline" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />

          <Text style={styles.terms}>By creating an account, you agree to our Terms of Service and Privacy Policy.</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Sign Up</Text>}
          </TouchableOpacity>
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.link}> Login</Text>
            </TouchableOpacity>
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
  backButton: { width: 42, height: 42, justifyContent: 'center' },
  heading: { marginTop: 48, marginBottom: 34 },
  title: { fontFamily: APP_FONTS.black, fontSize: 30, color: FOODNEST.ink },
  subtitle: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 15, marginTop: 8 },
  inputShell: { height: 56, borderWidth: 1, borderColor: '#dddddd', borderRadius: 14, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  input: { flex: 1, color: FOODNEST.ink, fontFamily: APP_FONTS.regular, fontSize: 15 },
  terms: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 12, lineHeight: 19, marginTop: 8 },
  primaryButton: { marginTop: 22, height: 54, borderRadius: 50, backgroundColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 16 },
  footer: { marginTop: 32, flexDirection: 'row', justifyContent: 'center' },
  footerText: { color: FOODNEST.muted, fontFamily: APP_FONTS.regular, fontSize: 14 },
  link: { color: FOODNEST.orange, fontFamily: APP_FONTS.xbold, fontSize: 14 },
});
