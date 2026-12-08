import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { AuthContext } from './AuthContext';

export const FavoritesContext = createContext();

export const FavoritesProvider = ({ children }) => {
  const { userInfo } = useContext(AuthContext);
  const [favoriteItems, setFavoriteItems] = useState([]);
  const storageKey = useMemo(
    () => `favoriteItems:${userInfo?._id || 'guest'}`,
    [userInfo?._id],
  );

  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          setFavoriteItems(JSON.parse(raw));
          return;
        }
        setFavoriteItems([]);
      } catch (error) {
        console.error('Failed to load favorites', error);
      }
    };
    loadFavorites();
  }, [storageKey]);

  useEffect(() => {
    const saveFavorites = async () => {
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify(favoriteItems));
      } catch (error) {
        console.error('Failed to save favorites', error);
      }
    };
    saveFavorites();
  }, [favoriteItems, storageKey]);

  const favoriteIdSet = useMemo(
    () => new Set(favoriteItems.map((item) => String(item._id || item.id))),
    [favoriteItems]
  );

  const isFavorite = React.useCallback(
    (id) => favoriteIdSet.has(String(id)),
    [favoriteIdSet]
  );

  const toggleFavorite = React.useCallback((food) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    const targetId = String(food._id || food.id);
    setFavoriteItems((prev) => {
      if (prev.some((item) => String(item._id || item.id) === targetId)) {
        return prev.filter((item) => String(item._id || item.id) !== targetId);
      }
      return [...prev, food];
    });
  }, []);

  const value = useMemo(
    () => ({
      favoriteItems,
      isFavorite,
      toggleFavorite,
    }),
    [favoriteItems, isFavorite, toggleFavorite]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
};
