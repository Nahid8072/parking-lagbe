import { randomName, sendFile, shrink, type Sizes } from '@/components/browser/photoFile';
import { supabase } from '@/lib/supabase';

const storage = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object`;

const smallPath = (path: string) => path.replace(/\.(\w+)$/, '-small.$1');

/** Lists use the small one. The path in the database is that of the large one. */
export const photoUrl = (path: string, size: 'large' | 'small') => `${storage}/public/garage-images/${size === 'small' ? smallPath(path) : path}`;

export type Prepared = { path: string; sizes: Sizes };

export async function preparePhoto(file: File, userId: string): Promise<Prepared> {
  const sizes = await shrink(file);
  return { path: `${userId}/${randomName()}.${sizes.ending}`, sizes };
}

/** Puts both sizes in the owner's own folder. Safe to call again after it failed. */
export async function uploadPhoto({ path, sizes }: Prepared, onProgress: (part: number) => void) {
  const { data } = await supabase.auth.getSession();
  const total = sizes.small.size + sizes.large.size;
  const send = (to: string, body: Blob, before: number) =>
    sendFile(
      `${storage}/garage-images/${to}`,
      body,
      {
        Authorization: `Bearer ${data.session?.access_token}`,
        apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        'Content-Type': body.type,
        'Cache-Control': 'max-age=31536000', // a new photo gets a new name
      },
      (sent) => onProgress(Math.min(1, (before + sent) / total)),
    );
  await send(smallPath(path), sizes.small, 0);
  await send(path, sizes.large, sizes.small.size);
}
