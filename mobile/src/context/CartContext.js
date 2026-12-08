import React, { createContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);

  // Load cart from storage on startup
  useEffect(() => {
    const loadCart = async () => {
      try {
        const locallyStoredCart = await AsyncStorage.getItem('cartItems');
        if (locallyStoredCart) {
          setCartItems(JSON.parse(locallyStoredCart));
        }
      } catch (error) {
        console.error('Failed to load cart from AsyncStorage', error);
      }
    };
    loadCart();
  }, []);

  // Save cart to storage whenever it changes
  useEffect(() => {
    const saveCart = async () => {
      try {
        await AsyncStorage.setItem('cartItems', JSON.stringify(cartItems));
      } catch (error) {
        console.error('Failed to save cart to AsyncStorage', error);
      }
    };
    saveCart();
  }, [cartItems]);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const getAvailableStock = (product) => {
    if (typeof product?.stock !== 'number') return null;
    return Math.max(0, product.stock);
  };

  const addToCart = (product, quantity = 1) => {
    triggerHaptic();
    let wasCapped = false;

    setCartItems(prev => {
      const requestedQuantity = Math.max(1, Number(quantity) || 1);
      const stockLimit = getAvailableStock(product);
      const existingProduct = prev.find(item => item._id === product._id);

      if (existingProduct) {
        return prev.map(item => {
          if (item._id !== product._id) return item;

          const nextQuantity =
            stockLimit === null
              ? item.quantity + requestedQuantity
              : Math.min(stockLimit, item.quantity + requestedQuantity);

          wasCapped = stockLimit !== null && nextQuantity < item.quantity + requestedQuantity;
          return { ...item, ...product, quantity: nextQuantity };
        });
      }

      const initialQuantity = stockLimit === null ? requestedQuantity : Math.min(stockLimit, requestedQuantity);
      wasCapped = stockLimit !== null && initialQuantity < requestedQuantity;

      return [...prev, { ...product, quantity: initialQuantity }];
    });

    return {
      success: true,
      capped: wasCapped,
    };
  };

  const removeFromCart = (id) => {
    triggerHaptic();
    setCartItems(prev => prev.filter(item => item._id !== id));
  };

  const updateQuantity = (id, quantity) => {
    triggerHaptic();
    if (quantity < 1) return;
    setCartItems(prev =>
      prev.map(item =>
        item._id === id
          ? {
              ...item,
              quantity:
                typeof item.stock === 'number'
                  ? Math.min(Math.max(1, item.stock), quantity)
                  : quantity,
            }
          : item
      )
    );
  };

  const clearCart = React.useCallback(() => {
    triggerHaptic();
    setCartItems([]);
  }, []);

  const getCartTotal = React.useCallback(() => {
    return cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  }, [cartItems]);

  const getItemQuantity = React.useCallback((id) => {
    return cartItems.find((item) => String(item._id || item.id) === String(id))?.quantity || 0;
  }, [cartItems]);

  const value = React.useMemo(
    () => ({
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getCartTotal,
      getItemQuantity,
    }),
    [cartItems, addToCart, removeFromCart, updateQuantity, clearCart, getCartTotal, getItemQuantity]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};
