import React, { memo, useCallback, useContext } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import api from '../../src/services/api';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { CartContext } from '../../src/context/CartContext';
import { APP_FONTS } from '../../src/theme/fonts';
import { resolveFoodImage } from '../../src/theme/foodnest';
import { formatLKR } from '../../src/utils/currency';

const accent = '#176447';

const FavoriteCard = memo(function FavoriteCard({ item, onAddToCart, onToggleFav }) {
  const imageUri = resolveFoodImage(api, item.image);
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={() => router.push(`/food/${item._id}`)}>
      <View style={styles.iconWrap}>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.cardImage}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
        ) : (
          <Ionicons name="fast-food-outline" size={28} color={accent} />
        )}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.itemDesc} numberOfLines={2}>
          {item.description}
        </Text>
        <Text style={styles.price}>{formatLKR(item.price)}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={() => onAddToCart(item, 1)}>
          <Ionicons name="cart-outline" size={18} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconButton} onPress={() => onToggleFav(item)}>
          <Ionicons name="heart" size={18} color="#dc2626" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
});

export default function FavoritesScreen() {
  const { favoriteItems, toggleFavorite } = useContext(FavoritesContext);
  const { addToCart } = useContext(CartContext);

  const renderItem = useCallback(
    ({ item }) => (
      <FavoriteCard
        item={item}
        onAddToCart={addToCart}
        onToggleFav={toggleFavorite}
      />
    ),
    [addToCart, toggleFavorite]
  );

  if (!favoriteItems.length) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="heart-outline" size={56} color={accent} />
          </View>
          <Text style={styles.emptyTitle}>No favorites yet</Text>
          <Text style={styles.emptyCopy}>Tap the heart on a menu card and your picks will appear here.</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => router.push('/(tabs)')}>
            <Text style={styles.primaryButtonText}>Explore Menu</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <FlatList
        data={favoriteItems}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        updateCellsBatchingPeriod={50}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Favorites</Text>
            <Text style={styles.subtitle}>Your saved menu picks in one place.</Text>
          </View>
        }
        renderItem={renderItem}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  listContent: { padding: 20, paddingBottom: 130 },
  header: { marginBottom: 16 },
  title: { fontSize: 28, fontFamily: APP_FONTS.black, color: '#171717' },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 6, fontFamily: APP_FONTS.medium },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 14, marginBottom: 12, flexDirection: 'row', alignItems: 'center', shadowColor: '#0f172a', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.05, shadowRadius: 14, elevation: 3 },
  iconWrap: { width: 56, height: 56, borderRadius: 18, backgroundColor: '#edf5f0', justifyContent: 'center', alignItems: 'center', marginRight: 12, overflow: 'hidden' },
  cardImage: { width: '100%', height: '100%', borderRadius: 18 },
  cardBody: { flex: 1 },
  itemName: { fontSize: 16, fontFamily: APP_FONTS.xbold, color: '#171717' },
  itemDesc: { fontSize: 13, color: '#64748b', marginTop: 4, fontFamily: APP_FONTS.regular },
  price: { marginTop: 8, fontSize: 15, color: accent, fontFamily: APP_FONTS.bold },
  actions: { alignItems: 'center', gap: 8 },
  actionButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: accent, justifyContent: 'center', alignItems: 'center' },
  iconButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fee2e2', justifyContent: 'center', alignItems: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 },
  emptyIconWrap: { width: 120, height: 120, borderRadius: 36, backgroundColor: '#edf5f0', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  emptyTitle: { fontSize: 24, fontFamily: APP_FONTS.black, color: '#171717' },
  emptyCopy: { fontSize: 15, lineHeight: 23, color: '#64748b', textAlign: 'center', marginTop: 10, marginBottom: 24, maxWidth: 320, fontFamily: APP_FONTS.medium },
  primaryButton: { backgroundColor: accent, paddingHorizontal: 24, paddingVertical: 16, borderRadius: 50 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontFamily: APP_FONTS.xbold },
});
