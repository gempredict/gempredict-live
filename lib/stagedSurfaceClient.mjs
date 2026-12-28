import {UploadError,MAX_IMAGE_BYTES} from './mobileImages.mjs';

export function createSurfaceDraft(id=globalThis.crypto.randomUUID()){
 return {id,receipts:new Map()};
}

export async function stageSurfaceFiles(draft,files,token,{fetchImpl=globalThis.fetch,now=Date.now,onProgress=()=>{}}={}){
 if(!token)throw new UploadError('surface_auth','Sign in to My Card Library and authorize Scan Diagnostics. Your photos stay in this tab.');
 const photos={};
 for(const [slot,file] of Object.entries(files)){
  let receipt=draft.receipts.get(slot);
  if(!receipt||receipt.file!==file||receipt.expiresAt<=now()+5000){
   if(file.size>MAX_IMAGE_BYTES)throw new UploadError('image_size',`The ${slot} photo is too large for staging.`);
   onProgress(`Uploading ${slot}…`);
   let response;
   try{
    response=await fetchImpl('/api/surface-stage?'+new URLSearchParams({bundle:draft.id,slot}),{
     method:'PUT',credentials:'same-origin',redirect:'error',
     headers:{'Content-Type':'application/octet-stream',Authorization:`Bearer ${token}`},body:file,
    });
   }catch{throw new UploadError('surface_upload',`Could not upload ${slot}. Retry to continue with the remaining photos.`);}
   if(response.status===401||response.status===403)
    throw new UploadError('surface_auth','Photo upload paused. Reauthorize owner diagnostics and sign in again, then retry. Your photos stay in this tab.');
   if(!response.ok)throw new UploadError('surface_upload',`Could not stage ${slot} (HTTP ${response.status}). Retry to continue.`);
   const data=await response.json().catch(()=>null);
   if(data?.slot!==slot||!/^[a-f0-9]{64}$/.test(data.hash)||!Number.isFinite(data.expiresAt)||data.expiresAt<=now())
    throw new UploadError('surface_upload',`Could not verify the ${slot} upload. Retry this photo.`);
   receipt={file,hash:data.hash,expiresAt:data.expiresAt};
   draft.receipts.set(slot,receipt);
  }
  photos[slot]=receipt.hash;
 }
 return {bundle:draft.id,photos};
}
