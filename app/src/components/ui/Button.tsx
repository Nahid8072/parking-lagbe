import type { Href } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { useReducedMotion } from '@/components/browser/useReducedMotion';
import { pressMotion } from '@/lib/web';
import { colors, radius, space } from '@/theme';

import { Spinner } from './Spinner';
import { Tap } from './Tap';
import { Txt } from './Txt';

type Variant = 'primary' | 'secondary' | 'danger' | 'plain';

const looks = {
  primary: { fill: 'primary', pressed: 'deepPurple', border: 'primary', text: 'white' },
  secondary: { fill: 'white', pressed: 'lightLavender', border: 'primary', text: 'primary' },
  danger: { fill: 'dangerText', pressed: 'danger', border: 'dangerText', text: 'white' },
  plain: { fill: 'white', pressed: 'neutralFill', border: 'white', text: 'primary' },
} as const satisfies Record<Variant, Record<string, keyof typeof colors>>;

type Props = {
  label: string;
  /** While a returned promise runs, the button shows progress and ignores more taps. */
  onPress?: () => unknown;
  /** Makes it a link to another page. */
  href?: Href;
  /** Read aloud instead of the label, when several buttons on a page say the same. It must contain the label. */
  aria?: string;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Full width on phones, the normal choice there. It stops growing at 480 px. */
  full?: boolean;
};

export function Button({ label, onPress, href, aria, variant = 'primary', icon, loading = false, disabled = false, full = false }: Props) {
  const reduced = useReducedMotion();
  const [working, setWorking] = useState(false);
  const running = useRef(false);
  const busy = loading || working;
  const look = looks[variant];
  const text = disabled ? 'neutralText' : look.text;

  async function press() {
    if (busy || running.current) return;
    running.current = true;
    try {
      const result = onPress?.();
      if (result instanceof Promise) {
        setWorking(true);
        await result;
      }
    } finally {
      running.current = false;
      setWorking(false);
    }
  }

  return (
    <Tap
      href={disabled ? undefined : href}
      aria-label={busy ? `${aria ?? label}, please wait` : aria}
      aria-disabled={busy || disabled}
      disabled={disabled}
      onPress={href ? undefined : press}
      style={({ pressed }) => [
        styles.button,
        full && styles.full,
        { backgroundColor: colors[look.fill], borderColor: colors[look.border] },
        pressed && !busy && { backgroundColor: colors[look.pressed] },
        pressed && !busy && !reduced && styles.pressed,
        disabled && styles.disabled,
        pressMotion,
      ]}
    >
      {/* The label keeps its place, so the width does not change. */}
      <View style={[styles.content, busy && styles.hidden]}>
        {icon && <Icon name={icon} size={20} color={text} />}
        <Txt variant="button" color={text} align="center" style={styles.label}>
          {label}
        </Txt>
      </View>
      {busy && (
        <View style={styles.spinner}>
          <Spinner color={text} />
        </View>
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingVertical: 11,
    paddingHorizontal: space.lg,
    borderWidth: 1,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  full: { alignSelf: 'stretch', maxWidth: 480 },
  pressed: { transform: [{ scale: 0.97 }] },
  disabled: { backgroundColor: colors.border, borderColor: colors.border },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, maxWidth: '100%' },
  label: { flexShrink: 1 },
  hidden: { opacity: 0 },
  spinner: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
