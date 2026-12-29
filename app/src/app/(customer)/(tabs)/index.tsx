import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Page } from '@/components/ui/Page';
import { Txt } from '@/components/ui/Txt';
import { webStyle } from '@/lib/web';
import { gradients, radius, space } from '@/theme';

export default function HomeScreen() {
  return (
    <Page
      title="Parking Lagbe"
      header={
        <View style={[styles.hero, webStyle({ backgroundImage: gradients.hero })]}>
          <Txt variant="title" headingLevel={1}>
            Find parking near you.
          </Txt>
          <Txt>Discover, reserve and park with confidence.</Txt>
          <Button label="Find parking" icon="search" href="/map" full />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.card, padding: space.lg, gap: space.md },
});
