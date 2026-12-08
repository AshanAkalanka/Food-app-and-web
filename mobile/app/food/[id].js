import React, { useContext, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import api from '../../src/services/api';
import { AuthContext } from '../../src/context/AuthContext';
import { CartContext } from '../../src/context/CartContext';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST, resolveFoodImage } from '../../src/theme/foodnest';
import { formatLKR } from '../../src/utils/currency';
import { safeGoBack } from '../../src/utils/navigation';
import AppLoading from '../../src/components/AppLoading';

export default function FoodDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [food, setFood] = useState(null);
  const [restaurantDetails, setRestaurantDetails] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const { userInfo } = useContext(AuthContext);
  const { addToCart, getItemQuantity } = useContext(CartContext);
  const { isFavorite, toggleFavorite } = useContext(FavoritesContext);
  const isAdmin = userInfo?.role === 'admin';

  useEffect(() => {
    if (!id) return;
    api.get(`/foods/${id}`)
      .then(async ({ data }) => {
        setFood(data);
        const [branchesResponse, settingsResponse] = await Promise.all([
          api.get('/branches').catch(() => api.get('/restaurants')),
          api.get('/settings'),
        ]);
        const branches = Array.isArray(branchesResponse.data) ? branchesResponse.data : [];
        const branchName = data.branch || data.restaurant;
        setRestaurantDetails(branches.find((item) => item.name === branchName) || null);
        setSettings(settingsResponse.data || null);
      })
      .catch((error) => console.error('Food details failed:', error))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <AppLoading fullscreen message="Preparing menu item..." />;
  }

  if (!food) {
    return (
      <View style={styles.center}>
        <Ionicons name="fast-food-outline" size={56} color={FOODNEST.orange} />
        <Text style={styles.notFound}>Food item not found</Text>
        <TouchableOpacity style={styles.smallButton} onPress={() => safeGoBack('/(tabs)')}><Text style={styles.smallButtonText}>Go back</Text></TouchableOpacity>
      </View>
    );
  }

  const available = food.available !== false && Number(food.stock ?? 1) > 0;
  const currentInCart = getItemQuantity(food._id);
  const maxQty = Math.max(1, Number(food.stock || 99) - currentInCart);
  const total = Number(food.price || 0) * qty;
  const imageUri = resolveFoodImage(api, food.image);

  const handleAdd = () => {
    addToCart(food, qty);
    alert('Added to cart!');
    router.push('/(tabs)/cart');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.heroImage}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          ) : (
            <Image
              source={require('../../assets/images/foodnest-hero.png')}
              style={styles.heroFallback}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          )}
          <View style={styles.heroShade} />
          <View style={styles.heroActions}>
            <TouchableOpacity style={styles.roundButton} onPress={() => safeGoBack('/(tabs)')}><Ionicons name="chevron-back" size={21} color={FOODNEST.ink} /></TouchableOpacity>
            {isAdmin ? (
              <TouchableOpacity style={styles.editButton} onPress={() => router.push(`/adminEditFood?id=${food._id}`)}><Text style={styles.editText}>Edit</Text></TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.roundButton} onPress={() => toggleFavorite(food)}>
                <Ionicons name={isFavorite(food._id) ? 'heart' : 'heart-outline'} size={20} color={isFavorite(food._id) ? FOODNEST.orange : FOODNEST.ink} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.sheet}>
          <Text style={styles.name}>{food.name}</Text>
          <Text style={styles.restaurant}>{food.branch || food.restaurant || food.category}</Text>
          <View style={styles.metaRow}>
            <View style={styles.meta}><Ionicons name="star" size={14} color={FOODNEST.warning} /><Text style={styles.metaText}>{Number(food.rating || 0).toFixed(1)} ({food.numReviews || 0})</Text></View>
            <View style={styles.meta}>
              <Ionicons name="time-outline" size={15} color={FOODNEST.orange} />
              <Text style={styles.metaText}>
                {Number(restaurantDetails?.deliveryTime || settings?.averageDeliveryTime || 0)
                  ? `${Number(restaurantDetails?.deliveryTime || settings?.averageDeliveryTime)}–${Number(restaurantDetails?.deliveryTime || settings?.averageDeliveryTime) + 10} min`
                  : 'Delivery time unavailable'}
              </Text>
            </View>
            <Text style={styles.price}>{formatLKR(food.price)}</Text>
          </View>

          <Text style={styles.description}>{food.description}</Text>

          {!isAdmin ? (
            <>
              <View style={styles.divider} />
              <View style={styles.quantityRow}>
                <TouchableOpacity style={styles.qtyButton} onPress={() => setQty(Math.max(1, qty - 1))}><Ionicons name="remove" size={18} color={FOODNEST.ink} /></TouchableOpacity>
                <Text style={styles.qtyValue}>{qty}</Text>
                <TouchableOpacity style={styles.qtyButton} onPress={() => setQty(Math.min(maxQty, qty + 1))}><Ionicons name="add" size={18} color={FOODNEST.ink} /></TouchableOpacity>
              </View>

              {food.reviews?.length ? (
                <View style={styles.reviewCard}>
                  <Text style={styles.sectionTitle}>What people say</Text>
                  <Text style={styles.reviewName}>{food.reviews[food.reviews.length - 1].name}</Text>
                  <Text style={styles.reviewText}>{food.reviews[food.reviews.length - 1].comment}</Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>

      {!isAdmin ? (
        <View style={styles.footer}>
          <TouchableOpacity style={[styles.addButton, !available && styles.disabled]} disabled={!available} onPress={handleAdd}>
            <Text style={styles.addText}>{available ? 'Add to Cart' : 'Unavailable'}</Text>
            <Text style={styles.addPrice}>{formatLKR(total)}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', padding: 24 },
  content: { paddingBottom: 105 },
  hero: { height: 330, backgroundColor: '#2b170f', position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroFallback: { width: '100%', height: '100%' },
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.12)' },
  heroActions: { position: 'absolute', top: 16, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  roundButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  editButton: { height: 40, borderRadius: 50, backgroundColor: '#fff', paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  editText: { fontFamily: APP_FONTS.xbold, color: FOODNEST.orange },
  sheet: { marginTop: -24, backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 21 },
  name: { fontFamily: APP_FONTS.black, fontSize: 25, color: FOODNEST.ink },
  restaurant: { fontFamily: APP_FONTS.regular, fontSize: 13, color: FOODNEST.muted, marginTop: 3 },
  metaRow: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 15 },
  meta: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  metaText: { fontFamily: APP_FONTS.bold, fontSize: 12, color: FOODNEST.muted },
  price: { marginLeft: 'auto', fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 17 },
  description: { marginTop: 17, color: FOODNEST.muted, fontFamily: APP_FONTS.regular, fontSize: 14, lineHeight: 22 },
  divider: { height: 1, backgroundColor: FOODNEST.line, marginVertical: 20 },
  sectionTitle: { fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 16, marginBottom: 8 },
  option: { minHeight: 55, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: FOODNEST.line },
  optionName: { color: FOODNEST.ink, fontFamily: APP_FONTS.bold, fontSize: 13 },
  optionPrice: { color: FOODNEST.muted, fontFamily: APP_FONTS.regular, fontSize: 11, marginTop: 2 },
  checkbox: { width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: '#cfcfcf', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: FOODNEST.orange, borderColor: FOODNEST.orange },
  quantityRow: { marginTop: 20, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: '#f6f6f6', borderRadius: 50, paddingHorizontal: 4 },
  qtyButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  qtyValue: { width: 32, textAlign: 'center', fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 16 },
  reviewCard: { marginTop: 20, padding: 15, backgroundColor: FOODNEST.orangePale, borderRadius: 14 },
  reviewName: { fontFamily: APP_FONTS.bold, color: FOODNEST.ink, fontSize: 13 },
  reviewText: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, lineHeight: 19, fontSize: 12, marginTop: 4 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 14, paddingBottom: 22, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: FOODNEST.line },
  addButton: { height: 56, borderRadius: 50, backgroundColor: FOODNEST.orange, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  addText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 15 },
  addPrice: { color: '#fff', fontFamily: APP_FONTS.black, fontSize: 15 },
  disabled: { backgroundColor: '#bdbdbd' },
  notFound: { fontFamily: APP_FONTS.black, fontSize: 20, color: FOODNEST.ink, marginTop: 14 },
  smallButton: { marginTop: 18, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 50, backgroundColor: FOODNEST.orange },
  smallButtonText: { color: '#fff', fontFamily: APP_FONTS.bold },
});
