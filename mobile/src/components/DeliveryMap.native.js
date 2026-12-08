import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export default function DeliveryMap({ latitude, longitude, address, restaurantName }) {
  const coordinate = {
    latitude: Number(latitude),
    longitude: Number(longitude),
  };

  if (!Number.isFinite(coordinate.latitude) || !Number.isFinite(coordinate.longitude)) {
    return <View style={styles.unavailable} />;
  }

  return (
    <MapView
      style={styles.map}
      initialRegion={{
        ...coordinate,
        latitudeDelta: 0.035,
        longitudeDelta: 0.035,
      }}
      showsCompass
      showsMyLocationButton={false}
      toolbarEnabled>
      <Marker
        coordinate={coordinate}
        title={restaurantName || 'FoodNest delivery area'}
        description={address || 'Delivery destination'}
        pinColor="#176447"
      />
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { width: '100%', height: '100%' },
  unavailable: { width: '100%', height: '100%', backgroundColor: '#f5f5f5' },
});
