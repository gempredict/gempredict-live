// Conservative, center-framed detector. All coordinates refer to a disposable
// analysis raster. The submitted photograph is never drawn from this raster.
import { measurePhotoBorders } from './photoCentering.mjs';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function fitEdge(points) {
  if (points.length < 10) return null;
  const slopes = points.slice(6).map((point, i) => (point[1] - points[i][1]) / (point[0] - points[i][0]));
  const slope = median(slopes);
  const offset = median(points.map(([u, v]) => v - slope * u));
  if (Math.abs(slope) > .48 || points.filter(([u, v]) => Math.abs(v - slope * u - offset) <= 2).length < 10) return null;
  return { slope, offset };
}

function intersect(vertical, horizontal) {
  const x = (vertical.offset + vertical.slope * horizontal.offset) / (1 - vertical.slope * horizontal.slope);
  return { x, y: horizontal.offset + horizontal.slope * x };
}

export function inspectCardFrame({ data, width, height }, sourceWidth = width, sourceHeight = height, review = false, candidate = null, trace, refined = false) {
  const reject = reason => { if (trace) trace.geometry = reason; return {status:'unconfirmed'}; };
  if (!data || Math.min(width, height) < 80) return reject('raster_missing_or_small');
  const pixel = (x, y) => 4 * (Math.round(y) * width + Math.round(x));
  const contrast = (a, b) => Math.max(Math.abs(data[a] - data[b]), Math.abs(data[a + 1] - data[b + 1]), Math.abs(data[a + 2] - data[b + 2]));
  const scan = (vertical, reverse) => {
    const along = vertical ? width : height;
    const across = vertical ? height : width;
    const points = [];
    for (let i = 0; i < 13; i++) {
      const u = Math.round(across * (.32 + i * .03));
      const at = step => {
        const v = reverse ? along - 1 - step : step;
        return vertical ? pixel(v, u) : pixel(u, v);
      };
      for (let step = 5; step < along * .46; step++) {
        if (contrast(at(step - 2), at(step + 2)) < 27) continue;
        // Center the fit on the strongest transition. Check stability on
        // either side of that peak so resampled edges do not bias the test.
        let edge = step - 1;
        for (let j = step; j <= step + 3; j++) {
          if (contrast(at(j - 1), at(j)) > contrast(at(edge - 1), at(edge))) edge = j;
        }
        // An ambiguous first transition must not fall through to artwork.
        if (contrast(at(edge - 4), at(edge - 2)) > 22 ||
            contrast(at(edge + 1), at(edge + 3)) > 22) break;
        points.push([u, reverse ? along - edge - .5 : edge - .5]);
        break;
      }
    }
    return fitEdge(points);
  };
  let corners = candidate;
  if (!corners) {
    const left = scan(true, false), right = scan(true, true);
    const top = scan(false, false), bottom = scan(false, true);
    if (!left || !right || !top || !bottom) {
      if (trace) trace.missingEdges = Object.entries({left,right,top,bottom}).filter(([,edge])=>!edge).map(([name])=>name);
      return reject('fallback_edge_fit_failed');
    }
    corners = [intersect(left, top), intersect(right, top), intersect(right, bottom), intersect(left, bottom)];
  }
  const [tl, tr, br, bl] = corners;
  const span = [distance(tl, tr), distance(bl, br), distance(tl, bl), distance(tr, br)];
  const w = (span[0] + span[1]) / 2, h = (span[2] + span[3]) / 2;
  if (w / h < .53 || w / h > .90 || corners.some(({ x, y }) => x < 5 || y < 5 || x >= width - 5 || y >= height - 5)) {
    return reject(w / h < .53 || w / h > .90 ? 'aspect_ratio' : 'frame_margin');
  }
  const at = (u, v) => mix(mix(tl, tr, u), mix(bl, br, u), v);
  const sample = (u, v) => {
    const p = at(u, v);
    return pixel(p.x, p.y);
  };
  const profiles = [
    (t, d) => sample(d / w, t), (t, d) => sample(1 - d / w, t),
    (t, d) => sample(t, d / h), (t, d) => sample(t, 1 - d / h),
  ];
  const edgeConcentrations = [];
  for (const [side, profile] of profiles.entries()) {
    const supported=[];
    for (let i = 0; i < 17; i++) {
      const t = .045 + i * .91 / 16;
      const total = contrast(profile(t, -3), profile(t, 3));
      supported.push(total>=24);
      if (total < 24) { if (!refined) break; continue; }
      let peak = 0;
      for (let d = -2; d <= 3; d++) peak = Math.max(peak, contrast(profile(t, d - 1), profile(t, d)));
      edgeConcentrations.push(peak / total);
    }
    const count=supported.filter(Boolean).length;
    if (trace) (trace.perimeterSupport??=[]).push({side,count,total:17});
    const distributed=count>=14 && [0,6,12].every((start,index)=>supported.slice(start,start+(index===2?5:6)).filter(Boolean).length>=4) &&
      !supported.some((value,index)=>!value&&supported[index+1]===false&&supported[index+2]===false);
    if (refined ? !distributed : count!==17) return reject('perimeter_contrast_side_'+side);
  }
  const normalized = p => ({ x: (p.x + .5) / width, y: (p.y + .5) / height });
  const source = p => ({ x: p.x * sourceWidth / width, y: p.y * sourceHeight / height });
  const cardWidth = (distance(source(tl), source(tr)) + distance(source(bl), source(br))) / 2;
  const cardHeight = (distance(source(tl), source(bl)) + distance(source(tr), source(br))) / 2;
  const occupancy = Math.abs(corners.reduce((sum, a, i) => {
    const b = corners[(i + 1) % 4];
    return sum + a.x * b.y - a.y * b.x;
  }, 0)) / (2 * width * height);
  const taper = Math.max(Math.abs(span[0] - span[1]) / w, Math.abs(span[2] - span[3]) / h);
  const skew = Math.abs((tr.x - tl.x) * (bl.x - tl.x) + (tr.y - tl.y) * (bl.y - tl.y)) / (span[0] * span[2]);
  const tilted = taper > .07 || skew > .10 || Math.abs(w / h / (5 / 7) - 1) > .11;
  const nearEdge = corners.some(({ x, y }) => Math.min(x / width, y / height, 1 - x / width, 1 - y / height) < .035);
  const softEdges = median(edgeConcentrations) < .57;
  // A tight patch of near-white pixels inside a mostly darker area is an
  // exposure warning. Printed white and reflections are optically ambiguous.
  let brightPatch = false, darkSamples = 0;
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    let bright = 0, dark = 0;
    for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) {
      const index = sample(.14 + (col * 10 + i) * .024, .14 + (row * 10 + j) * .024);
      if (Math.max(data[index], data[index + 1], data[index + 2]) < 40) darkSamples++;
      if (Math.min(data[index], data[index + 1], data[index + 2]) >= 249) bright++;
      if (Math.max(data[index], data[index + 1], data[index + 2]) < 210) dark++;
    }
    brightPatch ||= bright >= 12 && dark >= 20;
  }
  const result = { status: 'detected', corners: corners.map(normalized), occupancy, tilted, nearEdge, softEdges, brightPatch, darkFrame:darkSamples > 700,
    cardWidth: Math.round(cardWidth), cardHeight: Math.round(cardHeight) };
  if (trace) trace.geometry = 'passed';
  if (!review || tilted || taper > .027 || skew > .045 || nearEdge || softEdges || brightPatch) {
    if (trace) trace.printedBorders = {status:!review?'review_not_requested':'quality_gate', tilted, taper, skew, nearEdge, softEdges, brightPatch};
    return result;
  }

  // Find a continuous, contrasting line after a locally uniform printed band.
  // Use evenly spaced probes on each side, then reject ambiguous thickness.
  const borders = profiles.map((profile, side) => {
    const axis = side < 2 ? w : h;
    const depths = [];
    for (let i = 0; i < 13; i++) {
      const t = .22 + i * .56 / 12;
      const base = profile(t, 2);
      for (let d = 4; d < axis * .18; d++) {
        if (contrast(base, profile(t, d)) < 27) continue;
        if (contrast(base, profile(t, d + 2)) >= 25 && contrast(base, profile(t, d + 4)) >= 25) depths.push(d - .5);
        break;
      }
    }
    if (trace) (trace.borderSides ??= [])[side] = {support:depths.length};
    if (depths.length < 12) { if (trace) trace.borderSides[side].reason='insufficient_support'; return null; }
    const depth = median(depths);
    const consistent = depths.every(value => Math.abs(value - depth) <= 1.5);
    if (trace) trace.borderSides[side].reason=consistent?'found':'inconsistent_depth';
    return consistent ? depth / axis : null;
  });
  if (borders.some(value => value === null)) { if (trace) trace.printedBorders={status:'border_unconfirmed'}; return result; }
  const [l, r, t, b] = borders;
  const dimensions = [cardWidth, cardHeight];
  const horizontal = measurePhotoBorders([0, l, 1 - r, 1].map(x => ({ x, y: .5 })), 'horizontal', ...dimensions);
  const vertical = measurePhotoBorders([0, t, 1 - b, 1].map(y => ({ x: .5, y })), 'vertical', ...dimensions);
  if (trace) trace.printedBorders={status:horizontal&&vertical?'measured':'ratio_unavailable'};
  if (horizontal && vertical) result.centering = {
    horizontal, vertical, insets:[l, r, t, b],
    border: [at(l, t), at(1 - r, t), at(1 - r, 1 - b), at(l, 1 - b)].map(normalized),
  };
  return result;
}
