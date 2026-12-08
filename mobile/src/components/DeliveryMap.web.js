import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { APP_FONTS } from '../theme/fonts';
import { FOODNEST } from '../theme/foodnest';

export default function DeliveryMap({ latitude, longitude, address }) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lng);

  if (!hasCoordinates) {
    return (
      <View style={styles.fallback}>
        <Ionicons name="map-outline" size={32} color={FOODNEST.orange} />
        <Text style={styles.title}>Map location unavailable</Text>
        <Text style={styles.address}>{address}</Text>
      </View>
    );
  }

  const delta = 0.025;
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lng}`;

  return (
    <View style={styles.container}>
      {React.createElement('iframe', {
        src: mapUrl,
        title: 'FoodNest delivery map',
        style: {
          width: '100%',
          height: '100%',
          border: 0,
        },
        loading: 'lazy',
      })}
      <View style={styles.label}>
        <Ionicons name="location" size={14} color={FOODNEST.orange} />
        <Text style={styles.labelText} numberOfLines={1}>{address}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f2f2' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: FOODNEST.orangePale, padding: 18 },
  title: { marginTop: 8, fontFamily: APP_FONTS.xbold, color: FOODNEST.ink, fontSize: 15 },
  address: { marginTop: 4, textAlign: 'center', fontFamily: APP_FONTS.regular, color: FOODNEST.muted, fontSize: 11 },
  label: { position: 'absolute', left: 12, right: 12, bottom: 10, minHeight: 36, borderRadius: 18, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#ffffffee' },
  labelText: { flex: 1, color: FOODNEST.ink, fontFamily: APP_FONTS.medium, fontSize: 11 },
});
