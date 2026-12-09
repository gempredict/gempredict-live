import {cardContour} from './cardContour.mjs';
import {inspectCardFrame} from './cardCaptureGeometry.mjs';
import {refineCardContour} from './refineCardContour.mjs';

export function detectCardFrame(cv, pixels, width, height, review, trace) {
  let lastCandidate=null;
  if (cv) {
    for (const mode of ['luminance','blue_green','blue_red']) {
      const attempt=trace ? {mode} : undefined;
      if (trace) { trace.stage='opencv'; (trace.attempts??=[]).push(attempt); }
      const candidate=cardContour(cv,pixels,attempt,mode);
      if (!candidate) continue;
      lastCandidate=candidate;
      if (trace) { trace.candidate=candidate; trace.stage='geometry'; }
      const refined=refineCardContour(pixels,candidate,attempt);
      if (!refined) {
        if (attempt) attempt.geometry='edge_refinement_failed';
        continue;
      }
      if (attempt) attempt.refined=refined;
      const result=inspectCardFrame(pixels,width,height,review,refined,attempt,true);
      if(result.status==='detected') {
        if (trace) Object.assign(trace,attempt,{candidate,openCv:'candidate_selected'});
        return {...result,contourVerified:true};
      }
    }
  }
  if (trace) { trace.candidate=lastCandidate; trace.openCv=cv?(lastCandidate?'candidate_rejected':'no_candidate'):'unavailable'; trace.stage='geometry'; }
  // Preserve advisory fallback measurements. They cannot trigger auto capture.
  return {...inspectCardFrame(pixels,width,height,review,null,trace),contourVerified:false};
}
