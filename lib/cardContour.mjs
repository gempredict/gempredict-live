// OpenCV runs on a disposable, downsampled frame. A contour is a candidate:
// the existing geometry checks still verify its physical edges and borders.
export function cardContour(cv, frame, trace, mode = 'luminance') {
  const source = cv.matFromImageData(frame);
  const gray = new cv.Mat(), edges = new cv.Mat(), hierarchy = new cv.Mat();
  const contours = new cv.MatVector(), polygon = new cv.Mat(), hull = new cv.Mat();
  const kernelSize=mode==='luminance'?3:5;
  const kernel = cv.Mat.ones(kernelSize, kernelSize, cv.CV_8U);
  let candidate = null;
  let largest = .12 * frame.width * frame.height;
  try {
    if (mode!=='luminance') {
      // Opponent color isolates chromatic boundaries from grain/shadows.
      const chroma=new Uint8Array(frame.width*frame.height);
      for (let i=0;i<chroma.length;i++) {
        const index=4*i;
        chroma[i]=128+Math.round((frame.data[index+2]-frame.data[index+(mode==='blue_green'?1:0)])/2);
      }
      gray.create(frame.height,frame.width,cv.CV_8UC1);
      gray.data.set(chroma);
    } else cv.cvtColor(source, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);
    cv.Canny(gray, edges, mode==='luminance'?34:16, mode==='luminance'?90:45);
    cv.morphologyEx(edges, edges, cv.MORPH_CLOSE, kernel);
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    if (trace) trace.contourCount = contours.size();
    const note = (reason, area, details) => {
      if (!trace) return;
      trace.contourReasons ??= {};
      trace.contourReasons[reason] = (trace.contourReasons[reason] || 0) + 1;
      trace.contours ??= [];
      if (trace.contours.length < 20) trace.contours.push({reason, area, ...details});
    };
    for (let i = 0; i < contours.size(); i++) {
      const contour = contours.get(i);
      try {
        const area = cv.contourArea(contour);
        if (area <= largest) { note('area_below_current_minimum', area); continue; }
        cv.approxPolyDP(contour, polygon, .022 * cv.arcLength(contour, true), true);
        if (polygon.rows !== 4 || !cv.isContourConvex(polygon)) {
          // Repair shallow notches in one coherent contour; never bridge
          // arbitrary disconnected components or use a bounding rectangle.
          cv.convexHull(contour,hull);
          if (area < .84*cv.contourArea(hull)) {
            note('low_contour_solidity',area,{vertices:polygon.rows}); continue;
          }
          cv.approxPolyDP(hull,polygon,.022*cv.arcLength(hull,true),true);
          if (polygon.rows!==4 || !cv.isContourConvex(polygon)) {
            note('not_convex_quadrilateral',area,{vertices:polygon.rows}); continue;
          }
          note('convex_hull_candidate',area);
        }
        const points = Array.from({ length: 4 }, (_, j) => ({
          x: polygon.data32S[2 * j], y: polygon.data32S[2 * j + 1],
        })).sort((a, b) => a.y - b.y);
        const [tl, tr] = points.slice(0, 2).sort((a, b) => a.x - b.x);
        const [bl, br] = points.slice(2).sort((a, b) => a.x - b.x);
        const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const ratio = (length(tl, tr) + length(bl, br)) / (length(tl, bl) + length(tr, br));
        if (ratio < .53 || ratio > .9) { note('aspect_ratio', area, {ratio}); continue; }
        if (points.some(p => p.x < 5 || p.y < 5 || p.x >= frame.width - 5 || p.y >= frame.height - 5)) { note('frame_margin', area, {points}); continue; }
        largest = area;
        candidate = [tl, tr, br, bl];
        note('candidate', area, {points:candidate});
      } finally { contour.delete(); }
    }
    return candidate;
  } finally {
    for (const value of [source, gray, edges, hierarchy, contours, polygon, hull, kernel]) value.delete();
  }
}

export function stableCardWindow(previous, frame, at, trace) {
  if (trace) trace.readiness = {detected:frame?.status==='detected', framed:!frame?.nearEdge, perspective:!frame?.tilted, edgeSharpness:!frame?.softEdges, brightPatch:!!frame?.brightPatch, darkFrame:!!frame?.darkFrame, occupancy:frame?.occupancy, cardWidth:frame?.cardWidth, cardHeight:frame?.cardHeight, occupancyPass:frame?.occupancy>=.22, widthPass:frame?.cardWidth>=600, heightPass:frame?.cardHeight>=840};
  if (frame?.status !== 'detected' || frame.nearEdge || frame.tilted || frame.softEdges || frame.brightPatch ||
      frame.darkFrame || frame.occupancy < .22 || frame.cardWidth < 600 || frame.cardHeight < 840) { if (trace) trace.reset='readiness_failed'; return null; }
  const continues = previous && at - previous.last <= 700 && frame.corners.every((p, i) =>
    Math.hypot(p.x - previous.anchor[i].x, p.y - previous.anchor[i].y) <= .012);
  if (trace && !continues) trace.reset = !previous ? 'new_sequence' : at - previous.last > 700 ? 'frame_gap' : 'corner_motion';
  if (!continues) return { anchor:frame.corners, start:at, last:at, frames:1, ready:false };
  const frames = previous.frames + 1;
  return { ...previous, last:at, frames, ready:frames >= 5 && at - previous.start >= 1000 };
}
