import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {createSurfaceDraft,stageSurfaceFiles} from '../lib/stagedSurfaceClient.mjs';
import {stageSurfacePhoto,loadStagedSurfacePhotos,readSurfaceUpload} from '../lib/surfaceStaging.mjs';
import {MAX_IMAGE_BYTES} from '../lib/mobileImages.mjs';

const bundle='8f986736-45cf-4b2e-8b36-ae5abd9a8b35';
const names=['front','back','frontAngle1','frontAngle2','backAngle1','backAngle2'];
const hash=input=>createHash('sha256').update(input).digest('hex');

test('six individual uploads resume after interruption and renewed authorization',async()=>{
 const draft=createSurfaceDraft(bundle);
 const files=Object.fromEntries(names.map((slot,index)=>[slot,new Blob([Buffer.alloc(1400000,index)])]));
 const attempts=[];
 let pause=true;
 const fetchImpl=async(url,init)=>{
  const slot=new URL(url,'https://local.invalid').searchParams.get('slot');
  attempts.push(slot);
  assert.equal(init.body,files[slot]);
  assert.equal(init.headers['Content-Type'],'application/octet-stream');
  if(pause&&slot==='frontAngle2')return new Response('',{status:403});
  return Response.json({slot,hash:hash(Buffer.from(await init.body.arrayBuffer())),expiresAt:1800000});
 };
 await assert.rejects(stageSurfaceFiles(draft,files,'session-1',{fetchImpl,now:()=>0}),/paused/);
 assert.deepEqual(attempts,names.slice(0,4));
 pause=false;
 const result=await stageSurfaceFiles(draft,files,'session-2',{fetchImpl,now:()=>1000});
 assert.equal(result.bundle,bundle);
 assert.equal(Object.keys(result.photos).length,6);
 assert.deepEqual(attempts,[...names.slice(0,4),...names.slice(3)]);
 assert.ok(Buffer.byteLength(JSON.stringify(result))<600);
});

test('staged evidence is owner-bound, expires, and cannot hydrate six images for analysis',async()=>{
 const rows=new Map();
 const db={
  async rpc(name,value){
   assert.equal(name,'stage_surface_photo');
   rows.set([value.p_owner,value.p_bundle,value.p_slot].join(':'),{
    sha256:value.p_hash,mime:value.p_mime,image_base64:value.p_image,expires_at:value.p_expiry,
   });
   return {error:null};
  },
  from(){
   const filters={};
   return {select(){return this;},eq(name,value){filters[name]=value;return this;},
    gt(_name,expiry){filters.expiry=expiry;return this;},
    async maybeSingle(){
     const data=rows.get([filters.owner_id,filters.bundle_id,filters.slot].join(':'));
     return {data:data?.expires_at>filters.expiry?data:null,error:null};
    }};
  },
 };
 const access={owner:'owner-a',db:()=>db};
 const image=await sharp({create:{width:1152,height:1536,channels:3,background:'#555'}}).jpeg().toBuffer();
 const photos={};
 for(const slot of names)photos[slot]=(await stageSurfacePhoto(access,bundle,slot,image,0)).hash;
 const manifest={bundle,photos};
 const staged=await loadStagedSurfacePhotos(access,manifest,'surface-preflight',1000);
 assert.deepEqual(staged.primaries.map(row=>row.side),['front','back']);
 assert.equal(staged.alternates.length,4);
 assert.ok([...staged.primaries,...staged.alternates].every(row=>row.buffer.equals(image)));
 assert.deepEqual((await loadStagedSurfacePhotos({...access,owner:'owner-b'},manifest,'surface-preflight',1000)).missing,names);
 assert.deepEqual((await loadStagedSurfacePhotos(access,manifest,'surface-preflight',1800000)).missing,names);
 await assert.rejects(loadStagedSurfacePhotos(access,manifest,'full',1000),/manifest_invalid/);
 const changed={bundle,photos:{...photos,back:'a'.repeat(64)}};
 assert.deepEqual((await loadStagedSurfacePhotos(access,changed,'surface-preflight',1000)).missing,['back']);
 await assert.rejects(readSurfaceUpload([Buffer.alloc(MAX_IMAGE_BYTES),Buffer.alloc(1)]),/too_large/);
});
