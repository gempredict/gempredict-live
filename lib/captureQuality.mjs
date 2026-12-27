export const captureQualityWindowMs = 4500;
const autofocusWarmupMs = 750;
const excellentDetailScore = 22;

function advanceQualityPlateau(previous, sample, at) {
  const {score,luminance}=sample;
  if(previous&&at-previous.last<=400&&
      Math.max(previous.high,score)<=Math.min(previous.low,score)*1.08&&
      Math.max(previous.bright,luminance)-Math.min(previous.dark,luminance)<=5){
    return {start:previous.start,firstScore:previous.firstScore,last:at,frames:previous.frames+1,
      high:Math.max(previous.high,score),low:Math.min(previous.low,score),
      bright:Math.max(previous.bright,luminance),dark:Math.min(previous.dark,luminance)};
  }
  return {start:at,firstScore:score,last:at,frames:1,high:score,low:score,bright:luminance,dark:luminance};
}

// Sample detail inside the detected quadrilateral. The scoring raster is
// independent of the full-resolution photograph retained for review.
export function measureCaptureDetail({data,width,height}, corners) {
  function region(left, top, right, bottom) {
    let fine=0, contrast=0, light=0, dark=0, clippedDark=0, bright=0, count=0;
    function luma(x,y) {
      const p=4*(y*width+x);
      return .2126*data[p]+.7152*data[p+1]+.0722*data[p+2];
    }
    for(let row=0;row<18;row++) for(let col=0;col<18;col++){
      const u=left+(right-left)*(col+.5)/18, v=top+(bottom-top)*(row+.5)/18;
      const weights=[(1-u)*(1-v),u*(1-v),u*v,(1-u)*v];
      const x=Math.round(corners.reduce((sum,p,i)=>sum+p.x*weights[i],0)*width);
      const y=Math.round(corners.reduce((sum,p,i)=>sum+p.y*weights[i],0)*height);
      if(x<3||y<3||x>=width-3||y>=height-3)continue;
      const center=luma(x,y);
      const energy=step=>Math.abs(4*center-luma(x-step,y)-luma(x+step,y)-luma(x,y-step)-luma(x,y+step));
      fine+=Math.min(64,energy(1));
      contrast+=Math.min(128,energy(3));
      light+=center;
      dark+=center<45;
      clippedDark+=center<17;
      const offset=4*(y*width+x);
      bright+=Math.min(data[offset],data[offset+1],data[offset+2])>=248;
      count++;
    }
    return {fine:fine/count,ratio:fine/Math.max(1,contrast),light:light/count,dark:dark/count,clippedDark:clippedDark/count,bright:bright/count};
  }
  const interior=region(.14,.14,.86,.86);
  const cornersAndEdges=[
    [.03,.03,.21,.21],[.79,.03,.97,.21],[.79,.79,.97,.97],[.03,.79,.21,.97],
    [.24,.035,.76,.12],[.88,.24,.965,.76],[.24,.88,.76,.965],[.035,.24,.12,.76],
  ].map(bounds=>region(...bounds));
  const perimeterDetail=cornersAndEdges.reduce((sum,area)=>sum+area.fine,0)/cornersAndEdges.length;
  // Compare local detail loss with nearby usable detail. Bright or dark
  // artwork alone is ambiguous in a single frame.
  const tiles=Array.from({length:9},(_,i)=>{
    const x=.08+i%3*.28, y=.08+Math.floor(i/3)*.28;
    return region(x,y,x+.28,y+.28);
  });
  const dark=tiles.filter(area=>area.dark>.65&&area.fine<5);
  const clipped=tiles.filter(area=>area.bright>.22&&area.light>190&&area.fine<6);
  const shadows=dark.filter(area=>tiles.some(other=>other.light-area.light>55&&other.fine>=8));
  const hotspots=clipped.filter(area=>tiles.some(other=>area.light-other.light>45&&other.fine>=8));
  const underexposed=interior.clippedDark>.45&&interior.fine<8;
  const overexposed=interior.bright>.60&&interior.fine<8;
  const usable=interior.fine>=8&&interior.ratio>=.20;
  const lighting={underexposed,overexposed,shadowRegions:shadows.length,hotspotRegions:hotspots.length};
  const issue=underexposed?'More light needed. Add diffuse light or move the card out of shadow.'
    :overexposed?'Adjust the lighting. Move the light farther away or diffuse it.'
    :hotspots.length?'Reduce reflection. Move the light sideways and keep the phone parallel to the card.'
    :shadows.length>=2?'Add even light. Move the phone or your hand out of the shadow.'
    :!usable?'Let autofocus settle on the printed detail. Add light or move slightly farther away if it stays soft.'
    :null;
  const warning=!issue&&shadows.length?'A dark area may hide detail. Check for shadows across the card.':null;
  const lightingPenalty=shadows.length*.08;
  return {luminance:interior.light,score:(interior.fine+.25*perimeterDetail)*(1-lightingPenalty),issue,warning,lighting};
}

export function advanceCaptureQuality(state, frame, detail, at) {
  const startedAt=state?.startedAt??at;
  const previous=state?.previous??null;
  const exposureSettled=previous&&at-previous.at<=650&&Math.abs(previous.luminance-detail?.luminance)<=10;
  const sameView=previous&&frame&&frame.corners.every((point,index)=>
    Math.hypot(point.x-previous.corners[index].x,point.y-previous.corners[index].y)<.16);
  // Lose the candidate on unverified framing or a substantial scene change.
  // Small hand movement between individually valid frames is expected.
  const current=frame&&detail?{corners:frame.corners,luminance:detail.luminance,at}:null;
  let best=current&&sameView?state.best:null;
  const qualified=current&&at-startedAt>=autofocusWarmupMs&&exposureSettled&&sameView&&!detail.issue;
  // Framing contributes only after the existing size/perspective gates.
  const size=Math.min(frame?.cardWidth/600||1,frame?.cardHeight/840||1,2);
  const score=detail?.score*(1+.1*(size-1));
  const retain=!!(qualified&&(!best||score>best.score));
  if(retain)best={score,at};
  const elapsed=at-startedAt;
  const difficult=!!(state?.difficult||elapsed>=autofocusWarmupMs&&(!qualified||detail.warning));
  const plateau=qualified&&!detail.warning
    ? advanceQualityPlateau(state?.plateau,{score:detail.score,luminance:detail.luminance},at)
    : null;
  // Early termination requires continuous evidence of settled focus and
  // exposure, without adding a requirement for stationary card corners.
  const highDetail=plateau?.low>=excellentDetailScore;
  const excellent=!difficult&&highDetail;
  const earliest=difficult?(highDetail?2500:3500):excellent?1250:1750;
  const early=!!(plateau&&elapsed>=earliest&&Math.abs(detail.score-plateau.firstScore)<=plateau.firstScore*.035&&
    plateau.frames>=(excellent?3:4)&&at-plateau.start>=(excellent?500:750));
  const expired=elapsed>=captureQualityWindowMs;
  return {startedAt,previous:current,best,retain,expired,early,plateau,difficult,
    capture:!!((expired||early)&&current&&sameView&&best),
    issue:detail?.issue||(!qualified&&frame?'Give autofocus and exposure time to settle in even light.':null)};
}
