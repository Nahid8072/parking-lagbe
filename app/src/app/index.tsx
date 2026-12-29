import Head from 'expo-router/head';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme';

export default function StartScreen() {
  return (
    <View style={styles.page}>
      <Head>
        <title>Parking Lagbe</title>
      </Head>
      <Text role="heading" aria-level={1} style={styles.title}>
        Parking Lagbe
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: colors.background,
  },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center', color: colors.primary },
});
