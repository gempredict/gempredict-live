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

const failureMessages = {
  unavailable: 'Authorize Preview Scan Diagnostics, then check pilot access.',
  database_configuration: 'Preview reservation database configuration is missing.',
  pricing_unverified: 'Flash pricing is missing, invalid or expired.',
  gemini_credential_missing: 'The Preview Gemini credential is missing.',
  pilot_spending_not_authorized: 'Pilot spending authorization is missing or invalid.',
  budget_exceeded: 'The allowed spending ceiling cannot cover both requests.',
  invalid_frame: 'The camera frame could not be prepared for Gemini.',
  input_budget: 'The frame exceeded the allowed input-token budget.',
  token_count_failed: 'Gemini token counting failed before reservation.',
  reservation_unavailable: 'The Preview database could not confirm a reservation.',
  side_already_reserved: 'The paid attempt for this side has already been reserved.',
  generation_failed: 'Gemini generation failed after reservation.',
  corners_unavailable: 'Gemini returned null for the physical corners because it could not confidently locate the full card.',
  malformed_json: 'Gemini returned malformed JSON.',
  invalid_coordinates: 'Gemini returned invalid physical corner coordinates.',
  generation_incomplete: 'Gemini did not return a complete localization response.',
  scene_changed: 'The camera scene changed. Gemini’s coordinates were discarded.',
  invalid_points: 'Gemini’s corner coordinates were invalid.',
  edge_refinement_failed: 'Local edge refinement could not confirm all four edges.',
  aspect_ratio: 'The candidate failed the card aspect-ratio check.',
  frame_margin: 'The candidate was too close to the frame edge.',
  excessive_refinement: 'The locally fitted boundary was too far from Gemini’s points.',
  tracking_lost: 'Local tracking lost the verified Gemini outline.',
  camera_unavailable: 'Wait for the camera and OpenCV to become ready.',
  request_failed: 'The pilot request or response could not be read.',
  frame_processing_failed: 'Local frame verification could not complete.',
};
for(let side=0;side<4;side++) failureMessages['perimeter_contrast_side_'+side]=
  'Local edge verification failed on the '+['left','right','top','bottom'][side]+' side.';

export function capturePilotFailure(code) {
  const reason=Object.hasOwn(failureMessages,code)?code:'request_failed';
  return {reason,message:failureMessages[reason]};
}
