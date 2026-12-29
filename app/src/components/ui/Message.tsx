import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { colors, radius, space } from '@/theme';

import { Button } from './Button';
import { Txt } from './Txt';

type EmptyProps = { icon?: IconName; title: string; text?: string; action?: { label: string; href?: Href; onPress?: () => unknown } };

/** Says what is missing and offers one thing to do. */
export function EmptyState({ icon = 'inbox', title, text, action }: EmptyProps) {
  return (
    <View style={styles.box}>
      <View style={styles.circle}>
        <Icon name={icon} size={28} color="deepPurple" />
      </View>
      <Txt variant="cardTitle" align="center" headingLevel={2}>
        {title}
      </Txt>
      {text && (
        <Txt color="neutralText" align="center" style={styles.text}>
          {text}
        </Txt>
      )}
      {action && (
        <View style={styles.action}>
          <Button {...action} />
        </View>
      )}
    </View>
  );
}

/** Says what happened. `onRetry` runs again when the person asks for it. */
export function ErrorState({ title = 'Something went wrong', text = 'Please try again.', onRetry }: { title?: string; text?: string; onRetry?: () => unknown }) {
  return (
    <View role="alert" style={styles.box}>
      <View style={[styles.circle, styles.errorCircle]}>
        <Icon name="triangle-alert" size={28} color="dangerText" />
      </View>
      <Txt variant="cardTitle" align="center" headingLevel={2}>
        {title}
      </Txt>
      <Txt color="neutralText" align="center" style={styles.text}>
        {text}
      </Txt>
      {onRetry && (
        <View style={styles.action}>
          <Button label="Try again" variant="secondary" icon="refresh-cw" onPress={onRetry} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.lg },
  circle: { width: 56, height: 56, borderRadius: radius.full, backgroundColor: colors.lightLavender, alignItems: 'center', justifyContent: 'center' },
  errorCircle: { backgroundColor: colors.dangerFill },
  text: { maxWidth: 360 },
  action: { paddingTop: space.sm, maxWidth: '100%' },
});
