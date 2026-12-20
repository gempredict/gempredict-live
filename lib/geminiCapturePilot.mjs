export const geminiCapturePilotBranch = 'feature/gemini-capture-pilot-cp2';

// Gemini spatial points are normalized [y,x]. Preserve cyclic adjacency,
// then orient by the shorter opposite edges rather than sorting by image y.
export function pilotCorners(points, width, height) {
  if (!Array.isArray(points) || points.length !== 4 ||
      !points.every(p => Array.isArray(p) && p.length === 2 &&
        p.every(v => Number.isFinite(v) && v > 0 && v < 1000))) return null;
  const corners = points.map(([y,x]) => ({x:x/1000,y:y/1000}));
  const cx = corners.reduce((sum,p)=>sum+p.x,0)/4;
  const cy = corners.reduce((sum,p)=>sum+p.y,0)/4;
  corners.sort((a,b)=>Math.atan2((a.y-cy)*height,(a.x-cx)*width)-
    Math.atan2((b.y-cy)*height,(b.x-cx)*width));
  const edges = corners.map((p,i)=>{
    const q = corners[(i+1)%4];
    return {x:(q.x-p.x)*width,y:(q.y-p.y)*height};
  });
  if (!edges.every((p,i)=>{
    const q=edges[(i+1)%4];
    return p.x*q.y-p.y*q.x>1;
  })) return null;
  const lengths=edges.map(p=>Math.hypot(p.x,p.y));
  const first=lengths[0]+lengths[2]<=lengths[1]+lengths[3]?0:1;
  const midpointY=i=>corners[i].y+corners[(i+1)%4].y;
  const start=midpointY(first)<=midpointY(first+2)?first:first+2;
  return corners.map((_,i)=>corners[(start+i)%4]);
}

export function sceneSample(source, canvas) {
  canvas.width=96;
  canvas.height=96;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,0,0,96,96);
  return ctx.getImageData(0,0,96,96).data;
}

export function samePilotScene(before, after) {
  // Compare the submitted frame to each observed frame, in small tiles.
  // A local occlusion must not disappear into a whole-frame average.
  for(let top=0;top<96;top+=12) for(let left=0;left<96;left+=12){
    let difference=0;
    for(let y=top;y<top+12;y++) for(let x=left;x<left+12;x++){
      const i=4*(y*96+x);
      difference+=Math.max(...[0,1,2].map(c=>Math.abs(before[i+c]-after[i+c])));
    }
    if(difference>12*12*17) return false;
  }
  return true;
}
