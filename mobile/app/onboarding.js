import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { APP_FONTS } from '../src/theme/fonts';
import { FOODNEST } from '../src/theme/foodnest';

export default function OnboardingScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <TouchableOpacity style={styles.skip} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        <View style={styles.copy}>
          <Text style={styles.title}>Delicious Food,{'\n'}Delivered To You</Text>
          <Text style={styles.subtitle}>Choose your favorite meal from top restaurants and get it delivered fresh and fast.</Text>
        </View>

        <View style={styles.artWrap}>
          <View style={styles.orangeGlow} />
          <Image source={require('../assets/images/foodnest-hero.png')} style={styles.heroImage} resizeMode="contain" />
        </View>

        <View style={styles.footer}>
          <View style={styles.dots}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
          <TouchableOpacity style={styles.nextButton} onPress={() => router.replace('/(tabs)')}>
            <Text style={styles.nextText}>Next</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 20 },
  skip: { alignSelf: 'flex-end', paddingVertical: 8, paddingLeft: 20 },
  skipText: { color: FOODNEST.muted, fontFamily: APP_FONTS.bold, fontSize: 14 },
  copy: { marginTop: 44, zIndex: 2 },
  title: { fontFamily: APP_FONTS.black, color: FOODNEST.ink, fontSize: 32, lineHeight: 38, letterSpacing: -0.8 },
  subtitle: { marginTop: 14, maxWidth: 285, fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 15, lineHeight: 23 },
  artWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  orangeGlow: { position: 'absolute', width: 310, height: 310, borderRadius: 155, backgroundColor: FOODNEST.orangeSoft },
  heroImage: { width: '118%', height: 370, marginLeft: -18 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#dedede' },
  dotActive: { width: 22, backgroundColor: FOODNEST.orange },
  nextButton: { height: 52, borderRadius: 50, backgroundColor: FOODNEST.orange, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 8 },
  nextText: { color: '#fff', fontFamily: APP_FONTS.xbold, fontSize: 15 },
});
