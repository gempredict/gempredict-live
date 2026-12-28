import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {initializeOpenCv} from './openCvCapture.mjs';
import {prepareGeminiSupplementalCrop} from './geminiSupplementalCrop.mjs';

async function raster(buffer){
 return sharp(buffer,{limitInputPixels:16_000_000,failOn:'warning'}).autoOrient()
  .resize(960,960,{fit:'inside',withoutEnlargement:true}).greyscale().raw().toBuffer({resolveWithObject:true});
}

function inside(point,polygon,width,height){
 return polygon.every((p,index)=>{
  const next=polygon[(index+1)%4];
  return (next.x-p.x)*(point.y/height-p.y)-(next.y-p.y)*(point.x/width-p.x)>=0;
 });
}

export async function qualifySurfaceAngle(reference,alternate){
 if(!reference?.cardPolygon)return {included:false,reason:'primary_reference_unverified'};
 const allocated=[];
 const keep=value=>{allocated.push(value);return value;};
 try{
  const [primary,view,{cv}]=await Promise.all([raster(reference.buffer),raster(alternate.buffer),initializeOpenCv()]);
  const describe=image=>{
   const {width,height}=image.info;
   const mat=keep(cv.matFromArray(height,width,cv.CV_8UC1,image.data));
   const keys=keep(new cv.KeyPointVector()), descriptors=keep(new cv.Mat());
   const detector=keep(new cv.ORB(850));
   detector.detectAndCompute(mat,keep(new cv.Mat()),keys,descriptors);
   return {keys,descriptors};
  };
  const a=describe(primary),b=describe(view);
  if(a.descriptors.rows<16||b.descriptors.rows<16)return {included:false,reason:'insufficient_matching_detail'};
  const matcher=keep(new cv.BFMatcher(cv.NORM_HAMMING,false)),matches=keep(new cv.DMatchVectorVector());
  matcher.knnMatch(a.descriptors,b.descriptors,matches,2);
  const pairs=[], seen=new Set();
  for(let i=0;i<matches.size();i++){
   const pair=matches.get(i);
   try{
    if(pair.size()<2)continue;
    const first=pair.get(0),second=pair.get(1);
    if(first.distance>=.72*second.distance||seen.has(first.trainIdx))continue;
    const from=a.keys.get(first.queryIdx).pt;
    if(!inside(from,reference.cardPolygon,primary.info.width,primary.info.height))continue;
    pairs.push([from,b.keys.get(first.trainIdx).pt]);
    seen.add(first.trainIdx);
   }finally{pair.delete();}
  }
  if(pairs.length<16)return {included:false,reason:'card_side_link_unverified'};
  const points=index=>keep(cv.matFromArray(pairs.length,1,cv.CV_32FC2,pairs.flatMap(pair=>[pair[index].x,pair[index].y])));
  const mask=keep(new cv.Mat());
  const mapping=keep(cv.findHomography(points(0),points(1),cv.RANSAC,3,mask,600,.99));
  const matched=pairs.filter((_,index)=>mask.data[index]===1);
  if(mapping.empty()||matched.length<14||matched.length/pairs.length<.6)return {included:false,reason:'card_side_link_unverified'};
  const span=(values,axis)=>Math.max(...values.map(p=>p[axis]))-Math.min(...values.map(p=>p[axis]));
  const source=matched.map(pair=>pair[0]), target=matched.map(pair=>pair[1]);
  if(span(source,'x')<.12*primary.info.width||span(source,'y')<.12*primary.info.height||
    span(target,'x')<55||span(target,'y')<55)return {included:false,reason:'linked_region_too_small'};
  const {width,height}=view.info;
  const regions=new Map();
  function sample(image,x,y){
   const {width,height}=image.info;
   if(!Number.isFinite(x)||!Number.isFinite(y)||x<10||y<10||x>=width-10||y>=height-10)return null;
   let light=0,clipped=0,detail=0;
   for(let dy=-8;dy<=8;dy+=2)for(let dx=-8;dx<=8;dx+=2){
    const i=(Math.round(y)+dy)*width+Math.round(x)+dx;
    const value=image.data[i];
    light+=value;
    clipped+=value>=249;
    detail+=Math.abs(4*value-image.data[i-1]-image.data[i+1]-image.data[i-width]-image.data[i+width]);
   }
   return {light:light/81,clipped:clipped/81,detail:detail/81};
  }
  const lit=row=>row&&row.light>=38&&row.light<=237&&row.clipped<.35;
  for(const [from,to] of matched){
   // Count corresponding card areas at a fixed scale in the primary view.
   const local=Math.floor(from.x/48)+':'+Math.floor(from.y/48);
   if(regions.has(local))continue;
   const alternate=sample(view,to.x,to.y);
   if(!alternate)continue;
   regions.set(local,alternate);
  }
  const illuminated=[...regions.values()].filter(lit);
  const usable=illuminated.filter(row=>row.detail>=5);
  // Sample between inlier features too, since an obscured region may have
  // no matchable features in the primary. Stay inside the supported spans.
  const [a0,a1,a2,a3,a4,a5,a6,a7,a8]=mapping.data64F;
  const [minX,maxX]=[Math.min(...source.map(p=>p.x)),Math.max(...source.map(p=>p.x))];
  const [minY,maxY]=[Math.min(...source.map(p=>p.y)),Math.max(...source.map(p=>p.y))];
  let complementaryRegions=0;
  for(let y=minY+24;y<maxY;y+=48)for(let x=minX+24;x<maxX;x+=48){
   if(!inside({x,y},reference.cardPolygon,primary.info.width,primary.info.height))continue;
   const divisor=a6*x+a7*y+a8;
   const standard=sample(primary,x,y);
   const alternate=sample(view,(a0*x+a1*y+a2)/divisor,(a3*x+a4*y+a5)/divisor);
   if(standard&&(!lit(standard)||standard.detail<5)&&lit(alternate)&&alternate.detail>=5)complementaryRegions++;
  }
  const metrics={inlierMatches:matched.length,linkedRegions:regions.size,usableRegions:usable.length,
    complementaryRegions,
    detailScore:Math.round(usable.reduce((sum,row)=>sum+row.detail,0)/Math.max(1,usable.length)),
    illuminatedRegions:illuminated.length};
  if(illuminated.length<3)return {included:false,reason:'insufficient_illuminated_regions',metrics};
  if(usable.length<3)return {included:false,reason:'insufficient_sharp_surface_detail',metrics};
  return {included:true,metrics:{...metrics,rasterWidth:width,rasterHeight:height}};
 }catch{
  return {included:false,reason:'surface_validation_failed'};
 }finally{
  for(const resource of allocated.reverse())resource.delete();
 }
}

export async function preflightSurfaceAngles(primaries,alternates){
 return Promise.all(alternates.map(async alternate=>{
  const primary=primaries.find(image=>image.side===alternate.side);
  const reference=primary?await prepareGeminiSupplementalCrop(primary):null;
  return {side:alternate.side,...await qualifySurfaceAngle(reference,alternate)};
 }));
}

export function surfacePreflightKey(primaries,alternates){
 const hash=createHash('sha256');
 for(const [role,images] of [['primary',primaries],['alternate',alternates]]){
  for(const side of ['front','back']){
   const photo=images.find(image=>image.side===side);
   hash.update(role+':'+side+':'+(photo?createHash('sha256').update(photo.buffer).digest('hex'):'none')+';');
  }
 }
 return hash.digest('hex');
}

export async function selectSurfaceEvidence(primaries,candidates,choices){
 const results=[], selected=[], plan=[];
 for(const primary of primaries){
  const {side}=primary;
  plan.push({side,role:'primary'});
  const reference=await prepareGeminiSupplementalCrop(primary);
  const options=[];
  for(const item of candidates.filter(candidate=>candidate.side===side)){
   options.push({side,slot:item.slot,...await qualifySurfaceAngle(reference,item)});
  }
  const choice=choices[side];
  const eligible=options.filter(row=>row.included);
  const best=choice==='primary'?null:choice==='auto'?
   [...eligible].sort((a,b)=>b.metrics.complementaryRegions-a.metrics.complementaryRegions||
    b.metrics.usableRegions-a.metrics.usableRegions||b.metrics.illuminatedRegions-a.metrics.illuminatedRegions||
    b.metrics.detailScore-a.metrics.detailScore||a.slot-b.slot)[0]:eligible.find(row=>String(row.slot)===choice);
  results.push(...options.map(row=>({...row,selected:row===best})));
  if(best){
   selected.push(candidates.find(row=>row.side===side&&row.slot===best.slot));
   plan.push({side,role:'alternate',slot:best.slot,selection:choice==='auto'?'automatic':'manual'});
  }else if(reference)plan.push({side,role:'primary_crop',selection:choice==='primary'?'manual':'fallback'});
 }
 return {results,selected,plan:plan.sort((a,b)=>Number(a.role!=='primary')-Number(b.role!=='primary'))};
}
