import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import api from '../src/services/api';
import { AuthContext } from '../src/context/AuthContext';
import { CartContext } from '../src/context/CartContext';
import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST } from '../src/theme/foodnest';
import { formatLKR } from '../src/utils/currency';
import { safeGoBack } from '../src/utils/navigation';

const CheckoutRow = ({ icon, title, children, action }) => (
  <View style={styles.checkoutRow}>
    <View style={styles.rowIcon}><Ionicons name={icon} size={20} color={FOODNEST.orange} /></View>
    <View style={styles.rowCopy}><Text style={styles.rowTitle}>{title}</Text>{children}</View>
    {action}
  </View>
);

export default function CheckoutScreen() {
  const { userToken, isLoading, userInfo } = useContext(AuthContext);
  const { cartItems, getCartTotal, clearCart } = useContext(CartContext);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [promoCode, setPromoCode] = useState('');
  const [promo, setPromo] = useState(null);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [averageDeliveryTime, setAverageDeliveryTime] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('deliveryAddress').then((raw) => {
      if (!raw) return;
      try {
        const saved = JSON.parse(raw);
        setAddress(saved.address || '');
        setCity(saved.city || '');
        setPostalCode(saved.postalCode || '');
        setCountry(saved.country || '');
      } catch (error) {
        console.error('Saved address is invalid:', error);
      }
    });
    api.get('/settings').then(({ data }) => {
      const fee = Number(data?.deliveryFee);
      if (Number.isFinite(fee) && fee >= 0) setDeliveryFee(fee);
      const time = Number(data?.averageDeliveryTime);
      if (Number.isFinite(time) && time > 0) setAverageDeliveryTime(time);
      const configuredTaxRate = Number(data?.taxRate);
      if (Number.isFinite(configuredTaxRate) && configuredTaxRate >= 0) setTaxRate(configuredTaxRate);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (['Cash on Delivery', 'Card on Delivery'].includes(userInfo?.preferredPaymentMethod)) {
      setPaymentMethod(userInfo.preferredPaymentMethod);
    }
  }, [userInfo?.preferredPaymentMethod]);

  const subtotal = getCartTotal();
  const discount =
    promo?.discountType === 'percent'
      ? (subtotal * Number(promo.discountValue || 0)) / 100
      : promo?.discountType === 'flat'
        ? Number(promo.discountValue || 0)
        : 0;
  const finalDelivery = promo?.discountType === 'free_shipping' ? 0 : deliveryFee;
  const taxes = (subtotal * taxRate) / 100;
  const total = Math.max(0, subtotal + finalDelivery + taxes - discount);
  const completeAddress = useMemo(() => [address, city, postalCode, country].filter(Boolean).join(', '), [address, city, postalCode, country]);

  if (isLoading) return null;
  if (!userToken) return <Redirect href="/(auth)/login" />;
  if (!cartItems.length) return <Redirect href="/(tabs)/cart" />;

  const applyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      alert('Enter a promo code first.');
      return;
    }
    try {
      const { data } = await api.get('/coupons');
      const coupon = (Array.isArray(data) ? data : []).find((item) => item.code === code);
      const expired = coupon?.expiresAt && new Date(coupon.expiresAt) < new Date();
      if (!coupon || !coupon.isActive || expired) {
        alert('This promo code is invalid or expired.');
        return;
      }
      if (subtotal < Number(coupon.minimumOrderAmount || 0)) {
        alert(`Minimum order is ${formatLKR(coupon.minimumOrderAmount)}.`);
        return;
      }
      setPromo(coupon);
    } catch (_error) {
      alert('Could not validate the promo code right now.');
    }
  };

  const submitOrder = async () => {
    if (!address.trim() || !city.trim() || !postalCode.trim() || !country.trim()) {
      alert('Please complete your delivery address.');
      return;
    }
    try {
      setSubmitting(true);
      await AsyncStorage.setItem('deliveryAddress', JSON.stringify({ address: address.trim(), city: city.trim(), postalCode: postalCode.trim(), country: country.trim() }));
      const { data } = await api.post('/orders', {
        items: cartItems.map((item) => ({
          foodId: item._id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          image: item.image,
          restaurant: item.restaurant,
        })),
        totalAmount: total,
        deliveryAddress: completeAddress,
        paymentMethod,
      });
      clearCart();
      router.replace(`/order-tracking?id=${data._id}`);
    } catch (error) {
      console.error('Checkout failed:', error);
      alert(error?.response?.data?.message || 'Could not place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => safeGoBack('/(tabs)/cart')}><Ionicons name="chevron-back" size={22} color={FOODNEST.ink} /></TouchableOpacity>
          <Text style={styles.title}>Checkout</Text>
          <View style={styles.back} />
        </View>

        <CheckoutRow icon="location-outline" title="Delivery Address">
          <TextInput style={styles.inlineInput} placeholder="Street address" placeholderTextColor={FOODNEST.faint} value={address} onChangeText={setAddress} />
          <View style={styles.addressGrid}>
            <TextInput style={styles.halfInput} placeholder="City" placeholderTextColor={FOODNEST.faint} value={city} onChangeText={setCity} />
            <TextInput style={styles.halfInput} placeholder="Postal code" placeholderTextColor={FOODNEST.faint} value={postalCode} onChangeText={setPostalCode} />
          </View>
          <TextInput style={styles.inlineInput} placeholder="Country" placeholderTextColor={FOODNEST.faint} value={country} onChangeText={setCountry} />
        </CheckoutRow>

        <CheckoutRow icon="time-outline" title="Delivery Time">
          <Text style={styles.rowValue}>
            {averageDeliveryTime ? `ASAP (${averageDeliveryTime}–${averageDeliveryTime + 10} min)` : 'Calculated when ordering'}
          </Text>
        </CheckoutRow>

        <CheckoutRow icon="card-outline" title="Payment Method">
          <View style={styles.paymentOptions}>
            {['Cash on Delivery', 'Card on Delivery'].map((method) => (
              <TouchableOpacity key={method} style={[styles.paymentPill, paymentMethod === method && styles.paymentPillActive]} onPress={() => setPaymentMethod(method)}>
                <Ionicons name={method.includes('Card') ? 'card' : 'cash'} size={16} color={paymentMethod === method ? FOODNEST.orange : FOODNEST.muted} />
                <Text style={[styles.paymentText, paymentMethod === method && styles.paymentTextActive]}>{method}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </CheckoutRow>

        <View style={styles.promoRow}>
          <TextInput style={styles.promoInput} placeholder="Promo code" placeholderTextColor={FOODNEST.faint} value={promoCode} onChangeText={setPromoCode} autoCapitalize="characters" />
          <TouchableOpacity style={styles.applyButton} onPress={applyPromo}><Text style={styles.applyText}>Apply</Text></TouchableOpacity>
        </View>
        {promo ? <Text style={styles.applied}>Applied: {promo.code}</Text> : null}

        <View style={styles.summary}>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text style={styles.summaryValue}>{formatLKR(subtotal)}</Text></View>
          {discount ? <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Discount</Text><Text style={styles.discount}>- {formatLKR(discount)}</Text></View> : null}
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Delivery Fee</Text><Text style={styles.summaryValue}>{formatLKR(finalDelivery)}</Text></View>
          <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Taxes & Fees</Text><Text style={styles.summaryValue}>{formatLKR(taxes)}</Text></View>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>{formatLKR(total)}</Text></View>
        </View>

        <TouchableOpacity style={[styles.placeButton, submitting && styles.disabled]} disabled={submitting} onPress={submitOrder}>
          <Text style={styles.placeText}>{submitting ? 'Placing Order...' : 'Place Order'}</Text>
          <Text style={styles.placeText}>{formatLKR(total)}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 18, paddingBottom: 34 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5, marginBottom: 12 },
  back: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontFamily: APP_FONTS.black, fontSize: 20, color: FOODNEST.ink },
  checkoutRow: { flexDirection: 'row', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: FOODNEST.line },
  rowIcon: { width: 38, paddingTop: 1 },
  rowCopy: { flex: 1 },
  rowTitle: { fontFamily: APP_FONTS.xbold, fontSize: 14, color: FOODNEST.ink, marginBottom: 8 },
  rowValue: { fontFamily: APP_FONTS.regular, fontSize: 13, color: FOODNEST.muted },
  inlineInput: { height: 42, borderWidth: 1, borderColor: FOODNEST.line, borderRadius: 50, paddingHorizontal: 16, color: FOODNEST.ink, fontFamily: APP_FONTS.regular, fontSize: 12, marginBottom: 8 },
  addressGrid: { flexDirection: 'row', gap: 8 },
  halfInput: { flex: 1, height: 42, borderWidth: 1, borderColor: FOODNEST.line, borderRadius: 50, paddingHorizontal: 16, color: FOODNEST.ink, fontFamily: APP_FONTS.regular, fontSize: 12, marginBottom: 8 },
  paymentOptions: { flexDirection: 'row', gap: 8 },
  paymentPill: { height: 39, borderRadius: 50, borderWidth: 1, borderColor: FOODNEST.line, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14 },
  paymentPillActive: { borderColor: FOODNEST.orange, backgroundColor: FOODNEST.orangePale },
  paymentText: { fontFamily: APP_FONTS.bold, color: FOODNEST.muted, fontSize: 11 },
  paymentTextActive: { color: FOODNEST.orange },
  promoRow: { flexDirection: 'row', gap: 9, marginTop: 18 },
  promoInput: { flex: 1, height: 48, borderWidth: 1, borderColor: FOODNEST.line, borderRadius: 50, paddingHorizontal: 18, fontFamily: APP_FONTS.regular, color: FOODNEST.ink },
  applyButton: { height: 48, borderRadius: 50, backgroundColor: FOODNEST.ink, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 13 },
  applied: { color: FOODNEST.success, fontFamily: APP_FONTS.bold, fontSize: 11, marginTop: 7 },
  summary: { marginTop: 22 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  summaryLabel: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 13 },
  summaryValue: { fontFamily: APP_FONTS.bold, color: FOODNEST.ink, fontSize: 13 },
  discount: { fontFamily: APP_FONTS.bold, color: FOODNEST.success, fontSize: 13 },
  totalRow: { borderTopWidth: 1, borderTopColor: FOODNEST.line, paddingTop: 15, marginTop: 3, flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 16 },
  totalValue: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 18 },
  placeButton: { height: 56, borderRadius: 50, backgroundColor: FOODNEST.orange, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 25 },
  placeText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 15 },
  disabled: { opacity: 0.65 },
});
