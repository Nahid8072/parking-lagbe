import { colors, fontFamily, textStyles } from '@/theme';

/** A real label, so tapping the words puts the cursor in the field. */
export function Label({ htmlFor, id, children }: { htmlFor: string; id?: string; children: string }) {
  return (
    <label id={id} htmlFor={htmlFor} style={{ ...textStyles.label, lineHeight: `${textStyles.label.lineHeight}px`, fontFamily, color: colors.text }}>
      {children}
    </label>
  );
}
