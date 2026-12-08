import React, { useCallback, useContext, useEffect, useMemo, useRef, useState, memo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';

import api from '../../src/services/api';
import { AuthContext } from '../../src/context/AuthContext';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST, CARD_SHADOW, resolveFoodImage } from '../../src/theme/foodnest';
import { formatLKR } from '../../src/utils/currency';
import ScaleButton from '../../src/components/ScaleButton';
import Skeleton from '../../src/components/Skeleton';

const categoryIcon = (name = '') => {
  const value = name.toLowerCase();
  // Cold coffee / iced drinks
  if (value.includes('cold') || value.includes('iced') || value.includes('frappe') || value.includes('brew')) return 'cup-outline';
  // Hot coffee / espresso
  if (value.includes('hot') || value.includes('espresso') || value.includes('cappuccino') || value.includes('latte') || value.includes('coffee')) return 'coffee-outline';
  // Tea & refreshers
  if (value.includes('tea') || value.includes('refresher') || value.includes('matcha') || value.includes('chai')) return 'tea-outline';
  if (value.includes('drink') || value.includes('beverage') || value.includes('juice') || value.includes('smoothie')) return 'cup-water';
  // Bakery, bites & breakfast
  if (value.includes('croissant') || value.includes('breakfast')) return 'food-croissant';
  if (value.includes('bread') || value.includes('bakery') || value.includes('bites') || value.includes('pastry') || value.includes('bagel')) return 'food-croissant';
  if (value.includes('cookie')) return 'cookie-outline';
  if (value.includes('dessert') || value.includes('sweet') || value.includes('cake') || value.includes('cupcake')) return 'cake-variant-outline';
  if (value.includes('ice cream') || value.includes('gelato')) return 'ice-cream';
  if (value.includes('sandwich') || value.includes('toast') || value.includes('wrap')) return 'bread-slice-outline';
  if (value.includes('burger')) return 'hamburger';
  if (value.includes('pizza')) return 'pizza';
  if (value.includes('chicken') || value.includes('poultry')) return 'food-drumstick-outline';
  if (value.includes('meat') || value.includes('steak') || value.includes('beef')) return 'food-steak';
  if (value.includes('sea') || value.includes('fish')) return 'fish';
  if (value.includes('rice') || value.includes('noodle') || value.includes('pasta')) return 'noodles';
  if (value.includes('salad') || value.includes('veg') || value.includes('healthy')) return 'leaf';
  if (value.includes('appetizer') || value.includes('starter') || value.includes('snack')) return 'food-apple-outline';
  return 'silverware-fork-knife';
};

const getPromoTitle = (coupon) => {
  if (!coupon) return 'ORDER NOW';
  if (coupon.discountType === 'percent') return `${coupon.discountValue}% OFF`;
  if (coupon.discountType === 'flat') return `${formatLKR(coupon.discountValue)} OFF`;
  return 'FREE DELIVERY';
};

// Memoized Food Card for smooth 60fps scrolling
const FoodCard = memo(function FoodCard({ item, deliveryTime, isFav, onToggleFavorite, onPress }) {
  const imageUri = resolveFoodImage(api, item.image);
  return (
    <ScaleButton style={styles.foodCard} activeScale={0.96} onPress={onPress}>
      <View style={styles.foodImageWrap}>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.foodImage}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={120}
          />
        ) : (
          <View style={styles.foodFallback}><Ionicons name="cafe-outline" size={36} color={FOODNEST.orange} /></View>
        )}
        <ScaleButton style={styles.favoriteButton} onPress={onToggleFavorite}>
          <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={16} color={isFav ? '#e11d48' : '#1e293b'} />
        </ScaleButton>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.foodName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.foodMeta} numberOfLines={1}>
          {item.branch || item.restaurant || item.category}{deliveryTime ? ` · ${deliveryTime}–${deliveryTime + 10} min` : ''}
        </Text>
        <View style={styles.foodFooter}>
          <Text style={styles.foodPrice} adjustsFontSizeToFit numberOfLines={1}>{formatLKR(item.price)}</Text>
          <View style={styles.rating}><Ionicons name="star" size={11} color="#f59e0b" /><Text style={styles.ratingText}>{Number(item.rating || 0).toFixed(1)}</Text></View>
        </View>
      </View>
    </ScaleButton>
  );
});

// Memoized Branch Card
const BranchCard = memo(function BranchCard({ item, deliveryTime, onPress }) {
  const restaurantImage = resolveFoodImage(api, item.bannerImage || item.image);
  return (
    <ScaleButton
      style={styles.restaurantCard}
      activeScale={0.97}
      onPress={onPress}>
      {restaurantImage ? (
        <Image
          source={{ uri: restaurantImage }}
          style={styles.restaurantImage}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={120}
        />
      ) : (
        <View style={styles.restaurantFallback}>
          <Ionicons name="storefront-outline" size={32} color={FOODNEST.orange} />
        </View>
      )}
      <View style={styles.cardInfo}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.restaurantName} numberOfLines={1}>{item.name}</Text>
          <Ionicons name="heart-outline" size={20} color={FOODNEST.muted} />
        </View>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
          <MaterialCommunityIcons name="ticket-percent" size={14} color={FOODNEST.danger} />
          <Text style={styles.restaurantMeta} numberOfLines={1}>
            LKR 50.00 Delivery Fee • {deliveryTime} min
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 }}>
          <View style={styles.metaChip}><Text style={styles.metaChipText}>Open Now</Text></View>
          {item.cuisine ? <View style={styles.metaChip}><Text style={styles.metaChipText}>{item.cuisine}</Text></View> : null}
        </View>
      </View>
    </ScaleButton>
  );
});

// Memoized Category Pill
const CategoryPill = memo(function CategoryPill({ item, onPress }) {
  return (
    <TouchableOpacity style={styles.category} activeOpacity={0.7} onPress={onPress}>
      <View style={styles.categoryIcon}>
        <MaterialCommunityIcons name={categoryIcon(item.name)} size={26} color="#1e293b" />
      </View>
      <Text style={styles.categoryLabel} numberOfLines={2}>{item.name}</Text>
    </TouchableOpacity>
  );
});

// Memoized Horizontal Category Square Card
const CategoryFoodSquare = memo(function CategoryFoodSquare({ item, onPress }) {
  const imageUri = resolveFoodImage(api, item.image);
  return (
    <ScaleButton style={styles.foodSquareCard} activeScale={0.96} onPress={onPress}>
      <View style={styles.foodSquareImageWrap}>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.foodSquareImage}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={120}
          />
        ) : (
          <View style={styles.foodFallback}><Ionicons name="fast-food-outline" size={24} color={FOODNEST.orange} /></View>
        )}
      </View>
      <Text style={styles.foodSquarePrice} numberOfLines={1}>{formatLKR(item.price)}</Text>
      <Text style={styles.foodSquareName} numberOfLines={2}>{item.name}</Text>
    </ScaleButton>
  );
});

export default function HomeScreen() {
  const [foods, setFoods] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { userInfo } = useContext(AuthContext);
  const { isFavorite, toggleFavorite } = useContext(FavoritesContext);
  const lastFetchRef = useRef(0);
  const [profileImgError, setProfileImgError] = useState(false);

  useEffect(() => {
    setProfileImgError(false);
  }, [userInfo?.profileImage]);

  const userProfileUri = useMemo(() => {
    return resolveFoodImage(api, userInfo?.profileImage);
  }, [userInfo?.profileImage]);

  const fetchFoods = useCallback(async (force = false) => {
    const now = Date.now();
    // Cache for 45s on tab switch so switching tabs is instant with zero stutter
    if (!force && foods.length > 0 && now - lastFetchRef.current < 45000) {
      return;
    }
    lastFetchRef.current = now;

    try {
      const [foodsResponse, restaurantsResponse, categoriesResponse, couponsResponse, settingsResponse] = await Promise.all([
        api.get('/foods'),
        api.get('/branches').catch(() => api.get('/restaurants')),
        api.get('/categories'),
        api.get('/coupons'),
        api.get('/settings'),
      ]);
      const foodsData = foodsResponse.data;
      const parsedFoods = Array.isArray(foodsData) ? foodsData : foodsData.foods || [];
      setFoods(parsedFoods);
      setRestaurants(Array.isArray(restaurantsResponse.data) ? restaurantsResponse.data : []);
      
      const rawCategories = Array.isArray(categoriesResponse.data)
        ? categoriesResponse.data
        : Array.isArray(categoriesResponse.data?.categories)
          ? categoriesResponse.data.categories
          : Array.isArray(categoriesResponse.data?.value)
            ? categoriesResponse.data.value
            : [];
      
      const backendCategories = rawCategories.filter((item) => item.isActive !== false);
      const knownNames = new Set(backendCategories.map((c) => (c.name || '').toLowerCase()));
      const extraCategories = [];
      parsedFoods.forEach((food) => {
        const catName = food.category || '';
        if (catName && !knownNames.has(catName.toLowerCase())) {
          knownNames.add(catName.toLowerCase());
          extraCategories.push({
            _id: `cat-${catName}`,
            name: catName,
            slug: food.categorySlug || catName.toLowerCase().replace(/\s+/g, '-'),
            isActive: true,
          });
        }
      });
      setCategories([...backendCategories, ...extraCategories]);

      const coupons = Array.isArray(couponsResponse.data) ? couponsResponse.data : [];
      setActiveCoupons(coupons.filter((item) => item.isActive));
      setSettings(settingsResponse.data || null);
    } catch (error) {
      console.error('Error fetching foods:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [foods.length]);

  useEffect(() => { fetchFoods(true); }, []);
  useFocusEffect(useCallback(() => { fetchFoods(false); }, [fetchFoods]));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchFoods(true);
  }, [fetchFoods]);

  const windowWidth = Dimensions.get('window').width;
  const promoWidth = windowWidth - 36; // 18 padding on each side

  // O(1) map for restaurants delivery time lookup
  const restaurantsMap = useMemo(() => {
    const map = {};
    for (const r of restaurants) {
      if (r?.name) map[r.name.toLowerCase()] = r;
    }
    return map;
  }, [restaurants]);

  // Pre-filter category sections once in memo instead of during every scroll render
  const categorySections = useMemo(() => {
    return categories.map((cat) => {
      const cName = (cat.name || '').toLowerCase();
      const cSlug = (cat.slug || '').toLowerCase();
      const catFoods = foods.filter(f =>
        (f.category && f.category.toLowerCase() === cName) ||
        (f.categorySlug && cSlug && f.categorySlug.toLowerCase() === cSlug)
      );
      return { cat, foods: catFoods };
    }).filter(group => group.foods.length > 0);
  }, [categories, foods]);

  const openCategory = useCallback((category) => {
    router.push({ pathname: '/(tabs)/search', params: { category } });
  }, []);

  const navigateToSearch = useCallback(() => {
    router.push('/(tabs)/search');
  }, []);

  const navigateToFood = useCallback((id) => {
    router.push(`/food/${id}`);
  }, []);

  const navigateToBranch = useCallback((id) => {
    router.push(`/branch/${id}`);
  }, []);

  const renderFood = useCallback(({ item }) => {
    const branchKey = (item.branch || item.restaurant || '').toLowerCase();
    const restaurant = restaurantsMap[branchKey];
    const deliveryTime = Number(restaurant?.deliveryTime || settings?.averageDeliveryTime || 0);
    const isFav = isFavorite(item._id);

    return (
      <FoodCard
        item={item}
        deliveryTime={deliveryTime}
        isFav={isFav}
        onToggleFavorite={() => toggleFavorite(item)}
        onPress={() => navigateToFood(item._id)}
      />
    );
  }, [isFavorite, navigateToFood, restaurantsMap, settings?.averageDeliveryTime, toggleFavorite]);

  const handleOpenWebsite = useCallback(() => {
    Linking.openURL('https://www.morningmug.lk').catch(() => {});
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <FlatList
        data={foods}
        keyExtractor={(item) => String(item._id || item.id)}
        renderItem={renderFood}
        numColumns={2}
        columnWrapperStyle={styles.column}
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
            onRefresh={onRefresh}
            colors={[FOODNEST.green || '#176447', FOODNEST.orange || '#176447']}
            tintColor={FOODNEST.green || '#176447'}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.topBar}>
              <View>
                <Text style={styles.deliverLabel}>DELIVER TO</Text>
                <TouchableOpacity style={styles.locationRow}>
                  <Ionicons name="location" size={18} color={FOODNEST.orange} />
                  <Text style={styles.locationText}>{settings?.currentLocation || 'Choose location'}</Text>
                  <Ionicons name="chevron-down" size={15} color={FOODNEST.ink} />
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.headerButton}
                activeOpacity={0.85}
                onPress={() => userInfo?.role === 'admin' ? router.push('/adminDashboard') : router.push('/(tabs)/profile')}>
                {userProfileUri && !profileImgError ? (
                  <Image
                    source={{ uri: userProfileUri }}
                    style={styles.avatar}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    onError={() => setProfileImgError(true)}
                  />
                ) : userInfo ? (
                  <View style={styles.avatarFallbackHeader}>
                    {userInfo.name ? (
                      <Text style={styles.avatarInitial}>
                        {userInfo.name.trim().charAt(0).toUpperCase()}
                      </Text>
                    ) : (
                      <Ionicons
                        name={userInfo?.role === 'admin' ? 'shield-checkmark' : 'person'}
                        size={20}
                        color="#ffffff"
                      />
                    )}
                    {userInfo?.role === 'admin' && <View style={styles.adminDot} />}
                  </View>
                ) : (
                  <View style={styles.guestAvatarHeader}>
                    <Ionicons name="person-outline" size={20} color={FOODNEST.orange} />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.searchBar} activeOpacity={0.9} onPress={navigateToSearch}>
              <Ionicons name="search-outline" size={20} color="#64748b" />
              <Text style={styles.searchPlaceholder}>Search coffee, bites, branches...</Text>
              <View style={styles.filterIcon}><Ionicons name="options-outline" size={18} color={FOODNEST.orange} /></View>
            </TouchableOpacity>

            <FlatList
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              data={activeCoupons.length > 0 ? activeCoupons : [{ _id: 'default', code: 'WELCOME', description: settings?.appName || 'Morning Mug', discountType: 'flat', discountValue: 0 }]}
              keyExtractor={(item) => String(item._id || item.code)}
              snapToAlignment="center"
              decelerationRate="fast"
              snapToInterval={promoWidth + 10}
              style={{ marginBottom: 20 }}
              initialNumToRender={2}
              maxToRenderPerBatch={2}
              windowSize={3}
              renderItem={({ item }) => (
                <Animated.View entering={FadeInDown.delay(100)} style={[styles.promo, { width: promoWidth, marginRight: 10, marginBottom: 0, backgroundColor: ['#134e37', '#0e3525', '#164e63'][Math.min(item._id === 'default' ? 0 : 1, 2)] }]}>
                  <View style={styles.promoCircleBg} pointerEvents="none" />
                  <View style={styles.promoCircleBgSmall} pointerEvents="none" />
                  <View style={styles.promoCopy}>
                    <View style={styles.promoBadge}>
                      <Ionicons name="pricetag" size={10} color="#a7f3d0" />
                      <Text style={styles.promoBadgeText}>{item.code ? `CODE: ${item.code}` : 'SPECIAL OFFER'}</Text>
                    </View>
                    <Text style={styles.promoTitle} numberOfLines={1}>{getPromoTitle(item)}</Text>
                    <Text style={styles.promoSubtitle} numberOfLines={2}>
                      {item.description || 'Handcrafted coffee, artisan brews & fresh bites.'}
                    </Text>
                    <ScaleButton style={styles.orderNow} onPress={navigateToSearch} activeScale={0.95}>
                      <Text style={styles.orderNowText}>Order Now</Text>
                      <View style={styles.orderNowArrow}>
                        <Ionicons name="arrow-forward" size={11} color="#ffffff" />
                      </View>
                    </ScaleButton>
                  </View>
                  <View style={styles.promoImageContainer} pointerEvents="none">
                    <Image
                      source={require('../../assets/images/foodnest-hero.png')}
                      style={styles.promoImageHero}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                    />
                  </View>
                </Animated.View>
              )}
            />

            <FlatList
              horizontal
              data={categories}
              keyExtractor={(item) => String(item._id || item.id || item.name)}
              contentContainerStyle={styles.categories}
              showsHorizontalScrollIndicator={false}
              initialNumToRender={6}
              maxToRenderPerBatch={6}
              windowSize={3}
              renderItem={({ item }) => (
                <CategoryPill item={item} onPress={() => openCategory(item.name)} />
              )}
            />

            <View style={[styles.sectionHeader, { alignItems: 'center' }]}>
              <Text style={[styles.sectionTitle, { fontSize: 20, letterSpacing: -0.5, flex: 1 }]}>Our Branches</Text>
              <TouchableOpacity style={styles.arrowButton} onPress={navigateToSearch}>
                <Ionicons name="arrow-forward" size={18} color={FOODNEST.ink} />
              </TouchableOpacity>
            </View>

            <FlatList
              horizontal
              data={restaurants}
              keyExtractor={(item) => String(item._id || item.id)}
              contentContainerStyle={styles.restaurantList}
              showsHorizontalScrollIndicator={false}
              initialNumToRender={3}
              maxToRenderPerBatch={3}
              windowSize={3}
              renderItem={({ item }) => (
                <BranchCard
                  item={item}
                  deliveryTime={settings?.averageDeliveryTime || 30}
                  onPress={() => navigateToBranch(item._id || item.id)}
                />
              )}
            />

            {categorySections.map(({ cat, foods: catFoods }, idx) => (
              <Animated.View key={String(cat._id || cat.id || cat.name)} entering={FadeInDown.delay(200 + (idx * 60))}>
                <View style={[styles.sectionHeader, { alignItems: 'center' }]}>
                  <Text style={[styles.sectionTitle, { fontSize: 20, letterSpacing: -0.5, flex: 1 }]}>{cat.name}</Text>
                  <TouchableOpacity style={styles.arrowButton} onPress={() => openCategory(cat.name)}>
                    <Ionicons name="arrow-forward" size={18} color={FOODNEST.ink} />
                  </TouchableOpacity>
                </View>
                <FlatList
                  horizontal
                  data={catFoods}
                  keyExtractor={(item) => String(item._id || item.id)}
                  contentContainerStyle={styles.foodRowList}
                  showsHorizontalScrollIndicator={false}
                  initialNumToRender={4}
                  maxToRenderPerBatch={4}
                  windowSize={3}
                  renderItem={({ item }) => (
                    <CategoryFoodSquare
                      item={item}
                      onPress={() => navigateToFood(item._id)}
                    />
                  )}
                />
              </Animated.View>
            ))}

            <Animated.View entering={FadeInDown.delay(500)} style={[styles.promo, styles.promoBottom, { width: promoWidth }]}>
              <View style={styles.promoCircleBg} pointerEvents="none" />
              <View style={styles.promoCircleBgSmall} pointerEvents="none" />
              <View style={styles.promoCopy}>
                <View style={[styles.promoBadge, { backgroundColor: 'rgba(251, 191, 36, 0.2)' }]}>
                  <Ionicons name="sparkles" size={10} color="#fbbf24" />
                  <Text style={[styles.promoBadgeText, { color: '#fef08a' }]}>CHEF'S SPECIAL</Text>
                </View>
                <Text style={styles.promoTitle} numberOfLines={1}>Morning Mug Specials</Text>
                <Text style={styles.promoSubtitle} numberOfLines={2}>
                  Freshly brewed artisan coffee and oven-fresh café treats.
                </Text>
                <ScaleButton style={styles.orderNow} onPress={navigateToSearch} activeScale={0.95}>
                  <Text style={styles.orderNowText}>Order Now</Text>
                  <View style={styles.orderNowArrow}>
                    <Ionicons name="arrow-forward" size={11} color="#ffffff" />
                  </View>
                </ScaleButton>
              </View>
              <View style={styles.promoImageContainer} pointerEvents="none">
                <Image
                  source={require('../../assets/images/food.png')}
                  style={styles.promoImagePlate}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </View>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(600)} style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Recommended for You</Text>
                <Text style={styles.sectionSubtitle}>Fresh picks near your location</Text>
              </View>
              <TouchableOpacity onPress={navigateToSearch}><Text style={styles.seeAll}>See all</Text></TouchableOpacity>
            </Animated.View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 }}>
              {[1, 2, 3, 4].map(key => (
                <View key={key} style={{ width: '47%', marginBottom: 20 }}>
                  <Skeleton width="100%" height={140} borderRadius={18} style={{ marginBottom: 12 }} />
                  <Skeleton width="70%" height={16} borderRadius={4} style={{ marginBottom: 8 }} />
                  <Skeleton width="40%" height={14} borderRadius={4} />
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="cafe-outline" size={42} color={FOODNEST.orange} />
              <Text style={styles.emptyTitle}>The café is getting ready</Text>
              <Text style={styles.emptyCopy}>Menu items will appear here when the server is available.</Text>
            </View>
          )
        }
        ListFooterComponent={
          <Animated.View entering={FadeInDown.delay(700)} style={styles.webShowcaseCard}>
            <View style={styles.webBadgeRow}>
              <View style={styles.webBadge}>
                <Ionicons name="globe-outline" size={13} color={FOODNEST.orange} />
                <Text style={styles.webBadgeText}>ONLINE EXPERIENCE</Text>
              </View>
            </View>

            <Text style={styles.webTitle}>Visit Our Website</Text>
            <Text style={styles.webSubtitle}>
              Experience our full artisan menu, table reservations, catering packages, and coffee story on the web.
            </Text>

            {/* Search URL Pill Image */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleOpenWebsite}
              style={styles.webSearchImageWrap}
            >
              <Image
                source={require('../../assets/images/search.png')}
                style={styles.webSearchImage}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            </TouchableOpacity>

            {/* Laptop Mockup Image */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleOpenWebsite}
              style={styles.webLaptopImageWrap}
            >
              <Image
                source={require('../../assets/images/web.png')}
                style={styles.webLaptopImage}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            </TouchableOpacity>
          </Animated.View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 18, paddingBottom: 115 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 16 },
  deliverLabel: { fontFamily: APP_FONTS.bold, color: '#94a3b8', fontSize: 10, letterSpacing: 0.8, marginLeft: 22 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  locationText: { fontFamily: APP_FONTS.xbold, fontSize: 15, color: '#0f172a' },
  headerButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarFallbackHeader: { width: '100%', height: '100%', backgroundColor: FOODNEST.orange, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: APP_FONTS.black, fontSize: 18, color: '#ffffff' },
  adminDot: { position: 'absolute', top: 3, right: 3, width: 8, height: 8, borderRadius: 4, backgroundColor: '#fbbf24', borderWidth: 1.5, borderColor: '#ffffff' },
  guestAvatarHeader: { width: '100%', height: '100%', backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  searchBar: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 6,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  searchPlaceholder: { flex: 1, marginLeft: 10, color: '#94a3b8', fontFamily: APP_FONTS.medium, fontSize: 13.5 },
  filterIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  promo: {
    backgroundColor: '#134e37',
    borderRadius: 24,
    height: 188,
    flexDirection: 'row',
    overflow: 'hidden',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    ...CARD_SHADOW,
  },
  promoBottom: {
    backgroundColor: '#0e3525',
    marginBottom: 20,
  },
  promoCircleBg: {
    position: 'absolute',
    right: -25,
    top: -25,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  promoCircleBgSmall: {
    position: 'absolute',
    right: 35,
    bottom: -35,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  promoCopy: {
    width: '56%',
    justifyContent: 'center',
    zIndex: 2,
  },
  promoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 6,
    gap: 4,
  },
  promoBadgeText: {
    fontFamily: APP_FONTS.bold,
    fontSize: 9.5,
    color: '#a7f3d0',
    letterSpacing: 0.6,
  },
  promoTitle: {
    fontFamily: APP_FONTS.black,
    fontSize: 21,
    color: '#ffffff',
    letterSpacing: -0.6,
    lineHeight: 25,
  },
  promoSubtitle: {
    fontFamily: APP_FONTS.medium,
    fontSize: 12,
    color: '#d1fae5',
    marginTop: 5,
    lineHeight: 17,
    opacity: 0.92,
  },
  orderNow: {
    marginTop: 12,
    backgroundColor: '#ffffff',
    borderRadius: 22,
    alignSelf: 'flex-start',
    paddingLeft: 13,
    paddingRight: 8,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  orderNowText: {
    fontFamily: APP_FONTS.bold,
    fontSize: 11.5,
    color: '#0e3525',
  },
  orderNowArrow: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#176447',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoImageContainer: {
    position: 'absolute',
    right: -4,
    top: 0,
    bottom: 0,
    width: '46%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  promoImageHero: {
    width: '100%',
    height: 165,
  },
  promoImagePlate: {
    width: 164,
    height: 164,
  },
  categories: { paddingHorizontal: 4, gap: 14, paddingBottom: 22 },
  category: { width: 70, alignItems: 'center' },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  categoryLabel: {
    marginTop: 8,
    color: '#1e293b',
    fontFamily: APP_FONTS.medium,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 14,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { fontFamily: APP_FONTS.black, fontSize: 18, color: '#0f172a' },
  sectionSubtitle: { fontFamily: APP_FONTS.regular, fontSize: 12, color: '#64748b', marginTop: 3 },
  seeAll: { color: FOODNEST.orange, fontFamily: APP_FONTS.bold, fontSize: 12 },
  restaurantList: { gap: 14, paddingRight: 12, paddingBottom: 22 },
  cardInfo: { padding: 12 },
  restaurantCard: { width: 280, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: '#eef2f6', overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  restaurantImage: { width: '100%', height: 155, backgroundColor: FOODNEST.orangePale },
  restaurantFallback: { width: '100%', height: 155, backgroundColor: '#f4f9f6', alignItems: 'center', justifyContent: 'center' },
  restaurantName: { fontFamily: APP_FONTS.black, color: '#0f172a', fontSize: 16, flex: 1, paddingRight: 8 },
  restaurantMeta: { fontFamily: APP_FONTS.medium, color: '#64748b', fontSize: 12 },
  restaurantRating: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  arrowButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  metaChip: { backgroundColor: '#edf5f0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  metaChipText: { color: FOODNEST.orange, fontSize: 11, fontFamily: APP_FONTS.bold },
  foodRowList: { gap: 14, paddingRight: 12, paddingBottom: 22 },
  foodSquareCard: { width: 130, backgroundColor: 'transparent', marginRight: 14 },
  foodSquareImageWrap: { width: 130, height: 130, borderRadius: 18, overflow: 'hidden', backgroundColor: '#f1f5f9', marginBottom: 10, borderWidth: 1, borderColor: '#eef2f6' },
  foodSquareImage: { width: '100%', height: '100%' },
  foodSquarePrice: { fontFamily: APP_FONTS.black, fontSize: 14.5, color: FOODNEST.orange, marginBottom: 2 },
  foodSquareName: { fontFamily: APP_FONTS.medium, fontSize: 13, color: '#334155', lineHeight: 18 },
  column: { justifyContent: 'space-between' },
  foodCard: {
    width: '48.2%',
    backgroundColor: '#fff',
    borderRadius: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#eef2f6',
    shadowColor: '#0e3525',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    overflow: 'hidden',
  },
  foodImageWrap: { height: 122, backgroundColor: '#f8fafc', position: 'relative' },
  foodImage: { width: '100%', height: '100%' },
  foodFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f9f6' },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  foodName: { fontFamily: APP_FONTS.xbold, fontSize: 13.5, color: '#0f172a' },
  foodMeta: { fontFamily: APP_FONTS.medium, fontSize: 10.5, color: '#64748b', marginTop: 3 },
  foodFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, flexWrap: 'wrap', gap: 4 },
  foodPrice: { fontFamily: APP_FONTS.black, fontSize: 13.5, color: FOODNEST.orange, flexShrink: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#fef3c7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  ratingText: { fontFamily: APP_FONTS.bold, color: '#92400e', fontSize: 10 },
  loader: { paddingVertical: 50 },
  empty: { alignItems: 'center', paddingVertical: 42 },
  emptyTitle: { fontFamily: APP_FONTS.xbold, color: '#0f172a', fontSize: 17, marginTop: 12 },
  emptyCopy: { fontFamily: APP_FONTS.regular, color: '#64748b', textAlign: 'center', fontSize: 13, marginTop: 5 },
  webShowcaseCard: {
    backgroundColor: 'transparent',
    paddingVertical: 18,
    marginTop: 20,
    marginBottom: 10,
    alignItems: 'center',
    width: '100%',
  },
  webBadgeRow: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 4,
  },
  webBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#edf5f0',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  webBadgeText: {
    fontFamily: APP_FONTS.bold,
    fontSize: 10.5,
    color: FOODNEST.orange,
    letterSpacing: 0.8,
  },
  webTitle: {
    fontFamily: APP_FONTS.black,
    fontSize: 22,
    color: '#0e261a',
    letterSpacing: -0.5,
    marginTop: 10,
    textAlign: 'center',
  },
  webSubtitle: {
    fontFamily: APP_FONTS.regular,
    fontSize: 13,
    color: '#64748b',
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 18,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  webSearchImageWrap: {
    width: '100%',
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  webSearchImage: {
    width: '100%',
    height: '100%',
  },
  webLaptopImageWrap: {
    width: '100%',
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webLaptopImage: {
    width: '100%',
    height: '100%',
  },
});
