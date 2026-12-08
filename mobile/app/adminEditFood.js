import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';

import api from '../src/services/api';
import { AuthContext } from '../src/context/AuthContext';
import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST } from '../src/theme/foodnest';
import { safeGoBack } from '../src/utils/navigation';

const accent = FOODNEST.orange;

export default function AdminEditScreen() {
  const { id } = useLocalSearchParams();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [showCategoryOptions, setShowCategoryOptions] = useState(false);
  const [restaurant, setRestaurant] = useState('');
  const [restaurants, setRestaurants] = useState([]);
  const [showRestaurantOptions, setShowRestaurantOptions] = useState(false);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [available, setAvailable] = useState(true);
  const [imageUri, setImageUri] = useState('');
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const { userInfo } = useContext(AuthContext);

  const loadCategories = React.useCallback(async () => {
    try {
      const [categoryResponse, restaurantResponse] = await Promise.all([
        api.get('/categories'),
        api.get('/branches?includeInactive=true').catch(() => api.get('/restaurants?includeInactive=true')),
      ]);
      const categoryRecords = Array.isArray(categoryResponse.data) ? categoryResponse.data : [];
      setRestaurants(Array.isArray(restaurantResponse.data) ? restaurantResponse.data : []);

      if (categoryRecords.length > 0) {
        setCategories(categoryRecords);
        return;
      }

      const foodsRes = await api.get('/foods');
      const foods = Array.isArray(foodsRes.data) ? foodsRes.data : [];
      const derivedList = [...new Set(foods.map((item) => item.category).filter(Boolean))];
      const mergedCategories = derivedList.map((name) => ({
        _id: `derived-${name}`,
        name,
      }));

      setCategories(mergedCategories);
    } catch (error) {
      console.error('Failed to load categories', error);
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useFocusEffect(
    React.useCallback(() => {
      loadCategories();
    }, [loadCategories]),
  );

  useEffect(() => {
    const fetchFood = async () => {
      if (!id) return;

      try {
        const { data } = await api.get(`/foods/${id}`);
        setName(data.name);
        setCategory(data.category);
        setRestaurant(data.branch || data.restaurant || '');
        setDescription(data.description);
        setPrice(data.price ? String(data.price) : '');
        setStock(String(data.stock ?? 0));
        setAvailable(data.available !== false);
        setImageUri(data.image || '');
      } catch (error) {
        console.error('Failed to fetch food for editing:', error);
        alert('Failed to load food data');
      } finally {
        setFetching(false);
      }
    };

    fetchFood();
  }, [id]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedAsset(result.assets[0]);
      setImageUri(result.assets[0].uri);
    }
  };

  const handleUpdateFood = async () => {
    if (!name || !category || !restaurant || !description || !price) {
      alert('Please fill in all mandatory fields');
      return;
    }

    const numericPrice = Number(price);
    const numericStock = stock ? Number(stock) : 0;

    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      alert('Please enter a valid price.');
      return;
    }

    if (Number.isNaN(numericStock) || numericStock < 0) {
      alert('Please enter a valid stock value.');
      return;
    }

    setLoading(true);
    let finalImageUrl = imageUri;

    try {
      if (selectedAsset?.uri) {
        const formData = new FormData();
        const mimeType = selectedAsset?.mimeType || 'image/jpeg';
        const extensionFromMime = mimeType.split('/')[1] || 'jpg';
        const filename =
          selectedAsset?.fileName ||
          selectedAsset?.uri.split('/').pop() ||
          `upload.${extensionFromMime}`;
        const normalizedType = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;

        if (Platform.OS === 'web' && selectedAsset?.file) {
          formData.append('image', selectedAsset.file, filename);
        } else {
          formData.append('image', { uri: selectedAsset.uri, name: filename, type: normalizedType });
        }

        const { data: uploadData } = await api.post('/upload', formData);

        const baseURL = api.defaults.baseURL?.replace('/api', '') || '';
        finalImageUrl = baseURL + uploadData.imagePath;
      }

      await api.put(`/foods/${id}`, {
        name,
        category,
        branch: restaurant,
        restaurant,
        description,
        price: numericPrice,
        stock: numericStock,
        available,
        image: finalImageUrl || null,
      });

      alert('Food updated successfully!');
      safeGoBack('/adminDashboard?tab=menu');
    } catch (error) {
      console.error('Failed to update food:', error);
      alert(error.response?.data?.message || 'Failed to update food. Make sure you are an admin.');
    } finally {
      setLoading(false);
    }
  };

  if (userInfo?.role !== 'admin') {
    return (
      <View style={styles.center}>
        <Ionicons name="lock-closed-outline" size={72} color="#94a3b8" />
        <Text style={styles.lockTitle}>Access denied</Text>
        <Text style={styles.lockCopy}>You must be an admin to edit menu items.</Text>
      </View>
    );
  }

  if (fetching) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.backButton} onPress={() => safeGoBack('/adminDashboard?tab=menu')}>
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>

          <Text style={styles.title}>Edit food item</Text>
          <Text style={styles.subtitle}>Update the menu without leaving the polished admin flow.</Text>

          <View style={styles.card}>
            <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.previewImage} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons name="image-outline" size={38} color={accent} />
                  <Text style={styles.imageLabel}>Upload hero image</Text>
                </View>
              )}
            </TouchableOpacity>

            <Text style={styles.fieldLabel}>Food name</Text>
            <TextInput style={styles.input} placeholder="Food name" placeholderTextColor="#94a3b8" value={name} onChangeText={setName} />
            <Text style={styles.fieldLabel}>Assign category</Text>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setShowCategoryOptions((prev) => !prev)}>
              <Text style={[styles.dropdownText, !category && styles.dropdownPlaceholder]}>
                {category || 'Select category'}
              </Text>
              <Ionicons
                name={showCategoryOptions ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#64748b"
              />
            </TouchableOpacity>
            {showCategoryOptions ? (
              categories.length ? (
                <View style={styles.dropdownMenu}>
                  {categories.map((item) => {
                    const isActive = item.name === category;
                    return (
                      <TouchableOpacity
                        key={item._id}
                        style={[styles.dropdownOption, isActive && styles.dropdownOptionActive]}
                        onPress={() => {
                          setCategory(item.name);
                          setShowCategoryOptions(false);
                        }}>
                        <Text style={[styles.dropdownOptionText, isActive && styles.dropdownOptionTextActive]}>
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.helperRow}>
                  <Text style={styles.helperText}>No categories found yet. Create one first.</Text>
                  <TouchableOpacity
                    style={styles.inlineLinkButton}
                    onPress={() => router.push('/adminEntityForm?entity=category')}>
                    <Text style={styles.inlineLinkText}>Create category</Text>
                  </TouchableOpacity>
                </View>
              )
            ) : null}
            <Text style={styles.fieldLabel}>Assign branch</Text>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setShowRestaurantOptions((prev) => !prev)}>
              <Text style={[styles.dropdownText, !restaurant && styles.dropdownPlaceholder]}>
                {restaurant || 'Select branch'}
              </Text>
              <Ionicons
                name={showRestaurantOptions ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#64748b"
              />
            </TouchableOpacity>
            {showRestaurantOptions ? (
              restaurants.length ? (
                <View style={styles.dropdownMenu}>
                  {restaurants.map((item) => {
                    const isActive = item.name === restaurant;
                    return (
                      <TouchableOpacity
                        key={item._id}
                        style={[styles.dropdownOption, isActive && styles.dropdownOptionActive]}
                        onPress={() => {
                          setRestaurant(item.name);
                          setShowRestaurantOptions(false);
                        }}>
                        <Text style={[styles.dropdownOptionText, isActive && styles.dropdownOptionTextActive]}>{item.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.helperRow}>
                  <Text style={styles.helperText}>No branches found yet. Create one first.</Text>
                  <TouchableOpacity style={styles.inlineLinkButton} onPress={() => router.push('/adminEntityForm?entity=branch')}>
                    <Text style={styles.inlineLinkText}>Create branch</Text>
                  </TouchableOpacity>
                </View>
              )
            ) : null}
            <Text style={styles.fieldLabel}>Description</Text>
            <TextInput style={[styles.input, styles.textArea]} placeholder="Description" placeholderTextColor="#94a3b8" value={description} onChangeText={setDescription} multiline />
            <Text style={styles.fieldLabel}>Price</Text>
            <TextInput style={styles.input} placeholder="Price" placeholderTextColor="#94a3b8" value={price} onChangeText={setPrice} keyboardType="numeric" />
            <Text style={styles.fieldLabel}>Stock quantity</Text>
            <TextInput style={styles.input} placeholder="Stock quantity" placeholderTextColor="#94a3b8" value={stock} onChangeText={setStock} keyboardType="numeric" />
            <Text style={styles.fieldLabel}>Availability</Text>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.toggleChip, available && styles.toggleChipActive]}
                onPress={() => setAvailable(true)}>
                <Text style={[styles.toggleChipText, available && styles.toggleChipTextActive]}>Available</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleChip, !available && styles.toggleChipActive]}
                onPress={() => setAvailable(false)}>
                <Text style={[styles.toggleChipText, !available && styles.toggleChipTextActive]}>Unavailable</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleUpdateFood} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  content: { padding: 20, paddingBottom: 80 },
  backButton: { width: 44, height: 44, borderRadius: 16, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 18 },
  title: { fontSize: 28, fontFamily: APP_FONTS.black, color: '#0f172a' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 6, marginBottom: 18, fontFamily: APP_FONTS.medium },
  card: { backgroundColor: '#fff', borderRadius: 28, padding: 18 },
  imagePicker: { height: 220, borderRadius: 24, backgroundColor: '#fff7ed', overflow: 'hidden', marginBottom: 16 },
  previewImage: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  imageLabel: { marginTop: 10, color: '#9a3412', fontFamily: APP_FONTS.bold },
  fieldLabel: { color: '#0f172a', fontFamily: APP_FONTS.bold, fontSize: 14, marginBottom: 10 },
  dropdownTrigger: { height: 52, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#f8fafc', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  dropdownText: { color: '#0f172a', fontSize: 15, fontFamily: APP_FONTS.regular },
  dropdownPlaceholder: { color: '#94a3b8' },
  dropdownMenu: { borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#fff', marginBottom: 12, overflow: 'hidden' },
  dropdownOption: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dropdownOptionActive: { backgroundColor: '#edf5f0' },
  dropdownOptionText: { color: '#0f172a', fontSize: 14, fontFamily: APP_FONTS.medium },
  dropdownOptionTextActive: { color: '#176447', fontFamily: APP_FONTS.bold },
  helperRow: { marginBottom: 12 },
  helperText: { color: '#64748b', fontFamily: APP_FONTS.medium, fontSize: 13, marginBottom: 12, lineHeight: 19 },
  inlineLinkButton: { alignSelf: 'flex-start', marginTop: -2 },
  inlineLinkText: { color: '#176447', fontFamily: APP_FONTS.bold, fontSize: 13 },
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 20, padding: 16, fontSize: 15, color: '#0f172a', marginBottom: 14, fontFamily: APP_FONTS.regular },
  toggleRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  toggleChip: { flex: 1, height: 48, borderRadius: 18, borderWidth: 1, borderColor: '#dbe4ee', backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center' },
  toggleChipActive: { backgroundColor: '#edf5f0', borderColor: '#7bb49c' },
  toggleChipText: { color: '#475569', fontSize: 14, fontFamily: APP_FONTS.bold },
  toggleChipTextActive: { color: '#176447' },
  textArea: { minHeight: 120, textAlignVertical: 'top' },
  submitButton: { backgroundColor: accent, borderRadius: 50, height: 54, justifyContent: 'center', alignItems: 'center', marginTop: 6, shadowColor: '#176447', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.22, shadowRadius: 16, elevation: 6 },
  submitButtonText: { color: '#fff', fontSize: 15, fontFamily: APP_FONTS.xbold },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  lockTitle: { fontSize: 24, fontFamily: APP_FONTS.black, color: '#0f172a', marginTop: 14 },
  lockCopy: { fontSize: 15, color: '#64748b', marginTop: 6, fontFamily: APP_FONTS.medium },
});
