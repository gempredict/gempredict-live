import { measurePhotoBorders } from './photoCentering.mjs';

export function adjustCaptureBorders(frame, insets) {
  const [l, r, t, b] = insets;
  const dimensions = [frame.cardWidth, frame.cardHeight];
  const horizontal = measurePhotoBorders([0, l, 1 - r, 1].map(x => ({ x, y: .5 })), 'horizontal', ...dimensions);
  const vertical = measurePhotoBorders([0, t, 1 - b, 1].map(y => ({ x: .5, y })), 'vertical', ...dimensions);
  if (!horizontal || !vertical) return null;
  const [tl, tr, br, bl] = frame.corners;
  const mix = (a, b, f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  const at = (u, v) => mix(mix(tl, tr, u), mix(bl, br, u), v);
  return { horizontal, vertical, border:[at(l,t), at(1-r,t), at(1-r,1-b), at(l,1-b)] };
}

// Bind evidence to the exact prepared File by object identity. Replaced photos
// cannot inherit prior capture measurements and saved reports never serialize it.
const measurements = new WeakMap();
export function rememberCaptureCentering(photo, reading) {
  if (photo && reading) measurements.set(photo, reading);
}
export function captureCenteringFor(photo) {
  return photo && measurements.get(photo);
}
