import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import api from '../src/services/api';
import { AuthContext } from '../src/context/AuthContext';
import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST } from '../src/theme/foodnest';
import { formatLKR } from '../src/utils/currency';
import { safeGoBack } from '../src/utils/navigation';

const accent = FOODNEST.orange;
const tabs = [
  { key: 'menu', label: 'Menu' },
  { key: 'orders', label: 'Orders' },
  { key: 'users', label: 'Users' },
  { key: 'restaurants', label: 'Branches' },
  { key: 'categories', label: 'Categories' },
  { key: 'coupons', label: 'Coupons' },
  { key: 'settings', label: 'Settings' },
];

const getTabMeta = (activeTab) => {
  switch (activeTab) {
    case 'menu':
      return { addLabel: 'Add food', addRoute: '/adminAddFood' };
    case 'users':
      return { addLabel: '', addRoute: '' };
    case 'restaurants':
    case 'branches':
      return { addLabel: 'Add branch', addRoute: '/adminEntityForm?entity=branch' };
    case 'categories':
      return { addLabel: 'Add category', addRoute: '/adminEntityForm?entity=category' };
    case 'coupons':
      return { addLabel: 'Add coupon', addRoute: '/adminEntityForm?entity=coupon' };
    case 'settings':
      return { addLabel: 'Add category', addRoute: '/adminEntityForm?entity=category' };
    default:
      return { addLabel: '', addRoute: '' };
  }
};

export default function AdminDashboardScreen() {
  const { tab } = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState('menu');
  const [foods, setFoods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [settingsRecord, setSettingsRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { userInfo } = useContext(AuthContext);

  const dashboardStats = useMemo(() => {
    const revenue = orders.reduce((acc, item) => acc + Number(item.totalAmount || 0), 0);
    return {
      foods: foods.length,
      orders: orders.length,
      users: users.length,
      restaurants: restaurants.length,
      categories: categories.length,
      coupons: coupons.length,
      revenue,
    };
  }, [categories.length, coupons.length, foods.length, orders, restaurants.length, users.length]);

  const activeTabMeta = useMemo(() => getTabMeta(activeTab), [activeTab]);

  const loadDashboardData = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    else setRefreshing(true);

    try {
      const [foodsRes, ordersRes, usersRes, restaurantsRes, categoriesRes, couponsRes, settingsRes] =
        await Promise.allSettled([
          api.get('/foods'),
          api.get('/orders'),
          api.get('/users'),
          api.get('/branches?includeInactive=true').catch(() => api.get('/restaurants?includeInactive=true')),
          api.get('/categories'),
          api.get('/coupons'),
          api.get('/settings'),
        ]);

      const foodsData =
        foodsRes.status === 'fulfilled' && Array.isArray(foodsRes.value.data)
          ? foodsRes.value.data
          : [];

      setFoods(foodsData);
      if (ordersRes.status === 'fulfilled') setOrders(Array.isArray(ordersRes.value.data) ? ordersRes.value.data : []);

      if (usersRes.status === 'fulfilled') {
        setUsers(Array.isArray(usersRes.value.data) ? usersRes.value.data : []);
      } else {
        try {
          const fallbackUsersRes = await api.get('/auth/users');
          const fallbackUsersData = fallbackUsersRes.data;
          const normalizedUsers = Array.isArray(fallbackUsersData?.users)
            ? fallbackUsersData.users
            : Array.isArray(fallbackUsersData)
              ? fallbackUsersData
              : [];
          setUsers(normalizedUsers);
        } catch (fallbackError) {
          console.error('Failed to load users from both /users and /auth/users', fallbackError);
          setUsers([]);
        }
      }

      if (restaurantsRes.status === 'fulfilled') {
        setRestaurants(Array.isArray(restaurantsRes.value.data) ? restaurantsRes.value.data : []);
      }

      if (categoriesRes.status === 'fulfilled') {
        const categoryRecords = Array.isArray(categoriesRes.value.data) ? categoriesRes.value.data : [];

        if (categoryRecords.length > 0) {
          setCategories(categoryRecords);
        } else {
          const derivedList = [...new Set(foodsData.map((item) => item.category).filter(Boolean))];
          const fallbackCategories = derivedList.map((name) => ({
            _id: `derived-${name}`,
            name,
            description: 'Derived category',
            isActive: true,
          }));

          setCategories(fallbackCategories);
        }
      } else {
        const derivedList = [...new Set(foodsData.map((item) => item.category).filter(Boolean))];
        const fallbackCategories = derivedList.map((name) => ({
          _id: `derived-${name}`,
          name,
          description: 'Derived category',
          isActive: true,
        }));

        setCategories(fallbackCategories);
      }

      if (couponsRes.status === 'fulfilled') setCoupons(Array.isArray(couponsRes.value.data) ? couponsRes.value.data : []);
      if (settingsRes.status === 'fulfilled' && settingsRes.value.data) {
        setSettingsRecord(settingsRes.value.data);
      }
    } catch (error) {
      console.error('Unexpected dashboard error', error);
      alert('Could not load admin data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (userInfo?.role === 'admin') {
      loadDashboardData(true);
    }
  }, [userInfo?.role]);

  useEffect(() => {
    if (tabs.some((item) => item.key === tab)) {
      setActiveTab(tab);
    }
  }, [tab]);

  const data = useMemo(() => {
    switch (activeTab) {
      case 'menu':
        return foods;
      case 'orders':
        return orders;
      case 'users':
        return users;
      case 'restaurants':
        return restaurants;
      case 'categories':
        return categories;
      case 'coupons':
        return coupons;
      case 'settings':
        return settingsRecord ? [settingsRecord] : [];
      default:
        return [];
    }
  }, [activeTab, foods, orders, users, restaurants, categories, coupons, settingsRecord]);

  const removeById = (setter, id) => setter((prev) => prev.filter((item) => item._id !== id));

  const handleDelete = async (endpoint, setter, id, fallbackMessage) => {
    try {
      await api.delete(`${endpoint}/${id}`);
      removeById(setter, id);
    } catch (error) {
      console.error(`Failed to delete ${endpoint}`, error);
      alert(error?.response?.data?.message || fallbackMessage);
    }
  };

  const handleUpdateOrderStatus = async (id, status) => {
    try {
      const { data: updatedOrder } = await api.put(`/orders/${id}/status`, { status });
      setOrders((prev) => prev.map((item) => (item._id === id ? updatedOrder : item)));
    } catch (error) {
      console.error('Failed to update order status', error);
      alert(error?.response?.data?.message || 'Unable to update order status.');
    }
  };

  const handleToggleAvailability = async (food) => {
    try {
      const { data: updatedFood } = await api.put(`/foods/${food._id}`, {
        available: !food.available,
      });
      setFoods((prev) => prev.map((item) => (item._id === food._id ? updatedFood : item)));
    } catch (error) {
      console.error('Failed to update availability', error);
      alert('Could not update availability.');
    }
  };

  if (userInfo?.role !== 'admin') {
    return (
      <View style={styles.center}>
        <Ionicons name="lock-closed-outline" size={72} color="#94a3b8" />
        <Text style={styles.lockTitle}>Admin only</Text>
        <Text style={styles.lockCopy}>You must be an admin to view this dashboard.</Text>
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

  const renderResourceCard = ({ item }) => {
    if (activeTab === 'menu') {
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="restaurant-outline" size={20} color={accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardMeta}>{item.category} | {formatLKR(item.price)}</Text>
            </View>
          </View>
          <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text>
          <View style={styles.rowActions}>
            <TouchableOpacity style={styles.actionLight} onPress={() => router.push(`/adminEditFood?id=${item._id}`)}>
              <Ionicons name="create-outline" size={16} color={accent} />
              <Text style={styles.actionLightText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionLight} onPress={() => handleToggleAvailability(item)}>
              <Ionicons name={item.available ? 'eye-off-outline' : 'eye-outline'} size={16} color={accent} />
              <Text style={styles.actionLightText}>{item.available ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionDanger} onPress={() => handleDelete('/foods', setFoods, item._id, 'Unable to delete this menu item.')}>
              <Ionicons name="trash-outline" size={16} color="#b91c1c" />
              <Text style={styles.actionDangerText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (activeTab === 'orders') {
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="receipt-outline" size={20} color={accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.cardTitle}>#{item._id.slice(-8).toUpperCase()}</Text>
              <Text style={styles.cardMeta}>{item.userId?.name || 'User'} | {formatLKR(item.totalAmount)}</Text>
            </View>
          </View>
          <Text style={styles.cardDescription} numberOfLines={2}>{item.deliveryAddress || 'No address'}</Text>
          <View style={styles.rowActions}>
            {['Pending', 'Preparing', 'Delivered', 'Cancelled'].map((status) => {
              const isActive = (item.orderStatus || 'Pending') === status;
              return (
                <TouchableOpacity
                  key={status}
                  style={[styles.statusButton, isActive && styles.statusButtonActive]}
                  onPress={() => handleUpdateOrderStatus(item._id, status)}>
                  <Text style={[styles.statusText, isActive && styles.statusTextActive]}>{status}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity style={styles.actionDanger} onPress={() => handleDelete('/orders', setOrders, item._id, 'Unable to delete this order.')}>
              <Ionicons name="trash-outline" size={16} color="#b91c1c" />
              <Text style={styles.actionDangerText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (activeTab === 'users') {
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="person-outline" size={20} color={accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.cardTitle}>{item.name || 'Unnamed user'}</Text>
              <Text style={styles.cardMeta}>{item.email || 'No email'} | {item.role || 'user'}</Text>
            </View>
          </View>
          <View style={styles.rowActions}>
            <TouchableOpacity style={styles.actionDanger} onPress={() => handleDelete('/users', setUsers, item._id, 'Unable to delete this user.')}>
              <Ionicons name="trash-outline" size={16} color={FOODNEST.danger} />
              <Text style={styles.actionDangerText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (activeTab === 'categories') {
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="grid-outline" size={20} color={accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardMeta}>{item.isActive ? 'Active' : 'Inactive'}</Text>
            </View>
          </View>
          <Text style={styles.cardDescription} numberOfLines={2}>{item.description || 'No description'}</Text>
          <View style={styles.rowActions}>
            <TouchableOpacity style={styles.actionLight} onPress={() => router.push(`/adminEntityForm?entity=category&id=${item._id}`)}>
              <Ionicons name="create-outline" size={16} color={accent} />
              <Text style={styles.actionLightText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionDanger} onPress={() => handleDelete('/categories', setCategories, item._id, 'Unable to delete this category.')}>
              <Ionicons name="trash-outline" size={16} color="#b91c1c" />
              <Text style={styles.actionDangerText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (activeTab === 'restaurants' || activeTab === 'branches') {
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="storefront-outline" size={20} color={accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardMeta}>
                {Array.isArray(item.type) ? item.type.join(', ') : (item.type || 'Food')} | {item.cuisine} | {item.isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>
          <Text style={styles.cardDescription} numberOfLines={2}>
            {item.description || item.address || 'No branch description'}
          </Text>
          <View style={styles.rowActions}>
            <TouchableOpacity style={styles.actionLight} onPress={() => router.push(`/adminEntityForm?entity=branch&id=${item._id}`)}>
              <Ionicons name="create-outline" size={16} color={accent} />
              <Text style={styles.actionLightText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionDanger} onPress={() => handleDelete('/branches', setRestaurants, item._id, 'Unable to delete this branch.')}>
              <Ionicons name="trash-outline" size={16} color="#b91c1c" />
              <Text style={styles.actionDangerText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (activeTab === 'coupons') {
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="pricetags-outline" size={20} color={accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.cardTitle}>{item.code}</Text>
              <Text style={styles.cardMeta}>{item.discountType} | {item.discountValue}</Text>
            </View>
          </View>
          <Text style={styles.cardDescription} numberOfLines={2}>{item.description || 'No description'}</Text>
          <View style={styles.rowActions}>
            <TouchableOpacity style={styles.actionLight} onPress={() => router.push(`/adminEntityForm?entity=coupon&id=${item._id}`)}>
              <Ionicons name="create-outline" size={16} color={accent} />
              <Text style={styles.actionLightText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionDanger} onPress={() => handleDelete('/coupons', setCoupons, item._id, 'Unable to delete this coupon.')}>
              <Ionicons name="trash-outline" size={16} color="#b91c1c" />
              <Text style={styles.actionDangerText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (activeTab === 'settings') {
      return (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconWrap}>
              <Ionicons name="settings-outline" size={20} color={accent} />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.cardTitle}>Delivery Configuration</Text>
              <Text style={styles.cardMeta}>Live customer checkout values</Text>
            </View>
          </View>
          <Text style={styles.cardDescription}>
            Average delivery: {item.averageDeliveryTime} minutes · Fee: {formatLKR(item.deliveryFee)}
          </Text>
          <View style={styles.rowActions}>
            <TouchableOpacity style={styles.actionLight} onPress={() => router.push(`/adminEntityForm?entity=settings&id=${item._id}`)}>
              <Ionicons name="create-outline" size={16} color={accent} />
              <Text style={styles.actionLightText}>Edit</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return null;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        data={data}
        keyExtractor={(item) => item._id}
        refreshing={refreshing}
        onRefresh={() => loadDashboardData(false)}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.topRow}>
              <TouchableOpacity style={styles.backButton} onPress={() => safeGoBack('/(tabs)/profile')}>
                <Ionicons name="arrow-back" size={20} color="#0f172a" />
              </TouchableOpacity>
              {activeTabMeta.addRoute ? (
                <TouchableOpacity style={styles.addButton} onPress={() => router.push(activeTabMeta.addRoute)}>
                  <Ionicons name="add" size={18} color="#fff" />
                  <Text style={styles.addButtonText}>{activeTabMeta.addLabel}</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.addButtonSpacer} />
              )}
            </View>

            <Text style={styles.title}>Admin Dashboard</Text>
            <Text style={styles.subtitle}>Manage the complete Morning Mug operation from one control panel.</Text>

            {activeTab === 'settings' ? (
              <View style={styles.settingsStack}>
                <View style={styles.settingsHelperCard}>
                  <View style={styles.settingsHelperCopy}>
                    <Text style={styles.settingsHelperTitle}>Delivery settings</Text>
                    <Text style={styles.settingsHelperText}>
                      Current delivery fee is {settingsRecord ? formatLKR(settingsRecord.deliveryFee) : 'not configured'} and can be changed here.
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.settingsHelperButton}
                    onPress={() =>
                      router.push(
                        settingsRecord?._id
                          ? `/adminEntityForm?entity=settings&id=${settingsRecord._id}`
                          : '/adminEntityForm?entity=settings',
                      )
                    }>
                    <Ionicons name="settings-outline" size={16} color="#fff" />
                    <Text style={styles.settingsHelperButtonText}>Edit delivery</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.settingsHelperCard}>
                  <View style={styles.settingsHelperCopy}>
                    <Text style={styles.settingsHelperTitle}>Category management</Text>
                    <Text style={styles.settingsHelperText}>
                      Create categories here first, then assign foods from the food add/edit forms using the dropdown.
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.settingsHelperButton}
                    onPress={() => router.push('/adminEntityForm?entity=category')}>
                    <Ionicons name="add" size={16} color="#fff" />
                    <Text style={styles.settingsHelperButtonText}>Add category</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{dashboardStats.foods}</Text>
                <Text style={styles.statLabel}>Foods</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{dashboardStats.orders}</Text>
                <Text style={styles.statLabel}>Orders</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{dashboardStats.users}</Text>
                <Text style={styles.statLabel}>Users</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{dashboardStats.restaurants}</Text>
                <Text style={styles.statLabel}>Restaurants</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{dashboardStats.categories}</Text>
                <Text style={styles.statLabel}>Categories</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{dashboardStats.coupons}</Text>
                <Text style={styles.statLabel}>Coupons</Text>
              </View>
              <View style={[styles.statCard, { width: '100%' }]}>
                <Text style={styles.statValue}>{formatLKR(dashboardStats.revenue)}</Text>
                <Text style={styles.statLabel}>Revenue</Text>
              </View>
            </View>

            <FlatList
              horizontal
              data={tabs}
              keyExtractor={(item) => item.key}
              renderItem={({ item }) => {
                const isActive = item.key === activeTab;
                return (
                  <TouchableOpacity
                    style={[styles.tabButton, isActive && styles.tabButtonActive]}
                    onPress={() => setActiveTab(item.key)}>
                    <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{item.label}</Text>
                  </TouchableOpacity>
                );
              }}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabList}
            />
          </View>
        }
        renderItem={renderResourceCard}
        ListEmptyComponent={
          <View style={styles.card}>
            <Text style={styles.cardTitle}>No {activeTab} found</Text>
            <Text style={styles.cardDescription}>Create a new record to get started.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  listContent: { padding: 20, paddingBottom: 120 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  lockTitle: { fontSize: 24, fontFamily: APP_FONTS.black, color: '#0f172a', marginTop: 14 },
  lockCopy: { fontSize: 15, color: '#64748b', marginTop: 6, fontFamily: APP_FONTS.medium },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, alignItems: 'center' },
  backButton: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center', shadowColor: '#94a3b8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 2 },
  addButton: { borderRadius: 50, backgroundColor: accent, paddingHorizontal: 20, height: 46, flexDirection: 'row', alignItems: 'center', gap: 6, shadowColor: accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  addButtonText: { color: '#fff', fontFamily: APP_FONTS.bold, fontSize: 15 },
  addButtonSpacer: { width: 46, height: 46 },
  title: { fontSize: 32, fontFamily: APP_FONTS.black, color: '#0f172a', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: '#64748b', marginTop: 6, marginBottom: 24, fontFamily: APP_FONTS.medium, lineHeight: 22 },
  settingsStack: { gap: 16, marginBottom: 24 },
  settingsHelperCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 20, borderWidth: 0, shadowColor: '#94a3b8', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 2, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 },
  settingsHelperCopy: { flex: 1 },
  settingsHelperTitle: { color: '#0f172a', fontSize: 17, fontFamily: APP_FONTS.xbold, marginBottom: 4 },
  settingsHelperText: { color: '#64748b', fontSize: 13, lineHeight: 20, fontFamily: APP_FONTS.medium },
  settingsHelperButton: { height: 42, borderRadius: 50, backgroundColor: FOODNEST.ink, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6 },
  settingsHelperButtonText: { color: '#ffffff', fontSize: 13, fontFamily: APP_FONTS.bold },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  statCard: { width: '48%', backgroundColor: accent, borderRadius: 24, padding: 18, shadowColor: accent, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 6, position: 'relative', overflow: 'hidden' },
  statValue: { color: '#ffffff', fontSize: 28, fontFamily: APP_FONTS.black, zIndex: 2 },
  statLabel: { color: '#ffdac7', fontSize: 13, marginTop: 4, fontFamily: APP_FONTS.bold, zIndex: 2 },
  tabList: { paddingBottom: 16, paddingRight: 8 },
  tabButton: { height: 42, borderRadius: 50, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18, backgroundColor: '#ffffff', marginRight: 10, shadowColor: '#94a3b8', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  tabButtonActive: { backgroundColor: FOODNEST.ink, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 },
  tabText: { fontSize: 15, color: '#64748b', fontFamily: APP_FONTS.bold },
  tabTextActive: { color: '#ffffff' },
  card: { backgroundColor: '#ffffff', borderRadius: 24, padding: 20, marginBottom: 16, borderWidth: 0, shadowColor: '#94a3b8', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  flexOne: { flex: 1 },
  iconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#edf5f0', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardTitle: { color: '#0f172a', fontSize: 17, fontFamily: APP_FONTS.xbold },
  cardMeta: { color: '#64748b', fontSize: 13, marginTop: 3, fontFamily: APP_FONTS.medium },
  cardDescription: { color: '#475569', fontSize: 14, fontFamily: APP_FONTS.regular, marginBottom: 16, lineHeight: 20 },
  rowActions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  actionLight: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#ffcfbd', backgroundColor: '#f4f9f6', borderRadius: 50, paddingHorizontal: 14, height: 38 },
  actionLightText: { color: accent, fontFamily: APP_FONTS.bold, fontSize: 13 },
  actionDanger: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fff1f2', borderRadius: 50, paddingHorizontal: 14, height: 38 },
  actionDangerText: { color: '#b91c1c', fontFamily: APP_FONTS.bold, fontSize: 13 },
  statusButton: { borderRadius: 50, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 14, height: 36, justifyContent: 'center', backgroundColor: '#ffffff' },
  statusButtonActive: { backgroundColor: FOODNEST.ink, borderColor: FOODNEST.ink },
  statusText: { fontSize: 13, color: '#64748b', fontFamily: APP_FONTS.bold },
  statusTextActive: { color: '#ffffff' },
});
