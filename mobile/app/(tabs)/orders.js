import React, { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect } from 'expo-router';

import api from '../../src/services/api';
import { AuthContext } from '../../src/context/AuthContext';
import { CartContext } from '../../src/context/CartContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST, CARD_SHADOW } from '../../src/theme/foodnest';
import { formatLKR } from '../../src/utils/currency';

const filters = ['All', 'Ongoing', 'Completed', 'Cancelled'];

const filterOrder = (filter, status) => {
  if (filter === 'All') return true;
  if (filter === 'Ongoing') return status === 'Pending' || status === 'Preparing';
  if (filter === 'Completed') return status === 'Delivered';
  return status === filter;
};

const OrderCard = memo(function OrderCard({ item, onReorder, onCancel, cancelling }) {
  const status = item.orderStatus || 'Pending';
  const ongoing = status === 'Pending' || status === 'Preparing';
  const restaurantNames = [...new Set(
    (item.items || [])
      .map((orderItem) => orderItem.branch || orderItem.restaurant || orderItem.foodId?.branch || orderItem.foodId?.restaurant)
      .filter(Boolean),
  )];

  let badgeBg = '#fef3c7';
  let badgeTextColor = '#b45309';
  if (status === 'Delivered') {
    badgeBg = '#dcfce7';
    badgeTextColor = '#15803d';
  } else if (status === 'Cancelled') {
    badgeBg = '#fee2e2';
    badgeTextColor = '#b91c1c';
  }

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.92} onPress={() => router.push(`/order-tracking?id=${item._id}`)}>
      <View style={styles.cardTop}>
        <View style={styles.restaurantMark}><Ionicons name="cafe-outline" size={24} color={FOODNEST.orange} /></View>
        <View style={styles.cardCopy}>
          <Text style={styles.restaurantName} numberOfLines={1}>{restaurantNames.join(', ') || 'Morning Mug Café'}</Text>
          <Text style={styles.orderId}>Order #{item._id.slice(-8).toUpperCase()}</Text>
          <Text style={styles.orderDate}>{item.createdAt ? new Date(item.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently'}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.statusText, { color: badgeTextColor }]}>{ongoing ? 'Ongoing' : status}</Text>
        </View>
      </View>
      <View style={styles.cardBottom}>
        <View>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.total}>{formatLKR(item.totalAmount)}</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.outlineButton} onPress={() => onReorder(item)}>
            <Text style={styles.outlineText}>Re-order</Text>
          </TouchableOpacity>
          {ongoing ? (
            <TouchableOpacity style={styles.trackButton} onPress={() => router.push(`/order-tracking?id=${item._id}`)}>
              <Text style={styles.trackText}>Track Order</Text>
            </TouchableOpacity>
          ) : null}
          {ongoing ? (
            <TouchableOpacity style={styles.cancelButton} disabled={cancelling === item._id} onPress={() => onCancel(item._id)}>
              <Ionicons name="close-circle-outline" size={20} color={FOODNEST.danger} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
});

export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');
  const [cancelling, setCancelling] = useState('');
  const lastFetchRef = useRef(0);
  const { userToken, isLoading } = useContext(AuthContext);
  const { addToCart } = useContext(CartContext);

  const fetchOrders = useCallback((force = false) => {
    if (!userToken) return;
    const now = Date.now();
    if (!force && lastFetchRef.current && now - lastFetchRef.current < 30000) {
      return;
    }
    if (!orders.length) setLoading(true);
    api.get('/orders/my')
      .then(({ data }) => {
        setOrders(Array.isArray(data) ? data : []);
        lastFetchRef.current = Date.now();
      })
      .catch((error) => console.error('Orders failed:', error))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, [userToken, orders.length]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);
  useFocusEffect(useCallback(() => { fetchOrders(false); }, [fetchOrders]));

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders(true);
  }, [fetchOrders]);

  const visibleOrders = useMemo(() => orders.filter((order) => filterOrder(filter, order.orderStatus || 'Pending')), [filter, orders]);

  const cancelOrder = useCallback((id) => {
    Alert.alert('Cancel order', 'Do you want to cancel this order?', [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: async () => {
          try {
            setCancelling(id);
            await api.put(`/orders/${id}/cancel`);
            setOrders((items) => items.map((order) => order._id === id ? { ...order, orderStatus: 'Cancelled' } : order));
          } catch (error) {
            alert(error?.response?.data?.message || 'Could not cancel this order.');
          } finally {
            setCancelling('');
          }
        },
      },
    ]);
  }, []);

  const reorder = useCallback((order) => {
    order.items?.forEach((item) => addToCart({
      _id: item.foodId?._id || item.foodId || item._id,
      name: item.name,
      price: item.price,
      image: item.image,
      branch: item.branch || item.restaurant || item.foodId?.branch || item.foodId?.restaurant,
      restaurant: item.branch || item.restaurant || item.foodId?.branch || item.foodId?.restaurant,
    }, item.quantity || 1));
    router.push('/(tabs)/cart');
  }, [addToCart]);

  const renderItem = useCallback(
    ({ item }) => <OrderCard item={item} onReorder={reorder} onCancel={cancelOrder} cancelling={cancelling} />,
    [reorder, cancelOrder, cancelling]
  );

  if (isLoading) return null;
  if (!userToken) return <Redirect href="/(auth)/login" />;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <FlatList
        data={visibleOrders}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        updateCellsBatchingPeriod={50}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[FOODNEST.orange]}
            tintColor={FOODNEST.orange}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>My Orders</Text>
              <Text style={styles.subtitle}>Track active orders or re-order your favorites</Text>
            </View>
            <View style={styles.filters}>
              {filters.map((item) => (
                <TouchableOpacity key={item} style={[styles.filterPill, filter === item && styles.filterPillActive]} onPress={() => setFilter(item)}>
                  <Text style={[styles.filterPillText, filter === item && styles.filterPillTextActive]}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        }
        renderItem={renderItem}
        ListEmptyComponent={loading ? <ActivityIndicator color={FOODNEST.orange} style={styles.loader} /> : <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name="receipt-outline" size={44} color={FOODNEST.orange} /></View><Text style={styles.emptyTitle}>No orders here yet</Text><Text style={styles.emptyCopy}>Your café orders will appear in this list.</Text></View>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 18, paddingBottom: 115 },
  header: { marginTop: 4, marginBottom: 16 },
  title: { fontFamily: APP_FONTS.black, fontSize: 26, color: '#0f172a' },
  subtitle: { fontFamily: APP_FONTS.medium, fontSize: 12.5, color: '#64748b', marginTop: 2 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  filterPill: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f1f5f9' },
  filterPillActive: { backgroundColor: FOODNEST.orange },
  filterPillText: { color: '#64748b', fontFamily: APP_FONTS.bold, fontSize: 12 },
  filterPillTextActive: { color: '#fff' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#eef2f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  restaurantMark: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  cardCopy: { flex: 1, paddingHorizontal: 12 },
  restaurantName: { fontFamily: APP_FONTS.xbold, fontSize: 14.5, color: '#0f172a' },
  orderId: { fontFamily: APP_FONTS.medium, fontSize: 11, color: '#94a3b8', marginTop: 3 },
  orderDate: { fontFamily: APP_FONTS.regular, fontSize: 11, color: '#64748b', marginTop: 2 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontFamily: APP_FONTS.bold, fontSize: 11 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  totalLabel: { fontFamily: APP_FONTS.regular, fontSize: 10, color: '#94a3b8' },
  total: { fontFamily: APP_FONTS.black, fontSize: 15, color: '#0f172a' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  outlineButton: { height: 34, borderRadius: 17, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#f8fafc', paddingHorizontal: 14, justifyContent: 'center' },
  outlineText: { color: '#0f172a', fontFamily: APP_FONTS.bold, fontSize: 11 },
  trackButton: { height: 34, borderRadius: 17, backgroundColor: FOODNEST.orange, paddingHorizontal: 15, justifyContent: 'center' },
  trackText: { color: '#fff', fontFamily: APP_FONTS.bold, fontSize: 11 },
  cancelButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  loader: { paddingVertical: 50 },
  empty: { alignItems: 'center', paddingVertical: 55 },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { fontFamily: APP_FONTS.xbold, color: '#0f172a', fontSize: 18 },
  emptyCopy: { fontFamily: APP_FONTS.regular, color: '#64748b', fontSize: 13, marginTop: 5 },
});
