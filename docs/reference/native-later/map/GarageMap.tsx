// Android and iOS version, for later. See docs/NATIVE_APPS_LATER.md.
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { pinColor, pinLabel, type GarageMapProps } from './types';

export function GarageMap({ center, me, garages, selectedId, onSelect }: GarageMapProps) {
  return (
    <MapView
      provider={PROVIDER_GOOGLE}
      style={StyleSheet.absoluteFill}
      initialRegion={{ ...center, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      showsUserLocation={!!me}
    >
      {garages.map((g) => (
        <Marker
          key={g.id}
          coordinate={{ latitude: g.latitude, longitude: g.longitude }}
          accessibilityLabel={pinLabel(g)}
          onPress={() => onSelect(g.id)}
        >
          <View style={[styles.pin, { backgroundColor: pinColor(g, selectedId) }]}>
            <Text style={styles.p}>P</Text>
          </View>
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  pin: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  p: { color: '#FFFFFF', fontWeight: '700' },
});
