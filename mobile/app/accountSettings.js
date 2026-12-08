import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import api from '../src/services/api';
import { AuthContext } from '../src/context/AuthContext';
import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST } from '../src/theme/foodnest';
import { formatLKR } from '../src/utils/currency';

// ─── Section metadata ──────────────────────────────────────────────────────────

const sections = {
  profile: {
    title: 'My Account',
    description: 'Update your name and mobile number.',
    icon: 'person-outline',
  },
  address: {
    title: 'Addresses',
    description: 'Manage your saved delivery addresses.',
    icon: 'location-outline',
  },
  payment: {
    title: 'Payment Methods',
    description: 'View saved cards and preferred payment options.',
    icon: 'card-outline',
  },
  coupons: {
    title: 'Promo Codes',
    description: 'Discover and apply active discount coupons.',
    icon: 'gift-outline',
  },
  help: {
    title: 'Help & Support',
    description: 'Get help with your orders or account.',
    icon: 'help-circle-outline',
  },
};

// ─── Small components ──────────────────────────────────────────────────────────

const SettingRow = ({ itemKey, onPress }) => {
  const section = sections[itemKey];
  return (
    <TouchableOpacity style={styles.settingRow} onPress={() => onPress(itemKey)} activeOpacity={0.75}>
      <View style={styles.settingIcon}>
        <Ionicons name={section.icon} size={20} color={FOODNEST.orange} />
      </View>
      <View style={styles.settingCopy}>
        <Text style={styles.settingTitle}>{section.title}</Text>
        <Text style={styles.settingDescription}>{section.description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={FOODNEST.faint} />
    </TouchableOpacity>
  );
};

const Field = ({ label, children }) => (
  <View style={{ marginBottom: 14 }}>
    <Text style={styles.fieldLabel}>{label}</Text>
    {children}
  </View>
);

const PrimaryBtn = ({ label, onPress, loading }) => (
  <TouchableOpacity style={styles.primaryButton} onPress={onPress} disabled={loading}>
    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>{label}</Text>}
  </TouchableOpacity>
);

// ─── Section UIs ──────────────────────────────────────────────────────────────

function ProfileSection({ userInfo, updateUserInfo }) {
  const [name, setName] = useState(userInfo?.name || '');
  const [phone, setPhone] = useState(userInfo?.phone || '');
  const [phoneError, setPhoneError] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePhoneChange = (text) => {
    // Only allow digits, max 10
    const digits = text.replace(/[^0-9]/g, '').slice(0, 10);
    setPhone(digits);
    if (digits.length > 0 && digits.length < 10) {
      setPhoneError('Mobile number must be exactly 10 digits.');
    } else {
      setPhoneError('');
    }
  };

  const save = async () => {
    if (!name.trim()) { Alert.alert('Validation', 'Please enter your full name.'); return; }
    if (phone && phone.length !== 10) { Alert.alert('Validation', 'Mobile number must be exactly 10 digits.'); return; }
    try {
      setSaving(true);
      const { data } = await api.put('/auth/profile', { name: name.trim(), phone: phone.trim() });
      updateUserInfo({ ...userInfo, ...data });
      Alert.alert('Saved', 'Profile details updated.');
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Could not update profile.');
    } finally { setSaving(false); }
  };

  return (
    <View style={styles.formCard}>
      <Field label="Full name">
        <TextInput style={styles.input} placeholder="e.g. John Perera" placeholderTextColor={FOODNEST.faint} value={name} onChangeText={setName} autoCapitalize="words" />
      </Field>
      <Field label="Email">
        <View style={[styles.input, styles.readOnlyRow]}>
          <Text style={styles.readOnlyText}>{userInfo?.email}</Text>
          <Ionicons name="lock-closed" size={14} color={FOODNEST.faint} />
        </View>
      </Field>
      <Field label="Mobile number">
        <View style={[styles.phoneWrap, phoneError ? styles.inputError : null]}>
          <Text style={styles.phonePrefix}>+94</Text>
          <View style={styles.phoneDivider} />
          <TextInput
            style={styles.phoneInput}
            placeholder="0712345678"
            placeholderTextColor={FOODNEST.faint}
            value={phone}
            onChangeText={handlePhoneChange}
            keyboardType="number-pad"
            maxLength={10}
            returnKeyType="done"
          />
          {phone.length === 10 && (
            <Ionicons name="checkmark-circle" size={18} color="#22c55e" style={{ marginRight: 14 }} />
          )}
        </View>
        {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}
        <Text style={styles.hintText}>{phone.length}/10 digits</Text>
      </Field>

      <View style={styles.divider} />
      <Text style={styles.subSectionTitle}>Change Password</Text>

      <ChangePasswordInline />

      <PrimaryBtn label="Save profile" onPress={save} loading={saving} />
    </View>
  );
}

function ChangePasswordInline() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);

  const save = async () => {
    if (!current || !next || !confirm) { Alert.alert('Validation', 'Please fill all password fields.'); return; }
    if (next.length < 6) { Alert.alert('Validation', 'New password must be at least 6 characters.'); return; }
    if (next !== confirm) { Alert.alert('Validation', 'Passwords do not match.'); return; }
    if (current === next) { Alert.alert('Validation', 'Choose a new password that differs from the current one.'); return; }
    try {
      setSaving(true);
      await api.put('/auth/profile', { currentPassword: current, newPassword: next });
      setCurrent(''); setNext(''); setConfirm('');
      Alert.alert('Done', 'Password changed successfully.');
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Could not change password.');
    } finally { setSaving(false); }
  };

  return (
    <>
      <Field label="Current password">
        <View style={styles.passwordRow}>
          <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="Current password" placeholderTextColor={FOODNEST.faint} value={current} onChangeText={setCurrent} secureTextEntry={!showCurrent} />
          <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowCurrent(v => !v)}>
            <Ionicons name={showCurrent ? 'eye-off-outline' : 'eye-outline'} size={18} color={FOODNEST.faint} />
          </TouchableOpacity>
        </View>
      </Field>
      <Field label="New password">
        <View style={styles.passwordRow}>
          <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} placeholder="At least 6 characters" placeholderTextColor={FOODNEST.faint} value={next} onChangeText={setNext} secureTextEntry={!showNext} />
          <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowNext(v => !v)}>
            <Ionicons name={showNext ? 'eye-off-outline' : 'eye-outline'} size={18} color={FOODNEST.faint} />
          </TouchableOpacity>
        </View>
      </Field>
      <Field label="Confirm new password">
        <TextInput style={styles.input} placeholder="Repeat new password" placeholderTextColor={FOODNEST.faint} value={confirm} onChangeText={setConfirm} secureTextEntry />
      </Field>
      <TouchableOpacity style={[styles.outlineButton, { marginBottom: 16 }]} onPress={save} disabled={saving}>
        {saving ? <ActivityIndicator color={FOODNEST.orange} /> : <Text style={styles.outlineButtonText}>Change password</Text>}
      </TouchableOpacity>
    </>
  );
}

function AddressSection({ userInfo, updateUserInfo }) {
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const raw = await AsyncStorage.getItem('deliveryAddress');
        if (raw) { const s = JSON.parse(raw); setAddress(s.address || ''); setCity(s.city || ''); setPostalCode(s.postalCode || ''); setCountry(s.country || ''); return; }
      } catch {}
      const parts = String(userInfo?.address || '').split(',').map(p => p.trim()).filter(Boolean);
      setAddress(parts[0] || ''); setCity(parts[1] || ''); setPostalCode(parts[2] || ''); setCountry(parts[3] || '');
    };
    load();
  }, [userInfo]);

  const save = async () => {
    if (!address.trim() || !city.trim() || !postalCode.trim() || !country.trim()) { Alert.alert('Validation', 'Please fill all address fields.'); return; }
    const obj = { address: address.trim(), city: city.trim(), postalCode: postalCode.trim(), country: country.trim() };
    try {
      setSaving(true);
      const { data } = await api.put('/auth/profile', { address: Object.values(obj).join(', ') });
      updateUserInfo({ ...userInfo, ...data });
      await AsyncStorage.setItem('deliveryAddress', JSON.stringify(obj));
      Alert.alert('Saved', 'Delivery address updated.');
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Could not update address.');
    } finally { setSaving(false); }
  };

  return (
    <View style={styles.formCard}>
      <View style={styles.infoBanner}>
        <Ionicons name="location" size={16} color={FOODNEST.orange} />
        <Text style={styles.infoBannerText}>Your default delivery address is used at checkout.</Text>
      </View>
      <Field label="Street address">
        <TextInput style={styles.input} placeholder="e.g. 42 Galle Road" placeholderTextColor={FOODNEST.faint} value={address} onChangeText={setAddress} />
      </Field>
      <Field label="City">
        <TextInput style={styles.input} placeholder="e.g. Colombo" placeholderTextColor={FOODNEST.faint} value={city} onChangeText={setCity} />
      </Field>
      <View style={styles.twoCol}>
        <View style={styles.twoColItem}>
          <Text style={styles.fieldLabel}>Postal code</Text>
          <TextInput style={styles.input} placeholder="00100" placeholderTextColor={FOODNEST.faint} value={postalCode} onChangeText={setPostalCode} keyboardType="numeric" />
        </View>
        <View style={styles.twoColItem}>
          <Text style={styles.fieldLabel}>Country</Text>
          <TextInput style={styles.input} placeholder="Sri Lanka" placeholderTextColor={FOODNEST.faint} value={country} onChangeText={setCountry} autoCapitalize="words" />
        </View>
      </View>
      <PrimaryBtn label="Save address" onPress={save} loading={saving} />
    </View>
  );
}

function PaymentSection() {
  const STORAGE_KEY = 'preferredPaymentMethod';
  const methods = [
    { id: 'cash', icon: 'cash-outline', label: 'Cash on Delivery', sub: 'Pay when your order arrives' },
    { id: 'card', icon: 'card-outline', label: 'Credit / Debit Card', sub: 'Visa, Mastercard accepted at checkout' },
    { id: 'online', icon: 'phone-portrait-outline', label: 'Online Banking', sub: 'Pay via internet banking' },
  ];

  const [selected, setSelected] = useState('cash');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(val => { if (val) setSelected(val); });
  }, []);

  const choose = async (id) => {
    try {
      setSaving(true);
      setSelected(id);
      await AsyncStorage.setItem(STORAGE_KEY, id);
    } catch {} finally { setSaving(false); }
  };

  return (
    <View style={styles.formCard}>
      <View style={styles.infoBanner}>
        <Ionicons name="shield-checkmark-outline" size={16} color={FOODNEST.orange} />
        <Text style={styles.infoBannerText}>Your preferred method will be pre-selected at checkout.</Text>
      </View>
      {methods.map((m, i) => {
        const isSelected = selected === m.id;
        return (
          <TouchableOpacity
            key={m.id}
            style={[styles.paymentRow, i < methods.length - 1 && { borderBottomWidth: 1, borderBottomColor: FOODNEST.line }]}
            onPress={() => choose(m.id)}
            activeOpacity={0.75}>
            <View style={[styles.paymentIconWrap, isSelected && styles.paymentIconActive]}>
              <Ionicons name={m.icon} size={22} color={isSelected ? '#fff' : FOODNEST.muted} />
            </View>
            <View style={{ flex: 1, marginLeft: 13 }}>
              <Text style={styles.paymentLabel}>{m.label}</Text>
              <Text style={styles.paymentSub}>{m.sub}</Text>
            </View>
            <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
              {isSelected && <View style={styles.radioInner} />}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function CouponsSection() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [applying, setApplying] = useState(false);

  useFocusEffect(useCallback(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/coupons');
        const list = Array.isArray(data) ? data : [];
        setCoupons(list.filter(c => c.isActive));
      } catch {} finally { setLoading(false); }
    };
    load();
  }, []));

  const applyCoupon = async () => {
    if (!code.trim()) { Alert.alert('Validation', 'Enter a promo code first.'); return; }
    try {
      setApplying(true);
      const { data } = await api.post('/coupons/validate', { code: code.trim().toUpperCase() });
      Alert.alert('🎉 Valid!', data?.message || `Code "${code.trim().toUpperCase()}" is valid. It will be applied at checkout.`);
      setCode('');
    } catch (e) {
      Alert.alert('Invalid Code', e?.response?.data?.message || 'This promo code is not valid or has expired.');
    } finally { setApplying(false); }
  };

  const discountLabel = (coupon) => {
    if (coupon.discountType === 'percentage') return `${coupon.discountValue}% OFF`;
    if (coupon.discountType === 'flat') return `${formatLKR(coupon.discountValue)} OFF`;
    return 'Special offer';
  };

  return (
    <View>
      <View style={styles.formCard}>
        <Text style={styles.subSectionTitle}>Enter promo code</Text>
        <View style={styles.promoInputRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholder="e.g. FREESHIP"
            placeholderTextColor={FOODNEST.faint}
            value={code}
            onChangeText={t => setCode(t.toUpperCase())}
            autoCapitalize="characters"
          />
          <TouchableOpacity style={styles.applyBtn} onPress={applyCoupon} disabled={applying}>
            {applying ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.applyBtnText}>Apply</Text>}
          </TouchableOpacity>
        </View>
      </View>

      <Text style={[styles.subSectionTitle, { marginTop: 22, marginBottom: 12, paddingHorizontal: 4 }]}>Available offers</Text>
      {loading ? (
        <ActivityIndicator color={FOODNEST.orange} style={{ paddingVertical: 30 }} />
      ) : coupons.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="gift-outline" size={38} color={FOODNEST.orange} />
          <Text style={styles.emptyTitle}>No active offers</Text>
          <Text style={styles.emptySub}>Check back soon for deals and discounts!</Text>
        </View>
      ) : (
        coupons.map(coupon => (
          <View key={coupon._id} style={styles.couponCard}>
            <View style={styles.couponLeft}>
              <View style={styles.couponIconWrap}>
                <Ionicons name="pricetag-outline" size={20} color={FOODNEST.orange} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.couponCode}>{coupon.code}</Text>
                <Text style={styles.couponDesc} numberOfLines={2}>{coupon.description}</Text>
                {coupon.minimumOrder > 0 && (
                  <Text style={styles.couponMin}>Min. order: {formatLKR(coupon.minimumOrder)}</Text>
                )}
              </View>
            </View>
            <View style={styles.couponBadge}>
              <Text style={styles.couponBadgeText}>{discountLabel(coupon)}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function HelpSection() {
  const faqs = [
    { q: 'How do I track my order?', a: 'Go to "My Orders" in the Profile tab. Tap any active order to see its live status.' },
    { q: 'Can I cancel my order?', a: 'You can cancel a "Pending" order from the Orders page. Once the restaurant starts preparing, cancellation may not be available.' },
    { q: 'Why was my payment declined?', a: 'Please verify your card details and ensure your bank allows online transactions. Contact your bank if the issue persists.' },
    { q: 'How do I apply a promo code?', a: 'Go to the "Promo Codes" section in Settings to view available codes. Codes can be applied on the checkout screen.' },
    { q: 'My order arrived late or incorrect', a: 'Please contact us via email or phone below and we will resolve it within 24 hours.' },
  ];

  const [openFaq, setOpenFaq] = useState(null);

  return (
    <View>
      {/* Contact */}
      <View style={styles.formCard}>
        <Text style={styles.subSectionTitle}>Contact us</Text>
        <TouchableOpacity style={styles.contactRow} onPress={() => Linking.openURL('mailto:hello@morningmug.lk')}>
          <View style={styles.contactIcon}><Ionicons name="mail-outline" size={20} color={FOODNEST.orange} /></View>
          <View style={{ flex: 1, marginLeft: 13 }}>
            <Text style={styles.contactLabel}>Email support</Text>
            <Text style={styles.contactValue}>hello@morningmug.lk</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={FOODNEST.faint} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.contactRow, { borderTopWidth: 1, borderTopColor: FOODNEST.line }]} onPress={() => Linking.openURL('tel:+94112345678')}>
          <View style={styles.contactIcon}><Ionicons name="call-outline" size={20} color={FOODNEST.orange} /></View>
          <View style={{ flex: 1, marginLeft: 13 }}>
            <Text style={styles.contactLabel}>Phone support</Text>
            <Text style={styles.contactValue}>+94 11 234 5678</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={FOODNEST.faint} />
        </TouchableOpacity>
        <View style={[styles.infoBanner, { marginTop: 12 }]}>
          <Ionicons name="time-outline" size={15} color={FOODNEST.orange} />
          <Text style={styles.infoBannerText}>Support hours: Mon–Sat, 8 AM – 9 PM</Text>
        </View>
      </View>

      {/* FAQ */}
      <Text style={[styles.subSectionTitle, { marginTop: 22, marginBottom: 12, paddingHorizontal: 4 }]}>Frequently asked questions</Text>
      <View style={styles.formCard}>
        {faqs.map((faq, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.faqRow, i > 0 && { borderTopWidth: 1, borderTopColor: FOODNEST.line }]}
            onPress={() => setOpenFaq(openFaq === i ? null : i)}
            activeOpacity={0.75}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.faqQuestion}>{faq.q}</Text>
              <Ionicons name={openFaq === i ? 'chevron-up' : 'chevron-down'} size={16} color={FOODNEST.faint} />
            </View>
            {openFaq === i && <Text style={styles.faqAnswer}>{faq.a}</Text>}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function AccountSettingsScreen() {
  const params = useLocalSearchParams();
  const { userInfo, updateUserInfo } = useContext(AuthContext);

  const requestedSection = typeof params.section === 'string' && sections[params.section]
    ? params.section
    : null;

  const [activeSection, setActiveSection] = useState(requestedSection);

  useEffect(() => {
    if (requestedSection) {
      setActiveSection(requestedSection);
    } else {
      // No section given — go back to profile
      router.replace('/(tabs)/profile');
    }
  }, [requestedSection]);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  };

  if (!userInfo) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <View style={styles.guestIcon}><Ionicons name="lock-closed-outline" size={40} color={FOODNEST.orange} /></View>
          <Text style={styles.title}>Account settings</Text>
          <Text style={styles.copy}>Sign in to manage your account settings.</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.primaryButtonText}>Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const section = activeSection ? sections[activeSection] : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <TouchableOpacity style={styles.backButton} onPress={handleBack} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={FOODNEST.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>{section ? section.title : 'Settings'}</Text>
        <Text style={styles.copy}>{section ? section.description : 'Manage your account preferences.'}</Text>

        {/* Sub-sections */}
        {activeSection === 'profile' && <ProfileSection userInfo={userInfo} updateUserInfo={updateUserInfo} />}
        {activeSection === 'address' && <AddressSection userInfo={userInfo} updateUserInfo={updateUserInfo} />}
        {activeSection === 'payment' && <PaymentSection />}
        {activeSection === 'coupons' && <CouponsSection />}
        {activeSection === 'help' && <HelpSection />}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingBottom: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 },
  guestIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: FOODNEST.orangePale, marginBottom: 16 },

  // Header
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: FOODNEST.background, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { fontSize: 26, fontFamily: APP_FONTS.black, color: FOODNEST.ink },
  copy: { fontSize: 13, color: FOODNEST.muted, marginTop: 5, lineHeight: 20, fontFamily: APP_FONTS.regular, marginBottom: 4 },

  // Top-level menu
  settingsCard: { marginTop: 22, borderWidth: 1, borderColor: FOODNEST.line, borderRadius: 20, overflow: 'hidden' },
  settingRow: { minHeight: 76, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: FOODNEST.line },
  settingIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: FOODNEST.orangePale, alignItems: 'center', justifyContent: 'center' },
  settingCopy: { flex: 1, marginLeft: 13, marginRight: 8 },
  settingTitle: { fontSize: 14, color: FOODNEST.ink, fontFamily: APP_FONTS.xbold },
  settingDescription: { fontSize: 11, lineHeight: 16, color: FOODNEST.muted, marginTop: 2, fontFamily: APP_FONTS.regular },

  // Shared card
  formCard: { marginTop: 20, borderWidth: 1, borderColor: FOODNEST.line, borderRadius: 20, padding: 16, backgroundColor: '#fff' },
  fieldLabel: { color: FOODNEST.ink, fontSize: 12, marginBottom: 7, fontFamily: APP_FONTS.bold },
  input: { height: 52, borderWidth: 1, borderColor: '#dfe3e8', borderRadius: 50, paddingHorizontal: 18, marginBottom: 0, backgroundColor: '#f8fafc', color: FOODNEST.ink, fontFamily: APP_FONTS.regular, fontSize: 14 },
  readOnlyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  readOnlyText: { color: FOODNEST.muted, fontFamily: APP_FONTS.regular },
  primaryButton: { marginTop: 14, backgroundColor: FOODNEST.orange, borderRadius: 50, height: 54, alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: '#fff', fontSize: 15, fontFamily: APP_FONTS.xbold },
  outlineButton: { height: 50, borderRadius: 50, borderWidth: 1.5, borderColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center' },
  outlineButtonText: { color: FOODNEST.orange, fontFamily: APP_FONTS.xbold, fontSize: 14 },
  divider: { height: 1, backgroundColor: FOODNEST.line, marginVertical: 18 },
  subSectionTitle: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 16, marginBottom: 12 },
  infoBanner: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: FOODNEST.orangePale, borderRadius: 10, padding: 11, marginBottom: 16 },
  infoBannerText: { flex: 1, fontFamily: APP_FONTS.regular, color: FOODNEST.ink, fontSize: 12, lineHeight: 17 },

  // Password toggle
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 0 },
  eyeBtn: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },

  // Payment
  paymentRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  paymentIconWrap: { width: 46, height: 46, borderRadius: 13, backgroundColor: FOODNEST.orangePale, alignItems: 'center', justifyContent: 'center' },
  paymentIconActive: { backgroundColor: FOODNEST.orange },
  paymentLabel: { fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 14 },
  paymentSub: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 11, marginTop: 2 },
  activeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, backgroundColor: FOODNEST.orangePale },
  activeBadgeText: { fontFamily: APP_FONTS.bold, color: FOODNEST.orange, fontSize: 11 },
  radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#dfe3e8', alignItems: 'center', justifyContent: 'center' },
  radioOuterActive: { borderColor: FOODNEST.orange },
  radioInner: { width: 11, height: 11, borderRadius: 6, backgroundColor: FOODNEST.orange },
  comingSoonBox: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: FOODNEST.line, borderStyle: 'dashed' },
  comingSoonText: { fontFamily: APP_FONTS.bold, color: FOODNEST.muted, fontSize: 13 },

  // Coupons
  promoInputRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  applyBtn: { height: 52, paddingHorizontal: 20, borderRadius: 50, backgroundColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center' },
  applyBtnText: { fontFamily: APP_FONTS.xbold, color: '#fff', fontSize: 14 },
  couponCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: FOODNEST.line, borderRadius: 16, padding: 14, marginBottom: 10 },
  couponLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  couponIconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: FOODNEST.orangePale, alignItems: 'center', justifyContent: 'center' },
  couponCode: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 14 },
  couponDesc: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 11, marginTop: 2 },
  couponMin: { fontFamily: APP_FONTS.bold, color: FOODNEST.orange, fontSize: 10, marginTop: 3 },
  couponBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: FOODNEST.orange },
  couponBadgeText: { fontFamily: APP_FONTS.black, color: '#fff', fontSize: 11 },

  // Help
  contactRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  contactIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: FOODNEST.orangePale, alignItems: 'center', justifyContent: 'center' },
  contactLabel: { fontFamily: APP_FONTS.bold, color: FOODNEST.ink, fontSize: 13 },
  contactValue: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 12, marginTop: 2 },
  faqRow: { paddingVertical: 15 },
  faqQuestion: { flex: 1, fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 13, marginRight: 8 },
  faqAnswer: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 12, lineHeight: 18, marginTop: 9 },

  // Empty state
  emptyBox: { alignItems: 'center', paddingVertical: 36 },
  emptyTitle: { fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 17, marginTop: 12 },
  emptySub: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 13, marginTop: 5, textAlign: 'center' },
  // Two column layout
  twoCol: { flexDirection: 'row', gap: 10, marginBottom: 0 },
  twoColItem: { flex: 1 },
  // Phone input
  phoneWrap: { height: 52, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#dfe3e8', borderRadius: 50, backgroundColor: '#f8fafc', overflow: 'hidden' },
  phoneRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 0 },
  phonePrefix: { fontFamily: APP_FONTS.bold, color: FOODNEST.ink, fontSize: 14, paddingLeft: 14, paddingRight: 10 },
  phoneDivider: { width: 1, height: 24, backgroundColor: '#dfe3e8', marginRight: 10 },
  phoneInput: { flex: 1, height: 50, fontFamily: APP_FONTS.regular, color: FOODNEST.ink, fontSize: 14 },
  inputError: { borderColor: '#ef4444' },
  errorText: { color: '#ef4444', fontFamily: APP_FONTS.regular, fontSize: 11, marginTop: 5 },
  hintText: { color: FOODNEST.faint, fontFamily: APP_FONTS.regular, fontSize: 10, marginTop: 4, textAlign: 'right' },
});
