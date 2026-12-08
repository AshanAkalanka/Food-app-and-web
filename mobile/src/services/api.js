import { create } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const ACTIVE_LAN_IP = '172.20.10.5';

const isStaleOrInvalidIp = (ip = '') => {
  return !ip || ip === 'localhost' || ip === '127.0.0.1' || ip.includes('10.240.185.1');
};

const getDefaultApiUrl = () => {
  // If an explicit remote HTTPS URL is set (e.g. production/staging API), use it
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
  if (configuredUrl && configuredUrl.startsWith('https://')) {
    return configuredUrl;
  }

  // In local development / Expo Go, dynamically detect host IP from Metro connection
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && !isStaleOrInvalidIp(host)) {
      return `http://${host}:5184/api`;
    }
  }

  const linkingUri = Constants.linkingUri;
  if (linkingUri) {
    const match = linkingUri.match(/:\/\/(.[^/:]+)/);
    if (match && match[1] && !isStaleOrInvalidIp(match[1])) {
      return `http://${match[1]}:5184/api`;
    }
  }

  // Fall back to configuredUrl (e.g. from .env) if not stale
  if (configuredUrl && !isStaleOrInvalidIp(configuredUrl)) {
    return configuredUrl;
  }

  if (Platform.OS === 'android') {
    return `http://${ACTIVE_LAN_IP}:5184/api`;
  }

  return `http://${ACTIVE_LAN_IP}:5184/api`;
};

export const API_URL = getDefaultApiUrl();
console.log('[API] Resolved Base URL:', API_URL);

const api = create({
  baseURL: API_URL,
  timeout: 8000,
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let hasRetriedWithFallback = false;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // Auto fallback on Android between LAN IP and 10.0.2.2 (Emulator alias)
    if (
      (error.code === 'ERR_NETWORK' || error.message === 'Network Error' || error.code === 'ECONNABORTED') &&
      originalRequest &&
      !originalRequest._retry &&
      Platform.OS === 'android' &&
      !hasRetriedWithFallback
    ) {
      originalRequest._retry = true;
      hasRetriedWithFallback = true;

      const currentBase = api.defaults.baseURL || '';
      const fallbackBase = currentBase.includes('10.0.2.2')
        ? `http://${ACTIVE_LAN_IP}:5184/api`
        : 'http://10.0.2.2:5184/api';

      console.warn(`[API Network Fallback] Retrying request with alternate host: ${fallbackBase}`);
      api.defaults.baseURL = fallbackBase;
      originalRequest.baseURL = fallbackBase;
      if (originalRequest.url && originalRequest.url.startsWith('http')) {
        originalRequest.url = originalRequest.url.replace(currentBase, fallbackBase);
      }
      return api(originalRequest);
    }

    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      console.warn(`[API Network Error] Could not connect to backend at ${api.defaults.baseURL}. Ensure backend is running on port 5184.`);
    }
    return Promise.reject(error);
  }
);

export default api;
