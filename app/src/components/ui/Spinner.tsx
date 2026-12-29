import { View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { data } from '@/lib/web';
import type { colors } from '@/theme';

export function Spinner({ size = 20, color = 'primary' }: { size?: number; color?: keyof typeof colors }) {
  return (
    <View {...data({ spin: '' })} style={{ width: size, height: size }}>
      <Icon name="loader-circle" size={size} color={color} />
    </View>
  );
}
