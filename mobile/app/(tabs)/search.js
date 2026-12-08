import React, { useEffect, useMemo, useState, useCallback, memo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import api from '../../src/services/api';
import { APP_FONTS } from '../../src/theme/fonts';
import { FOODNEST, resolveFoodImage } from '../../src/theme/foodnest';
import { formatLKR } from '../../src/utils/currency';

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

const SearchResultItem = memo(function SearchResultItem({ item }) {
  const imageUri = resolveFoodImage(api, item.image);
  return (
    <TouchableOpacity style={styles.resultCard} activeOpacity={0.88} onPress={() => router.push(`/food/${item._id}`)}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={styles.resultImage}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={120}
        />
      ) : (
        <View style={styles.resultImageFallback}><Ionicons name="cafe-outline" size={24} color={FOODNEST.orange} /></View>
      )}
      <View style={styles.resultCopy}>
        <Text style={styles.resultName}>{item.name}</Text>
        <Text style={styles.resultMeta}>
          {item.branch || item.restaurant || item.category}
        </Text>
        <View style={styles.resultRating}>
          <Ionicons name="star" size={11} color="#f59e0b" />
          <Text style={styles.resultRatingText}>{Number(item.rating || 0).toFixed(1)}</Text>
        </View>
      </View>
      <Text style={styles.resultPrice}>{formatLKR(item.price)}</Text>
    </TouchableOpacity>
  );
});

const BranchResultItem = memo(function BranchResultItem({ restaurant }) {
  const restaurantImage = resolveFoodImage(api, restaurant.bannerImage || restaurant.image);
  return (
    <TouchableOpacity
      style={styles.resultCard}
      activeOpacity={0.88}
      onPress={() => router.push(`/branch/${restaurant._id}`)}>
      {restaurantImage ? (
        <Image
          source={{ uri: restaurantImage }}
          style={styles.resultImage}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={120}
        />
      ) : (
        <View style={styles.resultImageFallback}><Ionicons name="storefront-outline" size={24} color={FOODNEST.orange} /></View>
      )}
      <View style={styles.resultCopy}>
        <Text style={styles.resultName}>{restaurant.name}</Text>
        <Text style={styles.resultMeta}>{restaurant.cuisine || 'Café & Bakery'}</Text>
        <View style={styles.resultRating}>
          <Ionicons name="star" size={11} color="#f59e0b" />
          <Text style={styles.resultRatingText}>{Number(restaurant.rating || 0).toFixed(1)}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
    </TouchableOpacity>
  );
});

export default function SearchScreen() {
  const params = useLocalSearchParams();
  const [foods, setFoods] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(params.category || 'All');
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/foods'), api.get('/branches').catch(() => api.get('/restaurants')), api.get('/categories')])
      .then(([foodsResponse, restaurantsResponse, categoriesResponse]) => {
        const foodData = foodsResponse.data;
        const parsedFoods = Array.isArray(foodData) ? foodData : foodData.foods || [];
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
      })
      .catch((error) => console.error('Search load failed:', error))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (params.category) setCategory(String(params.category));
  }, [params.category]);

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return foods.filter((food) => {
      const matchesQuery = !normalized || `${food.name} ${food.description} ${food.category} ${food.branch || food.restaurant}`.toLowerCase().includes(normalized);
      const matchesCategory = category === 'All' || category === 'Offers' || food.category?.toLowerCase().includes(category.toLowerCase().replace(/s$/, ''));
      return matchesQuery && matchesCategory;
    });
  }, [category, foods, query]);

  const restaurantResults = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return restaurants.filter((restaurant) => (
      !normalized
      || `${restaurant.name} ${restaurant.cuisine} ${restaurant.description}`.toLowerCase().includes(normalized)
    ));
  }, [query, restaurants]);

  const submitSearch = () => {
    const value = query.trim();
    if (value && !recent.includes(value)) setRecent((items) => [value, ...items].slice(0, 5));
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <FlatList
        data={results}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>Search</Text>
              <TouchableOpacity style={styles.filterButton}><Ionicons name="options-outline" size={20} color={FOODNEST.orange} /></TouchableOpacity>
            </View>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={20} color="#64748b" />
              <TextInput
                autoFocus={!!params.category}
                style={styles.searchInput}
                placeholder="Search coffee, bites, branches..."
                placeholderTextColor="#94a3b8"
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={submitSearch}
                returnKeyType="search"
              />
              {query ? <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={19} color="#94a3b8" /></TouchableOpacity> : null}
            </View>

            {recent.length > 0 ? (
              <>
                <View style={styles.sectionRow}>
                  <Text style={styles.sectionTitle}>Recent Searches</Text>
                  <TouchableOpacity onPress={() => setRecent([])}><Text style={styles.clear}>Clear All</Text></TouchableOpacity>
                </View>
                <View style={styles.chips}>
                  {recent.map((item) => (
                    <TouchableOpacity key={item} style={styles.chip} onPress={() => setQuery(item)}>
                      <Text style={styles.chipText}>{item}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            ) : null}

            <Text style={[styles.sectionTitle, styles.cuisineTitle]}>Categories</Text>
            <FlatList
              horizontal
              data={[{ _id: 'all', name: 'All' }, ...categories]}
              keyExtractor={(item) => String(item._id || item.id || item.name)}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cuisines}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.cuisine} activeOpacity={0.7} onPress={() => setCategory(item.name)}>
                  <View style={[styles.cuisineIcon, category === item.name && styles.cuisineIconActive]}>
                    <MaterialCommunityIcons
                      name={item.name === 'All' ? 'view-grid-outline' : categoryIcon(item.name)}
                      size={24}
                      color={category === item.name ? '#fff' : '#1e293b'}
                    />
                  </View>
                  <Text style={[styles.cuisineLabel, category === item.name && styles.cuisineLabelActive]} numberOfLines={2}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>{query ? 'Matching Branches' : 'All Branches'}</Text>
              {category !== 'All' ? <TouchableOpacity onPress={() => setCategory('All')}><Text style={styles.clear}>Reset</Text></TouchableOpacity> : null}
            </View>
            {restaurantResults.map((restaurant) => (
              <BranchResultItem key={restaurant._id} restaurant={restaurant} />
            ))}
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>{query ? 'Matching Meals' : 'Popular Meals'}</Text>
            </View>
          </View>
        }
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        updateCellsBatchingPeriod={50}
        renderItem={({ item }) => <SearchResultItem item={item} />}
        ListEmptyComponent={loading ? <ActivityIndicator color={FOODNEST.orange} style={styles.loader} /> : <Text style={styles.noResults}>No matching meals found.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 18, paddingBottom: 115 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 16 },
  title: { fontFamily: APP_FONTS.black, fontSize: 26, color: '#0f172a' },
  filterButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#edf5f0', alignItems: 'center', justifyContent: 'center' },
  searchBar: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: { flex: 1, fontFamily: APP_FONTS.regular, fontSize: 14, color: '#0f172a' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 12 },
  sectionTitle: { fontFamily: APP_FONTS.xbold, fontSize: 16, color: '#0f172a' },
  clear: { color: FOODNEST.orange, fontFamily: APP_FONTS.bold, fontSize: 12.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  chip: { backgroundColor: '#f1f5f9', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  chipText: { color: '#334155', fontFamily: APP_FONTS.bold, fontSize: 12 },
  cuisineTitle: { marginTop: 22, marginBottom: 12 },
  cuisines: { paddingHorizontal: 2, gap: 14, paddingBottom: 6 },
  cuisine: { width: 68, alignItems: 'center' },
  cuisineIcon: {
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
  cuisineIconActive: {
    backgroundColor: FOODNEST.orange,
    borderColor: FOODNEST.orange,
    shadowColor: FOODNEST.orange,
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  cuisineLabel: {
    marginTop: 8,
    color: '#1e293b',
    fontFamily: APP_FONTS.medium,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 14,
  },
  cuisineLabelActive: {
    fontFamily: APP_FONTS.bold,
    color: FOODNEST.orange,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eef2f6',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  resultImage: { width: 60, height: 60, borderRadius: 12, backgroundColor: FOODNEST.orangePale },
  resultImageFallback: { width: 60, height: 60, borderRadius: 12, backgroundColor: '#f4f9f6', alignItems: 'center', justifyContent: 'center' },
  resultCopy: { flex: 1, marginLeft: 12 },
  resultName: { fontFamily: APP_FONTS.xbold, color: '#0f172a', fontSize: 14.5 },
  resultMeta: { fontFamily: APP_FONTS.medium, color: '#64748b', fontSize: 11.5, marginTop: 3 },
  resultRating: { flexDirection: 'row', gap: 4, alignItems: 'center', marginTop: 4 },
  resultRatingText: { fontFamily: APP_FONTS.bold, color: '#92400e', fontSize: 10.5 },
  resultPrice: { fontFamily: APP_FONTS.black, color: FOODNEST.orange, fontSize: 13.5 },
  loader: { paddingVertical: 48 },
  noResults: { textAlign: 'center', paddingVertical: 44, color: '#64748b', fontFamily: APP_FONTS.regular },
});
