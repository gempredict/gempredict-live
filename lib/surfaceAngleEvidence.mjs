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
  for(const {x,y} of target){
   const local=Math.floor(x/48)+':'+Math.floor(y/48);
   if(regions.has(local)||x<10||y<10||x>=width-10||y>=height-10)continue;
   let light=0,clipped=0,detail=0;
   for(let dy=-8;dy<=8;dy+=2)for(let dx=-8;dx<=8;dx+=2){
    const i=(Math.round(y)+dy)*width+Math.round(x)+dx;
    const value=view.data[i];
    light+=value;
    clipped+=value>=249;
    detail+=Math.abs(4*value-view.data[i-1]-view.data[i+1]-view.data[i-width]-view.data[i+width]);
   }
   regions.set(local,{light:light/81,clipped:clipped/81,detail:detail/81});
  }
  const illuminated=[...regions.values()].filter(row=>row.light>=38&&row.light<=237&&row.clipped<.35);
  const usable=illuminated.filter(row=>row.detail>=5);
  const metrics={inlierMatches:matched.length,linkedRegions:regions.size,usableRegions:usable.length};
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
