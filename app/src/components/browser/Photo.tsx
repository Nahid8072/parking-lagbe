import { colors, radius } from '@/theme';

/** A photo in a fixed shape, so nothing moves when it arrives. It loads only when it is near the screen. */
export function Photo({ src, alt }: { src?: string; alt: string }) {
  return (
    <div style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: radius.md, overflow: 'hidden', background: colors.lightLavender }}>
      {src && <img src={src} alt={alt} loading="lazy" decoding="async" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />}
    </div>
  );
}
