import { MAX_IMAGE_BYTES } from '../../lib/mobileImages.mjs';
import { readSurfaceUpload,stageSurfacePhoto,surfaceStageAccess } from '../../lib/surfaceStaging.mjs';

export const config={api:{bodyParser:false}};
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='PUT')return res.status(405).json({error:'Method not allowed.'});
 try{
  const access=await surfaceStageAccess(req);
  if(!access)return res.status(403).json({error:'Authorize Scan Diagnostics and sign in to My Card Library. Your photos are still local.'});
  if(req.headers['content-type']!=='application/octet-stream'||Number(req.headers['content-length'])>MAX_IMAGE_BYTES)
   return res.status(413).json({error:'This photo exceeds the individual upload limit.'});
  const bytes=await readSurfaceUpload(req);
  const receipt=await stageSurfacePhoto(access,req.query.bundle,req.query.slot,bytes);
  return res.status(200).json(receipt);
 }catch(error){
  return res.status(error.message==='surface_storage_unavailable'?503:400).json({
   error:error.message==='surface_storage_unavailable'?'Preview photo staging is unavailable. Keep this tab open and retry.':'Could not stage this photo. Retry this photo or replace it.',
  });
 }
}
