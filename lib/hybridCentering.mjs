import sharp from 'sharp';
import { initializeOpenCv } from './openCvCapture.mjs';
import { detectCardFrame } from './detectCardFrame.mjs';
import { inspectCardFrame } from './cardCaptureGeometry.mjs';

const references=new Set(['continuous_printed_border','full_art','asymmetric_design','uncertain']);

export function readCenteringReferences(value,sides){
 if(!Array.isArray(value)||value.length>sides.length)return new Map();
 const result=new Map();
 const seen=new Set();
 for(const row of value){
  if(!sides.includes(row?.side))continue;
  if(seen.has(row.side)){result.delete(row.side);continue;}
  seen.add(row.side);
  if(Object.keys(row).length===2&&references.has(row.reference))result.set(row.side,row.reference);
 }
 return result;
}

export async function measureHybridCentering(buffer,reference){
 if(reference!=='continuous_printed_border')return {status:'design_reference_unavailable',reference:reference??'uncertain'};
 const mats=[];
 const keep=mat=>{mats.push(mat);return mat;};
 try{
  const image=sharp(buffer,{limitInputPixels:16_000_000,failOn:'warning'});
  const {width,height}= (await image.metadata()).autoOrient;
  if(Math.min(width,height)<512)return {status:'photo_detail_unavailable'};
  const {data,info}=await image.autoOrient().resize(400,400,{fit:'inside',withoutEnlargement:true})
   .toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {cv}=await initializeOpenCv();
  const frame=detectCardFrame(cv,{data,...info},width,height,false);
  if(!frame.contourVerified||frame.nearEdge||frame.tilted)return {status:'physical_boundary_unverified'};
  if(frame.softEdges||Math.min(frame.cardWidth,frame.cardHeight)<512)return {status:'photo_detail_unavailable'};
  const margin=14;
  const cardHeight=Math.min(360,Math.floor(Math.min(frame.cardHeight/height*info.height,frame.cardWidth/width*info.width*7/5)));
  const cardWidth=Math.floor(cardHeight*5/7);
  const size=new cv.Size(cardWidth+2*margin,cardHeight+2*margin);
  const points=[{x:margin,y:margin},{x:margin+cardWidth,y:margin},
   {x:margin+cardWidth,y:margin+cardHeight},{x:margin,y:margin+cardHeight}];
  const src=keep(cv.matFromArray(4,1,cv.CV_32FC2,frame.corners.flatMap(({x,y})=>[x*info.width-.5,y*info.height-.5])));
  const dst=keep(cv.matFromArray(4,1,cv.CV_32FC2,points.flatMap(({x,y})=>[x,y])));
  const matrix=keep(cv.getPerspectiveTransform(src,dst));
  const input=keep(cv.matFromArray(info.height,info.width,cv.CV_8UC4,data));
  const rectified=keep(new cv.Mat());
  cv.warpPerspective(input,rectified,matrix,size,cv.INTER_LINEAR,cv.BORDER_CONSTANT);
  const fit=inspectCardFrame({data:rectified.data,width:size.width,height:size.height},
   frame.cardWidth*size.width/cardWidth,frame.cardHeight*size.height/cardHeight,true,points,undefined,true);
  if(fit.status!=='detected'||fit.softEdges||fit.brightPatch)return {status:'rectified_view_unverified'};
  const [a,b,c,d,e,f,g,h,i]=matrix.data64F;
  const transform=[
   (a-margin*g)*info.width/cardWidth,(b-margin*h)*info.height/cardWidth,(c-margin*i-.5*(a+b-margin*(g+h)))/cardWidth,
   (d-margin*g)*info.width/cardHeight,(e-margin*h)*info.height/cardHeight,(f-margin*i-.5*(d+e-margin*(g+h)))/cardHeight,
   g*info.width,h*info.height,i-.5*(g+h),
  ];
  if(!transform.every(Number.isFinite))return {status:'rectified_view_unverified'};
  const reading={status:'printed_border_unconfirmed',reference,transform,corners:frame.corners,
   cardWidth:frame.cardWidth,cardHeight:frame.cardHeight};
  return fit.centering?{...reading,status:'automatic',horizontal:fit.centering.horizontal,vertical:fit.centering.vertical,
   insets:fit.centering.insets}:reading;
 }catch{
  return {status:'measurement_unavailable'};
 }finally{
  for(const mat of mats.reverse())mat.delete();
 }
}
