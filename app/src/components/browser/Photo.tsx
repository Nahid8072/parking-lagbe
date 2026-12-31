import { colors, radius } from '@/theme';

type Props = {
  src?: string;
  alt: string;
  /** A square with this side, for lists. Otherwise it is as wide as its place, 16 to 9. */
  square?: number;
  /** For the main photo of a page, which is visible at once. */
  now?: boolean;
};

/** A photo in a fixed shape, so nothing moves when it arrives. It loads only when it is near the screen. */
export function Photo({ src, alt, square, now = false }: Props) {
  return (
    <div style={{ width: square ?? '100%', flexShrink: 0, aspectRatio: square ? '1' : '16 / 9', borderRadius: radius.md, overflow: 'hidden', background: colors.lightLavender }}>
      {src && <img src={src} alt={alt} loading={now ? 'eager' : 'lazy'} decoding="async" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />}
    </div>
  );
}
