import React, { memo, useCallback, useContext, useEffect, useState } from 'react';
import { FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import api from '../../src/services/api';
import { CartContext } from '../../src/context/CartContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST, resolveFoodImage } from '../../src/theme/foodnest';
import { formatLKR } from '../../src/utils/currency';

const CartItemCard = memo(function CartItemCard({ item, onRemove, onUpdateQty }) {
  const imageUri = resolveFoodImage(api, item.image);
  return (
    <View style={styles.itemCard}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={styles.itemImage}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
      ) : (
        <View style={styles.itemFallback}>
          <Ionicons name="cafe-outline" size={26} color={FOODNEST.orange} />
        </View>
      )}
      <View style={styles.itemCopy}>
        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.itemCategory} numberOfLines={1}>{item.restaurant || item.branch || item.category}</Text>
        <Text style={styles.itemPrice}>{formatLKR(item.price)}</Text>
      </View>
      <View style={styles.itemActions}>
        <TouchableOpacity onPress={() => onRemove(item._id)} style={styles.removeButton} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="trash-outline" size={16} color="#ef4444" />
        </TouchableOpacity>
        <View style={styles.quantityPill}>
          <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} onPress={() => item.quantity === 1 ? onRemove(item._id) : onUpdateQty(item._id, item.quantity - 1)}>
            <Ionicons name="remove" size={15} color="#0f172a" />
          </TouchableOpacity>
          <Text style={styles.qtyText}>{item.quantity}</Text>
          <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} onPress={() => onUpdateQty(item._id, item.quantity + 1)}>
            <Ionicons name="add" size={15} color="#0f172a" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

export default function CartScreen() {
  const { cartItems, removeFromCart, updateQuantity, getCartTotal } = useContext(CartContext);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [coupons, setCoupons] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/settings'), api.get('/coupons')])
      .then(([settingsResponse, couponsResponse]) => {
        setDeliveryFee(Number(settingsResponse.data?.deliveryFee || 0));
        setTaxRate(Number(settingsResponse.data?.taxRate || 0));
        setCoupons(Array.isArray(couponsResponse.data) ? couponsResponse.data.filter((item) => item.isActive) : []);
      })
      .catch((error) => console.error('Cart configuration failed:', error));
  }, []);

  const subtotal = getCartTotal();
  const delivery = cartItems.length ? deliveryFee : 0;
  const taxes = (subtotal * taxRate) / 100;
  const total = subtotal + delivery + taxes;

  if (!cartItems.length) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.empty}>
          <View style={styles.emptyIcon}><Ionicons name="cart-outline" size={48} color={FOODNEST.orange} /></View>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyCopy}>Explore our handcrafted coffee and freshly baked bites to get started.</Text>
          <TouchableOpacity style={styles.browseButton} activeOpacity={0.88} onPress={() => router.push('/(tabs)/search')}>
            <Text style={styles.browseText}>Browse Menu</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const renderItem = useCallback(
    ({ item }) => (
      <CartItemCard
        item={item}
        onRemove={removeFromCart}
        onUpdateQty={updateQuantity}
      />
    ),
    [removeFromCart, updateQuantity]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <FlatList
        data={cartItems}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        updateCellsBatchingPeriod={50}
        ListHeaderComponent={
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>My Cart</Text>
              <Text style={styles.subtitle}>Review your items before checkout</Text>
            </View>
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}</Text>
            </View>
          </View>
        }
        renderItem={renderItem}
        ListFooterComponent={
          <View>
            <TouchableOpacity
              style={styles.promoCard}
              activeOpacity={0.88}
              onPress={() => alert(
                coupons.length
                  ? coupons.map((coupon) => `${coupon.code}: ${coupon.description}`).join('\n')
                  : 'No active promo codes are available.',
              )}>
              <View style={styles.promoIconWrap}>
                <Ionicons name="ticket-outline" size={20} color={FOODNEST.orange} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.promoTitle}>Have a promo code?</Text>
                <Text style={styles.promoSubtitle}>Tap to view and apply available offers</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </TouchableOpacity>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Order Summary</Text>
              <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text style={styles.summaryValue}>{formatLKR(subtotal)}</Text></View>
              <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Delivery Fee</Text><Text style={styles.summaryValue}>{formatLKR(delivery)}</Text></View>
              <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Taxes & Fees</Text><Text style={styles.summaryValue}>{formatLKR(taxes)}</Text></View>
              <View style={styles.totalRow}><Text style={styles.totalLabel}>Total Amount</Text><Text style={styles.totalValue}>{formatLKR(total)}</Text></View>
            </View>

            <TouchableOpacity style={styles.checkoutButton} activeOpacity={0.9} onPress={() => router.push('/checkout')}>
              <Text style={styles.checkoutText}>Proceed to Checkout</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 18, paddingBottom: 115 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 18 },
  title: { fontFamily: APP_FONTS.black, color: '#0f172a', fontSize: 26 },
  subtitle: { fontFamily: APP_FONTS.medium, color: '#64748b', fontSize: 12.5, marginTop: 2 },
  badgePill: { backgroundColor: '#edf5f0', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14 },
  badgeText: { fontFamily: APP_FONTS.bold, color: FOODNEST.orange, fontSize: 12 },
  itemCard: {
    minHeight: 90,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#eef2f6',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  itemImage: { width: 68, height: 68, borderRadius: 14, backgroundColor: FOODNEST.orangePale },
  itemFallback: { width: 68, height: 68, borderRadius: 14, backgroundColor: '#f4f9f6', alignItems: 'center', justifyContent: 'center' },
  itemCopy: { flex: 1, paddingHorizontal: 12 },
  itemName: { fontFamily: APP_FONTS.xbold, fontSize: 14, color: '#0f172a' },
  itemCategory: { marginTop: 2, fontFamily: APP_FONTS.medium, color: '#64748b', fontSize: 11.5 },
  itemPrice: { marginTop: 6, fontFamily: APP_FONTS.black, color: FOODNEST.orange, fontSize: 13.5 },
  itemActions: { alignItems: 'flex-end', justifyContent: 'space-between', height: 68 },
  removeButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#fee2e2', alignItems: 'center', justifyContent: 'center' },
  quantityPill: { height: 32, borderRadius: 16, backgroundColor: '#f1f5f9', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10 },
  qtyText: { minWidth: 14, textAlign: 'center', fontFamily: APP_FONTS.xbold, color: '#0f172a', fontSize: 13 },
  promoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 8,
    marginBottom: 16,
  },
  promoIconWrap: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  promoTitle: { fontFamily: APP_FONTS.xbold, color: '#0f172a', fontSize: 13 },
  promoSubtitle: { fontFamily: APP_FONTS.regular, color: '#64748b', fontSize: 11.5, marginTop: 1 },
  summaryCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  summaryCardTitle: { fontFamily: APP_FONTS.black, fontSize: 15, color: '#0f172a', marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontFamily: APP_FONTS.regular, color: '#64748b', fontSize: 13 },
  summaryValue: { fontFamily: APP_FONTS.bold, color: '#0f172a', fontSize: 13 },
  totalRow: { borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 14, marginTop: 4, flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontFamily: APP_FONTS.black, color: '#0f172a', fontSize: 15.5 },
  totalValue: { fontFamily: APP_FONTS.black, color: FOODNEST.orange, fontSize: 18 },
  checkoutButton: {
    height: 54,
    borderRadius: 27,
    backgroundColor: FOODNEST.orange,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
    shadowColor: FOODNEST.orange,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 3,
  },
  checkoutText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 15 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: APP_FONTS.black, color: '#0f172a', fontSize: 22, marginTop: 18 },
  emptyCopy: { fontFamily: APP_FONTS.regular, color: '#64748b', fontSize: 13.5, textAlign: 'center', marginTop: 6, lineHeight: 20, maxWidth: 280 },
  browseButton: { marginTop: 22, backgroundColor: FOODNEST.orange, borderRadius: 25, paddingHorizontal: 24, paddingVertical: 14 },
  browseText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 14 },
});
