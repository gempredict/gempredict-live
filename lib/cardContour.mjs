// OpenCV runs on a disposable, downsampled frame. A contour is a candidate:
// the existing geometry checks still verify its physical edges and borders.
export function cardContour(cv, frame) {
  const source = cv.matFromImageData(frame);
  const gray = new cv.Mat(), edges = new cv.Mat(), hierarchy = new cv.Mat();
  const contours = new cv.MatVector(), polygon = new cv.Mat();
  const kernel = cv.Mat.ones(3, 3, cv.CV_8U);
  let candidate = null;
  let largest = .12 * frame.width * frame.height;
  try {
    cv.cvtColor(source, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);
    cv.Canny(gray, edges, 34, 90);
    cv.morphologyEx(edges, edges, cv.MORPH_CLOSE, kernel);
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    for (let i = 0; i < contours.size(); i++) {
      const contour = contours.get(i);
      try {
        const area = cv.contourArea(contour);
        if (area <= largest) continue;
        cv.approxPolyDP(contour, polygon, .022 * cv.arcLength(contour, true), true);
        if (polygon.rows !== 4 || !cv.isContourConvex(polygon)) continue;
        const points = Array.from({ length: 4 }, (_, j) => ({
          x: polygon.data32S[2 * j], y: polygon.data32S[2 * j + 1],
        })).sort((a, b) => a.y - b.y);
        const [tl, tr] = points.slice(0, 2).sort((a, b) => a.x - b.x);
        const [bl, br] = points.slice(2).sort((a, b) => a.x - b.x);
        const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const ratio = (length(tl, tr) + length(bl, br)) / (length(tl, bl) + length(tr, br));
        if (ratio < .53 || ratio > .9) continue;
        if (points.some(p => p.x < 5 || p.y < 5 || p.x >= frame.width - 5 || p.y >= frame.height - 5)) continue;
        largest = area;
        candidate = [tl, tr, br, bl];
      } finally { contour.delete(); }
    }
    return candidate;
  } finally {
    for (const value of [source, gray, edges, hierarchy, contours, polygon, kernel]) value.delete();
  }
}

export function stableCardWindow(previous, frame, at) {
  if (frame?.status !== 'detected' || frame.nearEdge || frame.tilted || frame.softEdges || frame.brightPatch ||
      frame.darkFrame || frame.occupancy < .22 || frame.cardWidth < 600 || frame.cardHeight < 840) return null;
  const continues = previous && at - previous.last <= 700 && frame.corners.every((p, i) =>
    Math.hypot(p.x - previous.anchor[i].x, p.y - previous.anchor[i].y) <= .012);
  if (!continues) return { anchor:frame.corners, start:at, last:at, frames:1, ready:false };
  const frames = previous.frames + 1;
  return { ...previous, last:at, frames, ready:frames >= 5 && at - previous.start >= 1000 };
}
