import { useId, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { scrollToMe } from '@/components/browser/scroll';
import { changeMotion } from '@/lib/web';
import { colors, radius, space } from '@/theme';

import { FieldGroup, FieldNote, fieldStyles } from './Field';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

export type Option<T extends string> = { value: T; label: string; note?: string; disabled?: boolean };

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value?: T;
  onChange: (value: T) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
};

/** Opens a sheet with large choices, which is easier with a thumb than a small list. */
export function Select<T extends string>({ label, options, value, onChange, placeholder = 'Choose', error, hint, disabled = false }: Props<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.value === value);
  const web = { 'aria-haspopup': 'dialog', 'aria-describedby': error || hint ? `${id}-note` : undefined } as object;

  return (
    <FieldGroup>
      <Txt variant="label">{label}</Txt>
      <Pressable
        {...web}
        role="button"
        aria-label={`${label}: ${chosen?.label ?? placeholder}`}
        aria-expanded={open}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[fieldStyles.box, styles.button, !!error && fieldStyles.error, disabled && fieldStyles.disabled, changeMotion]}
      >
        <Txt color={chosen ? 'text' : 'secondaryText'} numberOfLines={2} style={styles.value}>
          {chosen?.label ?? placeholder}
        </Txt>
        <Icon name="chevron-down" size={20} color="secondaryText" />
      </Pressable>
      <FieldNote id={`${id}-note`} error={error} hint={hint} />
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <View role="radiogroup" aria-label={label} style={styles.list}>
          {options.map((o) => {
            const on = o.value === value;
            return (
              <Pressable
                key={o.value}
                ref={on ? scrollToMe : undefined}
                role="radio"
                aria-checked={on}
                disabled={o.disabled}
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                style={({ pressed }) => [styles.option, (on || pressed) && styles.optionOn]}
              >
                <View style={styles.value}>
                  <Txt variant={on ? 'cardTitle' : 'body'} color={o.disabled ? 'secondaryText' : 'text'}>
                    {o.label}
                  </Txt>
                  {o.note && (
                    <Txt variant="small" color={on ? 'text' : 'secondaryText'}>
                      {o.note}
                    </Txt>
                  )}
                </View>
                {on && <Icon name="check" color="primary" />}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: space.md, paddingVertical: space.sm, gap: space.sm },
  value: { flex: 1 },
  list: { gap: space.sm },
  option: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  optionOn: { backgroundColor: colors.lightLavender },
});
