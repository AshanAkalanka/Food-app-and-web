import { router } from 'expo-router';

export const safeGoBack = (fallback = '/(tabs)') => {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace(fallback);
};
