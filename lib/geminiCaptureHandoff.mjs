import {pilotCorners} from './geminiCapturePilot.mjs';
import {refineCardContour} from './refineCardContour.mjs';
import {inspectCardFrame} from './cardCaptureGeometry.mjs';

export function verifyPilotOutline(points,pixels,width,height,trace={},review=false){
  const corners=pilotCorners(points,width,height);
  if(!corners){trace.reason='invalid_points';return null;}
  const rasterCorners=corners.map(({x,y})=>({x:x*pixels.width-.5,y:y*pixels.height-.5}));
  const refined=refineCardContour(pixels,rasterCorners,trace);
  if(!refined){trace.reason='edge_refinement_failed';return null;}
  const verified=inspectCardFrame(pixels,width,height,review,refined,trace,true);
  if(verified.status!=='detected'){trace.reason=trace.geometry;return null;}
  if(verified.corners.some((p,i)=>Math.hypot(p.x-corners[i].x,p.y-corners[i].y)>.035)){
    trace.reason='excessive_refinement';return null;
  }
  trace.reason='verified';
  return verified;
}

export function pilotTrackingSeed(points,pixels,width,height,now,trace={}){
  const verified=verifyPilotOutline(points,pixels,width,height,trace);
  if(!verified)return null;
  return {width,height,raw:verified.corners,overlay:verified.corners,last:now,
    anchor:verified.corners,anchorTime:now};
}
