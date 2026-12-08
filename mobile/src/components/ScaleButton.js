import React, { useRef, useCallback, memo } from 'react';
import { Animated, Pressable, Platform } from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function ScaleButtonComponent({ 
  children, 
  onPress, 
  style, 
  activeScale = 0.95, 
  delayPressIn = 40,
  ...rest 
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scale, {
      toValue: activeScale,
      useNativeDriver: Platform.OS !== 'web',
      bounciness: 8,
      speed: 24,
    }).start();
  }, [activeScale, scale]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web',
      bounciness: 8,
      speed: 24,
    }).start();
  }, [scale]);

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      delayPressIn={delayPressIn}
      style={[style, { transform: [{ scale }] }]}
      {...rest}>
      {children}
    </AnimatedPressable>
  );
}

export default memo(ScaleButtonComponent);
