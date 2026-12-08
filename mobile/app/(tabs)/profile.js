import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';

import api from '../../src/services/api';
import { AuthContext } from '../../src/context/AuthContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST, resolveFoodImage } from '../../src/theme/foodnest';

const MenuRow = ({ icon, title, onPress, danger, isLast }) => (
  <TouchableOpacity style={[styles.menuRow, !isLast && styles.menuRowBorder]} onPress={onPress}>
    <View style={[styles.menuIconWrap, danger && styles.menuIconDanger]}>
      <Ionicons name={icon} size={18} color={danger ? FOODNEST.danger : FOODNEST.orange} />
    </View>
    <Text style={[styles.menuText, danger && styles.dangerText]}>{title}</Text>
    {!danger ? <Ionicons name="chevron-forward" size={17} color="#94a3b8" /> : null}
  </TouchableOpacity>
);

export default function ProfileScreen() {
  const { userInfo, logout, updateUserInfo } = useContext(AuthContext);
  const [uploading, setUploading] = useState(false);
  const [profileImgError, setProfileImgError] = useState(false);
  const isAdmin = userInfo?.role === 'admin';

  useEffect(() => {
    setProfileImgError(false);
  }, [userInfo?.profileImage]);

  const resolvedAvatarUri = useMemo(() => {
    return resolveFoodImage(api, userInfo?.profileImage);
  }, [userInfo?.profileImage]);

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) return;
      setUploading(true);
      const formData = new FormData();
      const type = asset.mimeType || 'image/jpeg';
      const name = asset.fileName || asset.uri.split('/').pop() || 'profile.jpg';
      if (Platform.OS === 'web' && asset.file) formData.append('image', asset.file, name);
      else formData.append('image', { uri: asset.uri, name, type });
      const { data: uploaded } = await api.post('/upload/profile', formData);
      const baseUrl = api.defaults.baseURL?.replace('/api', '') || '';
      const { data } = await api.put('/auth/profile', { profileImage: `${baseUrl}${uploaded.imagePath}` });
      updateUserInfo(data);
      alert('Profile photo updated.');
    } catch (error) {
      alert(error?.response?.data?.message || 'Could not update your photo.');
    } finally {
      setUploading(false);
    }
  };

  if (!userInfo) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.guest}>
          <View style={styles.guestIcon}><Ionicons name="person-outline" size={48} color={FOODNEST.orange} /></View>
          <Text style={styles.guestTitle}>Your Morning Mug Profile</Text>
          <Text style={styles.guestCopy}>Sign in to manage addresses, favorites, and orders.</Text>
          <TouchableOpacity style={styles.loginButton} activeOpacity={0.88} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginText}>Login / Register</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        <View style={styles.identityCard}>
          <TouchableOpacity style={styles.avatarWrap} onPress={pickPhoto} disabled={uploading}>
            {resolvedAvatarUri && !profileImgError ? (
              <Image
                source={{ uri: resolvedAvatarUri }}
                style={styles.avatar}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
                onError={() => setProfileImgError(true)}
              />
            ) : (
              <View style={styles.avatarFallback}>
                {userInfo?.name ? (
                  <Text style={styles.avatarInitialText}>
                    {userInfo.name.trim().charAt(0).toUpperCase()}
                  </Text>
                ) : (
                  <Ionicons name={isAdmin ? 'shield-checkmark' : 'person'} size={30} color="#fff" />
                )}
              </View>
            )}
            <View style={styles.camera}><Ionicons name="camera" size={11} color="#fff" /></View>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.name}>{userInfo.name}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>{isAdmin ? 'Admin' : 'Member'}</Text>
              </View>
            </View>
            <Text style={styles.email}>{userInfo.email}</Text>
          </View>
        </View>

        <Text style={styles.groupHeading}>ACCOUNT & ORDERS</Text>
        <View style={styles.cardGroup}>
          <MenuRow icon="person-outline" title="My Account" onPress={() => router.push('/accountSettings?section=profile')} />
          <MenuRow icon="location-outline" title="Addresses" onPress={() => router.push('/accountSettings?section=address')} />
          <MenuRow icon="card-outline" title="Payment Methods" onPress={() => router.push('/accountSettings?section=payment')} />
          <MenuRow icon="gift-outline" title="Promo Codes" onPress={() => router.push('/accountSettings?section=coupons')} />
          <MenuRow icon="heart-outline" title="My Favorites" onPress={() => router.push('/(tabs)/favorites')} />
          {!isAdmin ? <MenuRow icon="receipt-outline" title="My Orders" isLast onPress={() => router.push('/(tabs)/orders')} /> : null}
        </View>

        {isAdmin ? (
          <>
            <Text style={styles.groupHeading}>ADMINISTRATION</Text>
            <View style={styles.cardGroup}>
              <MenuRow icon="grid-outline" title="Admin Dashboard" onPress={() => router.push('/adminDashboard')} />
              <MenuRow icon="add-circle-outline" title="Add Menu Item" isLast onPress={() => router.push('/adminAddFood')} />
            </View>
          </>
        ) : null}

        <Text style={styles.groupHeading}>PREFERENCES & SESSION</Text>
        <View style={styles.cardGroup}>
          <MenuRow icon="help-circle-outline" title="Help & Support" onPress={() => router.push('/accountSettings?section=help')} />
          <MenuRow icon="log-out-outline" title="Logout" danger isLast onPress={handleLogout} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 18, paddingBottom: 115 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 16 },
  title: { fontFamily: APP_FONTS.black, color: '#0f172a', fontSize: 26 },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  avatarWrap: { width: 64, height: 64, marginRight: 14 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarFallback: { width: 64, height: 64, borderRadius: 32, backgroundColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center' },
  avatarInitialText: { fontFamily: APP_FONTS.black, color: '#ffffff', fontSize: 24 },
  camera: { position: 'absolute', right: -2, bottom: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  name: { fontFamily: APP_FONTS.black, color: '#0f172a', fontSize: 17 },
  roleBadge: { backgroundColor: '#edf5f0', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  roleText: { fontFamily: APP_FONTS.bold, color: FOODNEST.orange, fontSize: 10 },
  email: { fontFamily: APP_FONTS.regular, color: '#64748b', fontSize: 12.5, marginTop: 3 },
  groupHeading: { fontFamily: APP_FONTS.bold, fontSize: 11, color: '#94a3b8', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  cardGroup: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#eef2f6',
    paddingHorizontal: 14,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  menuRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  menuIconWrap: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  menuIconDanger: { backgroundColor: '#fee2e2' },
  menuText: { flex: 1, fontFamily: APP_FONTS.bold, color: '#0f172a', fontSize: 13.5 },
  dangerText: { color: FOODNEST.danger },
  guest: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  guestIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  guestTitle: { fontFamily: APP_FONTS.black, color: '#0f172a', fontSize: 23, marginTop: 18 },
  guestCopy: { fontFamily: APP_FONTS.regular, color: '#64748b', fontSize: 14, textAlign: 'center', marginTop: 6 },
  loginButton: { marginTop: 22, height: 50, paddingHorizontal: 28, borderRadius: 25, backgroundColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center' },
  loginText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 14 },
});
