import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { libraryConfiguration, libraryOwner, clientOptions } from './savedReportsServer.mjs';
import { diagnosticSession } from './scanDiagnosticsAuth.mjs';
import { cq5SurfaceEnabled } from './cq5Surface.mjs';
import { MAX_IMAGE_BYTES } from './mobileImages.mjs';
import { validateAnalysisImage } from './uploadValidation.mjs';

const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const digest=/^[a-f0-9]{64}$/;
const slots=['front','back','frontAngle1','frontAngle2','backAngle1','backAngle2'];
const table='surface_staged_photos';
const ttlMs=30*60*1000;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

export async function surfaceStageAccess(req,env=process.env,makeClient=createClient){
 if(!cq5SurfaceEnabled(env)||!diagnosticSession(req,env))return null;
 const configuration=libraryConfiguration(env);
 if(!configuration)return null;
 const owner=await libraryOwner(req,configuration,makeClient);
 if(!owner)return null;
 return {owner:owner.id,db:()=>makeClient(configuration.url,configuration.writerKey,clientOptions())};
}

export async function readSurfaceUpload(req){
 const blocks=[];
 let size=0;
 for await(const chunk of req){
  size+=chunk.length;
  if(size>MAX_IMAGE_BYTES)throw Error('surface_upload_too_large');
  blocks.push(chunk);
 }
 if(!size)throw Error('surface_upload_empty');
 return Buffer.concat(blocks,size);
}

export async function stageSurfacePhoto(access,bundle,slot,bytes,now=Date.now()){
 if(!uuid.test(bundle)||!slots.includes(slot)||!Buffer.isBuffer(bytes)||bytes.length>MAX_IMAGE_BYTES)
  throw Error('surface_upload_invalid');
 const mime=await validateAnalysisImage(bytes);
 if(!['image/jpeg','image/png','image/webp'].includes(mime))throw Error('surface_upload_invalid');
 const hash=sha(bytes);
 const expiresAt=now+ttlMs;
 const {error}=await access.db().rpc('stage_surface_photo',{
  p_owner:access.owner,p_bundle:bundle,p_slot:slot,p_hash:hash,p_mime:mime,
  p_image:bytes.toString('base64'),p_expiry:new Date(expiresAt).toISOString(),
 });
 if(error)throw Error('surface_storage_unavailable');
 return {slot,hash,expiresAt};
}

export async function loadStagedSurfacePhotos(access,manifest,mode,now=Date.now()){
 if(!manifest||typeof manifest!=='object'||!uuid.test(manifest.bundle)||!manifest.photos||
  typeof manifest.photos!=='object'||Array.isArray(manifest.photos))
  throw Error('surface_manifest_invalid');
 const names=Object.keys(manifest.photos);
 if(!['surface-preflight','full'].includes(mode)||names.length>(mode==='full'?4:6)||!names.includes('front')||!names.includes('back')||
  names.some(slot=>!slots.includes(slot)||!digest.test(manifest.photos[slot]))||
  (mode==='full'&&['front','back'].some(side=>names.filter(slot=>slot.startsWith(side)).length>2)))
  throw Error('surface_manifest_invalid');
 const expiry=new Date(now).toISOString();
 const loaded=[],missing=[];
 // Small independent queries keep response size and memory bounded.
 for(const slot of names){
  const {data,error}=await access.db().from(table).select('sha256,mime,image_base64')
   .eq('owner_id',access.owner).eq('bundle_id',manifest.bundle).eq('slot',slot)
   .gt('expires_at',expiry).maybeSingle();
  if(error)throw Error('surface_storage_unavailable');
  if(!data||data.sha256!==manifest.photos[slot]){missing.push(slot);continue;}
  const buffer=Buffer.from(data.image_base64,'base64');
  if(buffer.length>MAX_IMAGE_BYTES||sha(buffer)!==data.sha256)throw Error('surface_storage_integrity');
  loaded.push({side:slot.startsWith('front')?'front':'back',slot:slot.endsWith('1')?1:slot.endsWith('2')?2:null,
   buffer,mimeType:data.mime});
 }
 return {missing,primaries:loaded.filter(row=>row.slot===null),alternates:loaded.filter(row=>row.slot!==null)};
}
