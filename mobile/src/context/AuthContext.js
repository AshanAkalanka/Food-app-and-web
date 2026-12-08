import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

export const AuthContext = createContext();

const normalizeUser = (data) => {
  if (!data) return null;
  return {
    _id: data._id || data.user?.id?.toString() || data.id?.toString() || '',
    name: data.name || data.user?.name || '',
    email: data.email || data.user?.email || '',
    role: (data.role || data.user?.role || 'customer').toLowerCase(),
    phone: data.phone || data.user?.phone || '',
    profileImage: data.profileImage || data.profileImageUrl || data.user?.profileImageUrl || '',
    address: data.address || data.user?.address || '',
    preferredPaymentMethod: data.preferredPaymentMethod || data.user?.preferredPaymentMethod || 'Cash on Delivery',
  };
};

export const AuthProvider = ({ children }) => {
  const [userToken, setUserToken] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load token on startup
  useEffect(() => {
    const checkLoggedUser = async () => {
      try {
        const [token, rawUser] = await Promise.all([
          AsyncStorage.getItem('userToken'),
          AsyncStorage.getItem('savedUser'),
        ]);

        if (token) {
          setUserToken(token);
          if (rawUser) {
            try {
              setUserInfo(JSON.parse(rawUser));
            } catch (_) {}
          }

          try {
            const { data } = await api.get('/auth/profile');
            const freshUser = normalizeUser(data);
            setUserInfo(freshUser);
            await AsyncStorage.setItem('savedUser', JSON.stringify(freshUser));
          } catch (profileErr) {
            // Only invalidate token if server explicitly returned 401 Unauthorized
            if (profileErr.response?.status === 401) {
              console.warn('[Auth] Token expired or invalid (401). Clearing session.');
              await AsyncStorage.multiRemove(['userToken', 'savedUser']);
              setUserToken(null);
              setUserInfo(null);
            } else {
              console.warn('[Auth] Network error while refreshing profile; retaining cached session.');
            }
          }
        }
      } catch (err) {
        console.error('Error loading token:', err);
      } finally {
        setIsLoading(false);
      }
    };
    checkLoggedUser();
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setUserToken(data.token);
      const nextUser = normalizeUser(data);
      setUserInfo(nextUser);
      await AsyncStorage.setItem('userToken', data.token);
      await AsyncStorage.setItem('savedUser', JSON.stringify(nextUser));
      return { success: true, user: nextUser };
    } catch (error) {
      console.error('Login error:', error.response?.data?.message || error.message);
      return { success: false, message: error.response?.data?.message || 'Login failed' };
    }
  };

  const register = async (name, email, password) => {
    try {
      const { data } = await api.post('/auth/register', { name, email, password });
      setUserToken(data.token);
      const nextUser = normalizeUser(data);
      setUserInfo(nextUser);
      await AsyncStorage.setItem('userToken', data.token);
      await AsyncStorage.setItem('savedUser', JSON.stringify(nextUser));
      return { success: true, user: nextUser };
    } catch (error) {
      console.error('Register error:', error.response?.data?.message || error.message);
      return { success: false, message: error.response?.data?.message || 'Register failed' };
    }
  };

  const logout = async () => {
    try {
      setUserToken(null);
      setUserInfo(null);
      await AsyncStorage.multiRemove(['userToken', 'savedUser']);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const updateUserInfo = async (nextInfo) => {
    const updated = normalizeUser(nextInfo);
    setUserInfo(updated);
    try {
      await AsyncStorage.setItem('savedUser', JSON.stringify(updated));
    } catch (_) {}
  };

  return (
    <AuthContext.Provider value={{
      userToken,
      userInfo,
      isLoading,
      login,
      register,
      logout,
      updateUserInfo
    }}>
      {children}
    </AuthContext.Provider>
  );
};
