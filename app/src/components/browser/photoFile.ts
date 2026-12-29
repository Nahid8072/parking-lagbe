// Taking, shrinking and sending a photo. The phone apps will need their own version.
import { colors } from '@/theme';

/** Opens the camera or the gallery. Null if the person changes their mind. Call it straight from a tap. */
export function choosePhoto(camera: boolean): Promise<File | null> {
  return new Promise((done) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (camera) input.capture = 'environment';
    input.hidden = true;
    const finish = () => {
      input.remove();
      done(input.files?.[0] ?? null);
    };
    input.addEventListener('change', finish);
    input.addEventListener('cancel', finish);
    document.body.append(input);
    input.click();
  });
}

async function open(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise((loaded, failed) => {
      image.onload = loaded;
      image.onerror = failed;
      image.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function draw(source: CanvasImageSource, width: number, height: number, limit: number) {
  const scale = Math.min(1, limit / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const pen = canvas.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.fillStyle = colors.white; // behind a transparent picture
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((done, failed) => canvas.toBlob((b) => (b ? done(b) : failed(new Error('The photo could not be made'))), type, quality));

/** Lowers the quality until it fits. Safari cannot write WebP and answers with PNG, so it gets JPEG. */
async function squeeze(canvas: HTMLCanvasElement, maxBytes: number): Promise<Blob> {
  let blob = await encode(canvas, 'image/webp', 0.8);
  const type = blob.type === 'image/webp' ? blob.type : 'image/jpeg';
  if (type !== blob.type) blob = await encode(canvas, type, 0.8);
  for (let quality = 0.65; blob.size > maxBytes && quality > 0.1; quality -= 0.15) blob = await encode(canvas, type, quality);
  return blob;
}

export type Sizes = { large: Blob; small: Blob; ending: 'webp' | 'jpg' };

/**
 * The two sizes of UI_GUIDE 1.8. Browsers turn the photo upright when they draw it. It is drawn
 * straight to the size we keep, because phones refuse a canvas as large as their own photos.
 */
export async function shrink(file: File): Promise<Sizes> {
  const image = await open(file);
  const large = draw(image, image.naturalWidth, image.naturalHeight, 1600);
  const small = draw(large, large.width, large.height, 480);
  const blobs = { large: await squeeze(large, 900_000), small: await squeeze(small, 60_000) };
  return { ...blobs, ending: blobs.large.type === 'image/webp' ? 'webp' : 'jpg' };
}

export const randomName = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Not through the Supabase library, because that cannot say how far the upload is. */
export function sendFile(url: string, body: Blob, headers: Record<string, string>, onProgress: (sent: number) => void): Promise<void> {
  return new Promise((done, failed) => {
    const request = new XMLHttpRequest();
    request.open('POST', url);
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.timeout = 120_000;
    request.upload.onprogress = (e) => onProgress(e.loaded);
    request.onload = () => {
      // An earlier try may have arrived although its answer was lost. The name is ours alone.
      if (request.status < 300 || request.responseText.includes('Duplicate')) done();
      else failed(new Error(`Upload refused: ${request.status}`));
    };
    request.onerror = request.ontimeout = () => failed(new Error('Upload failed'));
    request.send(body);
  });
}
