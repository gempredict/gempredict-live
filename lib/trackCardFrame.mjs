import {detectCardFrame} from './detectCardFrame.mjs';
import {refineCardContour} from './refineCardContour.mjs';
import {inspectCardFrame} from './cardCaptureGeometry.mjs';

const displacement=(a,b)=>Math.max(...a.map((p,i)=>Math.hypot(p.x-b[i].x,p.y-b[i].y)));

export function trackCardFrame(cv,pixels,width,height,now,previous,trace) {
  const sameSize=previous?.width===width&&previous?.height===height;
  const recent=cv&&sameSize&&now-previous.last<=650&&now-previous.anchorTime<=1650;
  function validateTracked() {
    if (!recent) return null;
    const corners=previous.raw.map(({x,y})=>({x:x*pixels.width-.5,y:y*pixels.height-.5}));
    const details=trace ? {} : undefined;
    if (trace) trace.tracking=details;
    const refined=refineCardContour(pixels,corners,details);
    const result=refined&&inspectCardFrame(pixels,width,height,false,refined,details,true);
    const verified=result?.status==='detected'&&displacement(result.corners,previous.raw)<=.028
      &&displacement(result.corners,previous.anchor)<=.04;
    if (details) details.status=verified?'verified_live_edges':result?.status==='detected'?'motion_or_drift':'edge_support_lost';
    return verified?{...result,contourVerified:true}:null;
  }

  let frame=recent&&now-previous.anchorTime<1000?validateTracked():null;
  let tracked=!!frame;
  if (!frame) {
    frame=detectCardFrame(cv,pixels,width,height,false,trace);
    // A failed global contour pass can be bridged only by fresh support
    // on all four edges and only while the original anchor is recent.
    if (!frame.contourVerified&&recent&&now-previous.anchorTime>=1000) {
      const bridged=validateTracked();
      if (bridged) { frame=bridged; tracked=true; }
    }
  }
  if (!frame.contourVerified) return {frame,state:null,overlay:frame.corners};
  const continuing=sameSize&&now-previous.last<=650&&displacement(frame.corners,previous.raw)<=.028;
  const overlay=continuing?frame.corners.map((p,i)=>{
    const old=previous.overlay[i];
    const distance=Math.hypot(old.x-p.x,old.y-p.y);
    const factor=Math.min(.70,.009/(distance||1));
    return {x:p.x+(old.x-p.x)*factor,y:p.y+(old.y-p.y)*factor};
  }):frame.corners;
  if (trace) trace.temporal={source:tracked?'refitted_prior':'global_contour',overlay,anchorAgeMs:tracked?now-previous.anchorTime:0};
  return {frame,overlay,state:{width,height,raw:frame.corners,overlay,last:now,
    anchor:tracked?previous.anchor:frame.corners,anchorTime:tracked?previous.anchorTime:now}};
}
