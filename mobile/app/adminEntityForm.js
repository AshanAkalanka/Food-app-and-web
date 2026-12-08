import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Switch,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';

import api from '../src/services/api';
import { AuthContext } from '../src/context/AuthContext';
import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST, resolveFoodImage } from '../src/theme/foodnest';
import { safeGoBack } from '../src/utils/navigation';

const accent = FOODNEST.orange;

const entityConfig = {
  user: {
    title: 'User',
    endpoint: '/users',
    tabKey: 'users',
    fields: [
      { key: 'name', label: 'Full name', required: true },
      { key: 'email', label: 'Email', required: true, keyboardType: 'email-address' },
      { key: 'password', label: 'Password', secureTextEntry: true },
      { key: 'phone', label: 'Phone', keyboardType: 'phone-pad' },
      { key: 'address', label: 'Address', multiline: true },
      { key: 'profileImage', label: 'Profile image URL', type: 'image' },
      { key: 'role', label: 'Role (user / admin)' },
    ],
  },
  category: {
    title: 'Category',
    endpoint: '/categories',
    tabKey: 'categories',
    fields: [
      { key: 'name', label: 'Category name', required: true },
      { key: 'description', label: 'Description', multiline: true },
    ],
    booleanField: { key: 'isActive', label: 'Active' },
  },
  branch: {
    title: 'Branch',
    endpoint: '/branches',
    tabKey: 'restaurants',
    fields: [
      { key: 'name', label: 'Branch name', required: true },
      { key: 'type', label: 'Branch type', required: true, isArray: true },
      { key: 'cuisine', label: 'Specialty / Cuisine', required: true },
      { key: 'description', label: 'Description', multiline: true },
      { key: 'image', label: 'Logo image URL', type: 'image' },
      { key: 'bannerImage', label: 'Banner image URL', type: 'image' },
      { key: 'address', label: 'Address', multiline: true },
      { key: 'minimumOrder', label: 'Minimum order (LKR)', keyboardType: 'numeric' },
      { key: 'sortOrder', label: 'Display order', keyboardType: 'numeric' },
    ],
    booleanField: { key: 'isActive', label: 'Visible to customers' },
  },
  restaurant: {
    title: 'Branch',
    endpoint: '/branches',
    tabKey: 'restaurants',
    fields: [
      { key: 'name', label: 'Branch name', required: true },
      { key: 'type', label: 'Branch type', required: true, isArray: true },
      { key: 'cuisine', label: 'Specialty / Cuisine', required: true },
      { key: 'description', label: 'Description', multiline: true },
      { key: 'image', label: 'Logo image URL', type: 'image' },
      { key: 'bannerImage', label: 'Banner image URL', type: 'image' },
      { key: 'address', label: 'Address', multiline: true },
      { key: 'minimumOrder', label: 'Minimum order (LKR)', keyboardType: 'numeric' },
      { key: 'sortOrder', label: 'Display order', keyboardType: 'numeric' },
    ],
    booleanField: { key: 'isActive', label: 'Visible to customers' },
  },
  coupon: {
    title: 'Coupon',
    endpoint: '/coupons',
    tabKey: 'coupons',
    fields: [
      { key: 'code', label: 'Coupon code', required: true },
      { key: 'description', label: 'Description', multiline: true },
      { key: 'discountType', label: 'Discount type (percent / flat / free_shipping)', required: true },
      { key: 'discountValue', label: 'Discount value', keyboardType: 'numeric' },
      { key: 'minimumOrderAmount', label: 'Minimum order amount', keyboardType: 'numeric' },
      { key: 'expiresAt', label: 'Expiry date (YYYY-MM-DD)' },
    ],
    booleanField: { key: 'isActive', label: 'Active' },
  },
  settings: {
    title: 'Settings',
    endpoint: '/settings',
    tabKey: 'settings',
    fields: [
      { key: 'appName', label: 'App name', required: true },
      { key: 'currentLocation', label: 'Default delivery location', required: true },
      { key: 'supportEmail', label: 'Support email', required: true, keyboardType: 'email-address' },
      { key: 'supportPhone', label: 'Support phone', required: true, keyboardType: 'phone-pad' },
      { key: 'averageDeliveryTime', label: 'Average delivery time (minutes)', required: true, keyboardType: 'numeric' },
      { key: 'deliveryFee', label: 'Delivery fee (LKR)', required: true, keyboardType: 'numeric' },
      { key: 'taxRate', label: 'Tax rate (%)', required: true, keyboardType: 'numeric' },
    ],
  },
};

export default function AdminEntityFormScreen() {
  const { entity, id } = useLocalSearchParams();
  const { userInfo } = useContext(AuthContext);
  const config = entityConfig[entity];

  const [form, setForm] = useState({});
  const [booleanValue, setBooleanValue] = useState(true);
  const [roleValue, setRoleValue] = useState('user');
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [uploadingImageKey, setUploadingImageKey] = useState(null);

  const isEdit = Boolean(id);

  const pickAndUploadImage = async (fieldKey) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled) {
        setUploadingImageKey(fieldKey);
        const asset = result.assets[0];
        const formData = new FormData();
        
        if (Platform.OS === 'web') {
          const response = await fetch(asset.uri);
          const blob = await response.blob();
          const fileExtension = asset.mimeType?.split('/')[1] || 'jpg';
          formData.append('image', blob, `upload.${fileExtension}`);
        } else {
          const fileExtension = asset.uri.split('.').pop() || 'jpg';
          formData.append('image', {
            uri: asset.uri,
            name: `upload.${fileExtension}`,
            type: asset.mimeType || `image/${fileExtension === 'jpg' ? 'jpeg' : fileExtension}`,
          });
        }
        const { data } = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        updateField(fieldKey, data.imagePath);
      }
    } catch (err) {
      console.error('Image upload failed', err);
      alert('Failed to upload image. ' + (err?.response?.data?.message || err.message));
    } finally {
      setUploadingImageKey(null);
    }
  };
  const title = useMemo(
    () => `${isEdit ? 'Edit' : 'Add'} ${config?.title || 'Entity'}`,
    [config?.title, isEdit],
  );

  useEffect(() => {
    if (!config) return;

    const initialForm = {};
    config.fields.forEach((field) => {
      initialForm[field.key] = field.isArray ? [] : '';
    });
    setForm(initialForm);
    setBooleanValue(true);
    setRoleValue('user');
  }, [config]);

  useEffect(() => {
    if (!config || !id) return;

    const loadRecord = async () => {
      try {
        const { data } = await api.get(`${config.endpoint}/${id}`);
        const nextForm = {};
        config.fields.forEach((field) => {
          if (data?.[field.key] !== undefined && data?.[field.key] !== null) {
            nextForm[field.key] = field.isArray ? data[field.key] : String(data[field.key]);
          } else {
            nextForm[field.key] = field.isArray ? [] : '';
          }
        });
        setForm(nextForm);
        if (entity === 'user') {
          setRoleValue(data?.role ? String(data.role).toLowerCase() : 'user');
        }
        if (config.booleanField) {
          setBooleanValue(Boolean(data?.[config.booleanField.key]));
        }
      } catch (error) {
        console.error(`Failed to load ${entity}`, error);
        alert(error?.response?.data?.message || `Could not load ${entity}.`);
      } finally {
        setLoading(false);
      }
    };

    loadRecord();
  }, [config, entity, id]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const buildPayload = () => {
    const payload = {};

    config.fields.forEach((field) => {
      const rawValue = form[field.key];

      if (field.keyboardType === 'numeric') {
        payload[field.key] = rawValue === '' ? undefined : Number(rawValue);
      } else if (field.isArray) {
        payload[field.key] = Array.isArray(rawValue) ? rawValue : [];
      } else {
        payload[field.key] = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
      }
    });

    if (config.booleanField) {
      payload[config.booleanField.key] = booleanValue;
    }

    if (entity === 'user') {
      payload.role = roleValue;
    }

    if (entity === 'user' && !payload.password) {
      delete payload.password;
    }

    if (entity === 'coupon' && payload.code) {
      payload.code = String(payload.code).toUpperCase();
    }

    return payload;
  };

  const handleSave = async () => {
    if (!config) return;

    const missingRequired = config.fields.some((field) => field.required && !String(form[field.key] || '').trim());
    if (missingRequired) {
      alert('Please fill in all required fields.');
      return;
    }

    try {
      setSaving(true);
      const payload = buildPayload();
      const endpoint = isEdit ? `${config.endpoint}/${id}` : config.endpoint;

      if (isEdit) {
        await api.put(endpoint, payload);
      } else {
        await api.post(endpoint, payload);
      }

      alert(`${config.title} ${isEdit ? 'updated' : 'created'} successfully.`);
      router.replace(`/adminDashboard?tab=${config.tabKey}`);
    } catch (error) {
      console.error(`Failed to save ${entity}`, error);
      alert(error?.response?.data?.message || `Could not save ${entity}.`);
    } finally {
      setSaving(false);
    }
  };

  if (userInfo?.role !== 'admin') {
    return (
      <View style={styles.center}>
        <Ionicons name="lock-closed-outline" size={72} color="#94a3b8" />
        <Text style={styles.lockTitle}>Admin only</Text>
        <Text style={styles.lockCopy}>You must be an admin to manage this resource.</Text>
      </View>
    );
  }

  if (!config) {
    return (
      <View style={styles.center}>
        <Text style={styles.lockTitle}>Unknown entity</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backButton} onPress={() => safeGoBack(`/adminDashboard?tab=${config.tabKey}`)}>
          <Ionicons name="arrow-back" size={20} color="#0f172a" />
        </TouchableOpacity>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>Connect this CRUD resource directly from the admin frontend.</Text>

        <View style={styles.card}>
          {config.fields.map((field) => {
            if (entity === 'user' && field.key === 'role') {
              return (
                <View key={field.key} style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <View style={styles.optionRow}>
                    {['user', 'admin'].map((option) => {
                      const active = roleValue === option;
                      return (
                        <TouchableOpacity
                          key={option}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => setRoleValue(option)}>
                          <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                            {option}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            }

            if (entity === 'coupon' && field.key === 'discountType') {
              return (
                <View key={field.key} style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>Discount type</Text>
                  <View style={styles.optionRow}>
                    {['percent', 'flat', 'free_shipping'].map((option) => {
                      const active = form.discountType === option;
                      return (
                        <TouchableOpacity
                          key={option}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => updateField('discountType', option)}>
                          <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                            {option.replace('_', ' ')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            }

            if (entity === 'restaurant' && field.key === 'type') {
              const types = ['Food', 'Drink', 'Groceries', 'Coffee', 'Dessert', 'Other'];
              const selectedTypes = Array.isArray(form.type) ? form.type : [];
              
              const toggleType = (option) => {
                if (selectedTypes.includes(option)) {
                  updateField('type', selectedTypes.filter(t => t !== option));
                } else {
                  updateField('type', [...selectedTypes, option]);
                }
              };

              return (
                <View key={field.key} style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>Restaurant type (Select multiple)</Text>
                  <View style={styles.optionRow}>
                    {types.map((option) => {
                      const active = selectedTypes.includes(option);
                      return (
                        <TouchableOpacity
                          key={option}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => toggleType(option)}>
                          <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                            {option}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            }

            if (entity === 'restaurant' && field.key === 'cuisine') {
              const cuisines = ['Burgers', 'Pizza', 'Mexican', 'Asian', 'Healthy', 'Desserts', 'Drinks', 'Other'];
              return (
                <View key={field.key} style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>Cuisine</Text>
                  <View style={styles.optionRow}>
                    {cuisines.map((option) => {
                      const active = form.cuisine === option;
                      return (
                        <TouchableOpacity
                          key={option}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => updateField('cuisine', option)}>
                          <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                            {option}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            }

            if (field.type === 'image') {
              const uri = form[field.key];
              const isUploading = uploadingImageKey === field.key;
              return (
                <View key={field.key} style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>{field.label.replace(' URL', '')}</Text>
                  <View style={styles.imagePickerRow}>
                    <TouchableOpacity
                      style={styles.imagePickerBtn}
                      onPress={() => pickAndUploadImage(field.key)}
                      disabled={isUploading}>
                      {isUploading ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.imagePickerBtnText}>{uri ? 'Change Image' : 'Upload Image'}</Text>
                      )}
                    </TouchableOpacity>
                    {uri ? (
                      <Image source={{ uri: resolveFoodImage(api, uri) }} style={styles.imagePreview} />
                    ) : null}
                  </View>
                </View>
              );
            }

            return (
            <View key={field.key} style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>{field.label}</Text>
              <TextInput
                style={[styles.input, field.multiline && styles.textArea]}
                value={form[field.key] || ''}
                onChangeText={(value) => updateField(field.key, value)}
                placeholder={field.label}
                placeholderTextColor="#94a3b8"
                keyboardType={field.keyboardType}
                secureTextEntry={field.secureTextEntry}
                autoCapitalize={field.key === 'email' ? 'none' : 'sentences'}
                multiline={field.multiline}
                textAlignVertical={field.multiline ? 'top' : 'center'}
              />
            </View>
            );
          })}

          {config.booleanField ? (
            <View style={styles.toggleRow}>
              <Text style={styles.fieldLabel}>{config.booleanField.label}</Text>
              <Switch
                value={booleanValue}
                onValueChange={setBooleanValue}
                trackColor={{ false: '#cbd5e1', true: '#7bb49c' }}
                thumbColor={booleanValue ? accent : '#f8fafc'}
              />
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.primaryButton, saving && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={saving}>
            <Text style={styles.primaryButtonText}>
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create record'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 20, paddingBottom: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backButton: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 18 },
  title: { fontSize: 28, fontFamily: APP_FONTS.black, color: '#0f172a' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 6, marginBottom: 18, fontFamily: APP_FONTS.medium },
  card: { backgroundColor: '#fff', borderRadius: 28, padding: 18, alignItems: 'stretch' },
  fieldWrap: { marginBottom: 12, width: '100%' },
  fieldLabel: { color: '#0f172a', fontSize: 14, marginBottom: 8, fontFamily: APP_FONTS.bold },
  optionRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  optionChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#dbe4ee' },
  optionChipActive: { backgroundColor: '#edf5f0', borderColor: '#7bb49c' },
  optionChipText: { color: '#475569', fontFamily: APP_FONTS.bold, fontSize: 13 },
  optionChipTextActive: { color: '#176447' },
  input: { width: '100%', backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 20, padding: 16, fontSize: 15, color: '#0f172a', fontFamily: APP_FONTS.regular },
  textArea: { height: 120, paddingTop: 16 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 24, marginTop: 8 },
  primaryButton: { width: '100%', backgroundColor: accent, paddingVertical: 18, borderRadius: 50, alignItems: 'center', marginTop: 12 },
  buttonDisabled: { backgroundColor: '#cbd5e1' },
  primaryButtonText: { color: '#ffffff', fontSize: 16, fontFamily: APP_FONTS.xbold },
  lockTitle: { fontSize: 24, fontFamily: APP_FONTS.black, color: '#0f172a', marginTop: 16 },
  lockCopy: { fontSize: 15, color: '#64748b', textAlign: 'center', marginTop: 8, fontFamily: APP_FONTS.medium },
  imagePickerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  imagePickerBtn: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#0f172a', borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
  imagePickerBtnText: { color: '#fff', fontFamily: APP_FONTS.bold, fontSize: 13 },
  imagePreview: { width: 50, height: 50, borderRadius: 10, backgroundColor: '#e2e8f0' },
});
