import { useId, useState, type ComponentProps } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Icon, type IconName } from '@/components/browser/Icon';
import { Label } from '@/components/browser/Label';
import { changeMotion, webStyle } from '@/lib/web';
import { colors, fontFamily, space } from '@/theme';

import { FieldGroup, FieldNote, fieldStyles } from './Field';
import { IconButton } from './IconButton';
import { Txt } from './Txt';

const kinds = {
  text: {},
  search: { inputMode: 'search', enterKeyHint: 'search' },
  email: { inputMode: 'email', autoComplete: 'email', autoCapitalize: 'none', spellCheck: false },
  tel: { inputMode: 'tel', autoComplete: 'tel' },
  number: { inputMode: 'numeric' },
  amount: { inputMode: 'decimal' },
  'current-password': { autoComplete: 'current-password', autoCapitalize: 'none', spellCheck: false },
  'new-password': { autoComplete: 'new-password', autoCapitalize: 'none', spellCheck: false },
} as const satisfies Record<string, TextInputProps>;

type Props = Omit<ComponentProps<typeof TextInput>, 'style' | 'editable' | 'id'> & {
  label: string;
  /** Picks the keyboard and the autofill. */
  kind?: keyof typeof kinds;
  error?: string;
  hint?: string;
  icon?: IconName;
  /** Shown inside the field, before the text, such as ৳. */
  prefix?: string;
  disabled?: boolean;
};

export function Input({ label, kind = 'text', error, hint, icon, prefix, disabled = false, multiline, onFocus, onBlur, ...rest }: Props) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const secret = kind === 'current-password' || kind === 'new-password';
  const web = { 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-note` : undefined } as object;

  return (
    <FieldGroup>
      <Label htmlFor={id}>{label}</Label>
      <View style={[fieldStyles.box, focused && fieldStyles.focused, !!error && fieldStyles.error, disabled && fieldStyles.disabled, changeMotion]}>
        {icon && (
          <View style={styles.before}>
            <Icon name={icon} size={20} color="secondaryText" />
          </View>
        )}
        {prefix && (
          <Txt color="neutralText" style={styles.before}>
            {prefix}
          </Txt>
        )}
        <TextInput
          {...kinds[kind]}
          {...web}
          id={id}
          readOnly={disabled}
          aria-disabled={disabled}
          multiline={multiline}
          secureTextEntry={secret && !visible}
          placeholderTextColor={colors.secondaryText}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.multiline, webStyle({ outlineStyle: 'none' })]}
          {...rest}
        />
        {secret && <IconButton icon={visible ? 'eye-off' : 'eye'} label={visible ? 'Hide password' : 'Show password'} onPress={() => setVisible(!visible)} />}
      </View>
      <FieldNote id={`${id}-note`} error={error} hint={hint} />
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  before: { paddingLeft: space.md },
  input: { flex: 1, minWidth: 0, minHeight: 46, paddingHorizontal: space.md, fontFamily, fontSize: 16, color: colors.text },
  multiline: { minHeight: 96, paddingVertical: space.md, lineHeight: 24 },
});
