import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRef } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import api from '../../src/services/api';
import { CartContext } from '../../src/context/CartContext';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST, resolveFoodImage } from '../../src/theme/foodnest';
import { formatLKR } from '../../src/utils/currency';
import { safeGoBack } from '../../src/utils/navigation';
import AppLoading from '../../src/components/AppLoading';

export default function BranchScreen() {
  const { id } = useLocalSearchParams();
  const [branch, setBranch] = useState(null);
  const [foods, setFoods] = useState([]);
  const [category, setCategory] = useState('Recommended');
  const [loading, setLoading] = useState(true);
  const scrollY = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const { addToCart } = useContext(CartContext);
  const { isFavorite, toggleFavorite } = useContext(FavoritesContext);

  useEffect(() => {
    if (!id) return;
    const loadBranch = async () => {
      try {
        let branchData = null;
        try {
          const res = await api.get(`/branches/${id}`);
          branchData = res.data;
        } catch {
          const res = await api.get(`/restaurants/${id}`);
          branchData = res.data;
        }
        setBranch(branchData);
        const { data: menuData } = await api.get('/foods', {
          params: { branch: branchData.name, restaurant: branchData.name },
        });
        setFoods(Array.isArray(menuData) ? menuData : []);
      } catch (error) {
        console.error('Branch load failed:', error);
      } finally {
        setLoading(false);
      }
    };
    loadBranch();
  }, [id]);

  const categories = useMemo(
    () => ['Recommended', ...new Set(foods.map((food) => food.category).filter(Boolean))],
    [foods],
  );
  const visibleFoods = useMemo(
    () => category === 'Recommended' ? foods : foods.filter((food) => food.category === category),
    [category, foods],
  );

  if (loading) {
    return <AppLoading fullscreen message="Connecting to café branch..." />;
  }

  if (!branch) {
    return (
      <View style={styles.center}>
        <Text style={styles.missingTitle}>Branch not found</Text>
        <TouchableOpacity onPress={() => safeGoBack('/(tabs)')}><Text style={styles.link}>Go back</Text></TouchableOpacity>
      </View>
    );
  }

  const imageScale = scrollY.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: [1.5, 1, 1],
    extrapolate: 'clamp',
  });
  const imageTranslateY = scrollY.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: [-50, 0, 50],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.safeArea}>
      <Animated.FlatList
        data={visibleFoods}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 34 }]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        updateCellsBatchingPeriod={50}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        ListHeaderComponent={
          <View>
            <View style={styles.hero}>
              <Animated.Image 
                source={{ uri: resolveFoodImage(api, branch.bannerImage || branch.image) }} 
                style={[styles.heroImage, { transform: [{ translateY: imageTranslateY }, { scale: imageScale }] }]} 
              />
              <View style={styles.heroShade} />
              <View style={[styles.heroActions, { top: insets.top + 14 }]}>
                <TouchableOpacity style={styles.iconButton} onPress={() => safeGoBack('/(tabs)')}>
                  <Ionicons name="chevron-back" size={21} color={FOODNEST.ink} />
                </TouchableOpacity>
                <View style={styles.actionGroup}>
                  <TouchableOpacity style={styles.iconButton}><Ionicons name="heart-outline" size={20} color={FOODNEST.ink} /></TouchableOpacity>
                  <TouchableOpacity style={styles.iconButton}><Ionicons name="search-outline" size={20} color={FOODNEST.ink} /></TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.branchCard}>
              <Text style={styles.name}>{branch.name}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.metaText}>{branch.cuisine || branch.type}</Text>
              </View>
              <Text style={styles.description}>{branch.description || branch.address}</Text>
              <View style={styles.deliveryRow}>
                <Text style={styles.deliveryText}>Delivery fee & time calculated at checkout</Text>
                {branch.minimumOrder > 0 && (
                   <Text style={styles.deliveryText}>Min. {formatLKR(branch.minimumOrder)}</Text>
                )}
              </View>
            </View>

            <FlatList
              horizontal
              data={categories}
              keyExtractor={(item) => item}
              showsHorizontalScrollIndicator={false}
              initialNumToRender={4}
              maxToRenderPerBatch={4}
              windowSize={3}
              contentContainerStyle={styles.categories}
              renderItem={({ item }) => (
                <TouchableOpacity style={[styles.category, category === item && styles.categoryActive]} onPress={() => setCategory(item)}>
                  <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{item}</Text>
                </TouchableOpacity>
              )}
            />
            <Text style={styles.sectionTitle}>{category}</Text>
          </View>
        }
        renderItem={({ item }) => {
          const imageUri = resolveFoodImage(api, item.image);
          return (
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push(`/food/${item._id}`)}>
              {imageUri ? (
                <ExpoImage
                  source={{ uri: imageUri }}
                  style={styles.menuImage}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={120}
                />
              ) : (
                <View style={styles.menuFallback}><Ionicons name="cafe-outline" size={25} color={FOODNEST.orange} /></View>
              )}
              <View style={styles.menuCopy}>
                <Text style={styles.menuName}>{item.name}</Text>
                <Text style={styles.menuDescription} numberOfLines={2}>{item.description}</Text>
                <Text style={styles.menuPrice}>{formatLKR(item.price)}</Text>
              </View>
              <View style={styles.menuActions}>
                <TouchableOpacity onPress={() => toggleFavorite(item)}>
                  <Ionicons name={isFavorite(item._id) ? 'heart' : 'heart-outline'} size={18} color={isFavorite(item._id) ? FOODNEST.orange : FOODNEST.faint} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.addButton} onPress={() => { addToCart(item, 1); alert('Added to cart!'); }}>
                  <Text style={styles.addText}>ADD</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="storefront-outline" size={38} color={FOODNEST.orange} />
            <Text style={styles.emptyText}>No menu items in this section yet.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { paddingBottom: 34 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  hero: { height: 245, backgroundColor: '#21130d' },
  heroImage: { width: '100%', height: '100%' },
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.18)' },
  heroActions: { position: 'absolute', top: 14, left: 15, right: 15, flexDirection: 'row', justifyContent: 'space-between' },
  actionGroup: { flexDirection: 'row', gap: 9 },
  iconButton: { width: 39, height: 39, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  branchCard: { marginTop: -18, backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 15 },
  name: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 24 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  metaText: { fontFamily: APP_FONTS.bold, color: FOODNEST.muted, fontSize: 11 },
  dot: { color: FOODNEST.faint },
  description: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 12, lineHeight: 18, marginTop: 9 },
  deliveryRow: { flexDirection: 'row', gap: 13, marginTop: 10 },
  deliveryText: { fontFamily: APP_FONTS.bold, color: FOODNEST.ink, fontSize: 10 },
  categories: { paddingHorizontal: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: FOODNEST.line },
  category: { height: 48, justifyContent: 'center', marginRight: 23, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  categoryActive: { borderBottomColor: FOODNEST.orange },
  categoryText: { fontFamily: APP_FONTS.bold, color: FOODNEST.muted, fontSize: 12 },
  categoryTextActive: { color: FOODNEST.orange },
  sectionTitle: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 17, paddingHorizontal: 18, marginTop: 18, marginBottom: 8 },
  menuItem: { minHeight: 96, flexDirection: 'row', alignItems: 'center', marginHorizontal: 18, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: FOODNEST.line },
  menuImage: { width: 66, height: 66, borderRadius: 12, backgroundColor: FOODNEST.orangePale },
  menuFallback: { width: 66, height: 66, borderRadius: 12, backgroundColor: FOODNEST.orangePale, alignItems: 'center', justifyContent: 'center' },
  menuCopy: { flex: 1, paddingHorizontal: 11 },
  menuName: { fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 13 },
  menuDescription: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  menuPrice: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 12, marginTop: 5 },
  menuActions: { alignItems: 'flex-end', justifyContent: 'space-between', height: 62 },
  addButton: { borderWidth: 1, borderColor: FOODNEST.orange, borderRadius: 50, paddingHorizontal: 14, paddingVertical: 7 },
  addText: { color: FOODNEST.orange, fontFamily: APP_FONTS.black, fontSize: 9 },
  empty: { alignItems: 'center', paddingVertical: 38 },
  emptyText: { fontFamily: APP_FONTS.regular, color: FOODNEST.muted, marginTop: 8 },
  missingTitle: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 20 },
  link: { color: FOODNEST.orange, fontFamily: APP_FONTS.bold, marginTop: 12 },
});
