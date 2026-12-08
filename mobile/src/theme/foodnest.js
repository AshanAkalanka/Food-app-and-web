import { Platform } from 'react-native';

export const FOODNEST = {
  orange: '#176447',      // Primary Brand Green (#176447)
  orangeDark: '#0e3525',  // Dark Forest Green
  orangeSoft: '#edf5f0',  // Soft Pale Green
  orangePale: '#f4f9f6',  // Very Subtle Pale Green Tint
  green: '#176447',       // Primary Brand Green alias
  greenDark: '#0e3525',
  greenSoft: '#edf5f0',
  greenPale: '#f4f9f6',
  ink: '#171717',
  text: '#242424',
  muted: '#717171',
  faint: '#a3a3a3',
  line: '#ececec',
  surface: '#ffffff',
  background: '#fafafa',
  success: '#21a13a',
  warning: '#f59e0b',
  danger: '#e33b32',
};

export const CARD_SHADOW = {
  shadowColor: '#111111',
  shadowOffset: { width: 0, height: 7 },
  shadowOpacity: 0.08,
  shadowRadius: 16,
  elevation: 4,
};

export const resolveFoodImage = (api, imagePath) => {
  if (!imagePath || typeof imagePath !== 'string') return null;

  const apiBase = api?.defaults?.baseURL || '';
  let serverBase = apiBase.endsWith('/api') ? apiBase.slice(0, -4) : apiBase;

  // On Android emulator or devices, ensure localhost / 127.0.0.1 maps to host machine
  if (Platform.OS === 'android' && (!serverBase || serverBase.includes('localhost') || serverBase.includes('127.0.0.1'))) {
    serverBase = 'http://10.0.2.2:5184';
  }

  // Remap localhost:5184, 127.0.0.1:5184 or stale IP 10.240.185.1 in stored DB image URLs to actual serverBase
  if (imagePath.includes('localhost:5184') || imagePath.includes('127.0.0.1:5184') || imagePath.includes('10.240.185.1:5184')) {
    if (serverBase) {
      return imagePath.replace(/http:\/\/(localhost|127\.0\.0\.1|10\.240\.185\.1):5184/, serverBase);
    }
  }

  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) return imagePath;

  return imagePath.startsWith('/') ? `${serverBase}${imagePath}` : `${serverBase}/${imagePath}`;
};

