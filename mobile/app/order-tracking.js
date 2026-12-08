import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import api from '../src/services/api';
import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST } from '../src/theme/foodnest';
import { safeGoBack } from '../src/utils/navigation';
import DeliveryMap from '../src/components/DeliveryMap';

const steps = [
  { label: 'Confirmed', icon: 'checkmark' },
  { label: 'Preparing', icon: 'restaurant-outline' },
  { label: 'On the way', icon: 'bicycle-outline' },
  { label: 'Delivered', icon: 'home-outline' },
];

const statusIndex = { Pending: 0, Preparing: 1, Delivered: 3, Cancelled: -1 };

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([api.get(`/orders/${id}`), api.get('/settings')])
      .then(([orderResponse, settingsResponse]) => {
        setOrder(orderResponse.data);
        setSettings(settingsResponse.data || null);
      })
      .catch((error) => console.error('Tracking failed:', error))
      .finally(() => setLoading(false));
  }, [id]);

  const activeIndex = useMemo(() => statusIndex[order?.orderStatus || 'Pending'] ?? 0, [order]);
  const restaurantNames = useMemo(() => [...new Set(
    (order?.items || [])
      .map((item) => item.branch || item.restaurant || item.foodId?.branch || item.foodId?.restaurant)
      .filter(Boolean),
  )], [order]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={FOODNEST.orange} /></View>;
  if (!order) return <View style={styles.center}><Text style={styles.error}>Order not found.</Text><TouchableOpacity onPress={() => router.replace('/(tabs)/orders')}><Text style={styles.link}>Back to orders</Text></TouchableOpacity></View>;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => safeGoBack('/(tabs)/orders')}><Ionicons name="chevron-back" size={22} color={FOODNEST.ink} /></TouchableOpacity>
        <Text style={styles.title}>Order Tracking</Text>
        <TouchableOpacity
          style={styles.help}
          onPress={() => alert(
            settings
              ? `${settings.supportEmail}\n${settings.supportPhone}`
              : 'Support details are unavailable.',
          )}>
          <Text style={styles.helpText}>Help</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.statusTitle}>{order.orderStatus === 'Cancelled' ? 'Order Cancelled' : order.orderStatus === 'Delivered' ? 'Order Delivered' : 'Order Confirmed'}</Text>
        <Text style={styles.arrival}>
          {order.orderStatus === 'Cancelled'
            ? 'Please contact support if you need help.'
            : settings?.averageDeliveryTime
              ? `Estimated delivery: ${settings.averageDeliveryTime}–${Number(settings.averageDeliveryTime) + 10} min`
              : 'Delivery estimate unavailable'}
        </Text>
        <View style={styles.progress}>
          {steps.map((step, index) => {
            const active = activeIndex >= index;
            return (
              <React.Fragment key={step.label}>
                <View style={styles.step}>
                  <View style={[styles.stepDot, active && styles.stepDotActive]}><Ionicons name={step.icon} size={13} color={active ? '#fff' : FOODNEST.faint} /></View>
                  <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{step.label}</Text>
                </View>
                {index < steps.length - 1 ? <View style={[styles.stepLine, activeIndex > index && styles.stepLineActive]} /> : null}
              </React.Fragment>
            );
          })}
        </View>
      </View>

      <View style={styles.mapCard}>
        <DeliveryMap
          latitude={settings?.defaultLatitude}
          longitude={settings?.defaultLongitude}
          address={order.deliveryAddress}
          restaurantName={restaurantNames.join(', ')}
        />
      </View>

      <View style={styles.deliveryPanel}>
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}><Ionicons name="restaurant-outline" size={20} color={FOODNEST.orange} /></View>
          <View style={styles.detailCopy}>
            <Text style={styles.detailLabel}>Branch</Text>
            <Text style={styles.detailValue}>{restaurantNames.join(', ') || 'Branch unavailable'}</Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}><Ionicons name="location-outline" size={20} color={FOODNEST.orange} /></View>
          <View style={styles.detailCopy}>
            <Text style={styles.detailLabel}>Delivery address</Text>
            <Text style={styles.detailValue}>{order.deliveryAddress}</Text>
          </View>
        </View>
        <View style={styles.detailRow}>
          <View style={styles.detailIcon}><Ionicons name="card-outline" size={20} color={FOODNEST.orange} /></View>
          <View style={styles.detailCopy}>
            <Text style={styles.detailLabel}>Payment</Text>
            <Text style={styles.detailValue}>{order.paymentMethod}</Text>
          </View>
        </View>
      </View>
      <Text style={styles.orderId}>Order ID: #{order._id.slice(-12).toUpperCase()}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  header: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: FOODNEST.line },
  back: { width: 40 },
  title: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 17 },
  help: { width: 40, alignItems: 'flex-end' },
  helpText: { color: FOODNEST.orange, fontFamily: APP_FONTS.bold, fontSize: 12 },
  statusCard: { padding: 20 },
  statusTitle: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 18 },
  arrival: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 12, marginTop: 4 },
  progress: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 24 },
  step: { alignItems: 'center', width: 61 },
  stepDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: '#d8d8d8', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: FOODNEST.success, borderColor: FOODNEST.success },
  stepLabel: { fontFamily: APP_FONTS.bold, color: FOODNEST.faint, fontSize: 8, marginTop: 6, textAlign: 'center' },
  stepLabelActive: { color: FOODNEST.ink },
  stepLine: { flex: 1, height: 2, backgroundColor: '#dedede', marginTop: 13, marginHorizontal: -10 },
  stepLineActive: { backgroundColor: FOODNEST.success },
  mapCard: { height: 235, marginHorizontal: 18, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: FOODNEST.line },
  deliveryPanel: { margin: 18, borderRadius: 20, borderWidth: 1, borderColor: FOODNEST.line, paddingHorizontal: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: FOODNEST.line },
  detailIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: FOODNEST.orangePale, alignItems: 'center', justifyContent: 'center' },
  detailCopy: { flex: 1, marginLeft: 12 },
  detailLabel: { fontFamily: APP_FONTS.bold, color: FOODNEST.muted, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  detailValue: { fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 13, marginTop: 3 },
  map: { flex: 1, minHeight: 260, backgroundColor: '#f0eee8', overflow: 'hidden' },
  road: { position: 'absolute', height: 34, width: '150%', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e1ded7' },
  roadOne: { top: 70, left: -60, transform: [{ rotate: '21deg' }] },
  roadTwo: { top: 165, left: -70, transform: [{ rotate: '-18deg' }] },
  roadThree: { top: 115, left: -90, transform: [{ rotate: '68deg' }] },
  routeOne: { position: 'absolute', width: 4, height: 125, backgroundColor: FOODNEST.orange, left: '53%', top: 73, transform: [{ rotate: '25deg' }] },
  routeTwo: { position: 'absolute', width: 4, height: 78, backgroundColor: FOODNEST.orange, left: '44%', top: 168, transform: [{ rotate: '-48deg' }] },
  restaurantPin: { position: 'absolute', left: '35%', bottom: 30, width: 38, height: 38, borderRadius: 19, backgroundColor: FOODNEST.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff' },
  homePin: { position: 'absolute', right: '28%', top: 43, width: 38, height: 38, borderRadius: 19, backgroundColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#fff' },
  driverCard: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: FOODNEST.line },
  driverAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#6b3d2f', alignItems: 'center', justifyContent: 'center' },
  driverCopy: { flex: 1 },
  driverName: { fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 14 },
  driverRole: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 10, marginTop: 2 },
  driverRating: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  driverRatingText: { fontFamily: APP_FONTS.bold, color: FOODNEST.muted, fontSize: 10 },
  contactButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#f3f3f3', alignItems: 'center', justifyContent: 'center' },
  orderId: { paddingHorizontal: 18, paddingBottom: 17, fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 10 },
  error: { fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 18 },
  link: { marginTop: 12, color: FOODNEST.orange, fontFamily: APP_FONTS.bold },
});
