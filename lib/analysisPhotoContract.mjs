// Shared prepared-photo limits and byte inspection for web and native.
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 1600 * 1024;
export const MAX_UPLOAD_BYTES = 3500 * 1024; // Includes multipart fields/boundaries.
export class UploadError extends Error {
  constructor(code, message) { super(message); this.name = 'UploadError'; this.code = code; }
}
export function imageKind(bytes) {
  const ascii = (a, b) => String.fromCharCode(...bytes.slice(a, b));
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpeg';
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (['GIF87a', 'GIF89a'].includes(ascii(0, 6))) return 'gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  if (ascii(4, 8) === 'ftyp') {
    const brands = [];
    for (let i = 8; i + 4 <= bytes.length; i += 4) brands.push(ascii(i, i + 4));
    if (brands.some(b => ['avif', 'avis'].includes(b))) return 'avif';
    if (brands.some(b => ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(b))) return 'heic';
  }
  return null;
}
export function imageDimensions(width, height, maxEdge = 2560) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width * height > 40000000) {
    throw new UploadError('image_dimensions', 'Photo dimensions are invalid or exceed 40 megapixels. Choose a smaller photo.');
  }
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
