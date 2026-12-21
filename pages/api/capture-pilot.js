import sharp from 'sharp';
import {libraryConfiguration} from '../../lib/savedReportsServer.mjs';
import {capturePilotReservationStore} from '../../lib/capturePilotReservations.mjs';
import {diagnosticSession} from '../../lib/scanDiagnosticsAuth.mjs';
import {inspectGeminiPricing} from '../../lib/geminiPricing.mjs';
import {geminiCapturePilotBranch} from '../../lib/geminiCapturePilot.mjs';

import {capturePilotPrompt,capturePilotSchema,parseCapturePilotResponse} from '../../lib/capturePilotResponse.mjs';
import {pilotMaxEncodedLength,pilotMinDimension,pilotMaxDimension} from '../../lib/capturePilotJpeg.mjs';

export const config={api:{bodyParser:{sizeLimit:'320kb'}}};
const model='gemini-3.8-flash';
const endpoint='https://generativelanguage.googleapis.com/v1beta/models/'+model;
const responseCap=2048;
const thinkingReserve=65536;
const inputCap=2500;


function pilotAdmission(env){
 const {pricing}=inspectGeminiPricing({
  GEMPREDICT_GEMINI_PRICING_VERIFIED_THROUGH:env.GEMPREDICT_CAPTURE_FLASH_VERIFIED_THROUGH,
  GEMPREDICT_GEMINI_INPUT_USD_PER_MILLION:env.GEMPREDICT_CAPTURE_FLASH_INPUT_RATE,
  GEMPREDICT_GEMINI_OUTPUT_USD_PER_MILLION:env.GEMPREDICT_CAPTURE_FLASH_OUTPUT_RATE,
  GEMPREDICT_GEMINI_MAX_SCAN_USD:env.GEMPREDICT_CAPTURE_AUTHORIZED_USD,
 });
 const database=libraryConfiguration(env);
 const authorizationId=env.GEMPREDICT_CAPTURE_AUTHORIZATION_ID;
 if(!database||!pricing||pricing.ceiling>.52||!/^[a-zA-Z0-9_-]{12,80}$/.test(authorizationId||'')||
    !env.VISION_BENCH_GEMINI_KEY?.trim())return {error:!database?'database_configuration':!pricing?'pricing_unverified':!env.VISION_BENCH_GEMINI_KEY?.trim()?'gemini_credential_missing':'pilot_spending_not_authorized'};
 const bound=(inputCap*pricing.input+(responseCap+thinkingReserve)*pricing.output)/1e6;
 return 2*bound<=pricing.ceiling ? {pricing,database,authorizationId}:{error:'budget_exceeded'};
}

async function request(url,body,key,timeout,stage,stages){
 const start=Date.now();
 const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(timeout),
  headers:{'Content-Type':'application/json','x-goog-api-key':key},
  body:JSON.stringify(body)});
 stages.push({stage,httpStatus:response.status,latencyMs:Date.now()-start});
 if(!response.ok)throw Error('request_failed');
 return response.json();
}

export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const env=process.env;
 if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!==geminiCapturePilotBranch||
   !diagnosticSession(req))return res.status(404).json({error:'unavailable'});
 const admitted=pilotAdmission(env);
 if(req.method==='GET'){
  let live=false;
  try { if(!admitted.error)live=await capturePilotReservationStore(admitted.database).ready(admitted.authorizationId); }
  catch {/* Database readiness could not be established. */}
  return res.status(200).json({live,...(!live?{error:admitted.error||'reservation_unavailable'}:{})});
 }
 if(req.method!=='POST')return res.status(405).json({error:'method'});
 if(admitted.error)return res.status(403).json({error:admitted.error});
 const {side,jpeg}=req.body||{};
 if(!['front','back'].includes(side)||typeof jpeg!=='string'||jpeg.length>pilotMaxEncodedLength||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(jpeg))return res.status(400).json({error:'invalid_frame'});
 const stages=[];
 let stage='frame';
 const started=Date.now();
 try {
  const buffer=Buffer.from(jpeg,'base64');
  const {width,height,format}=await sharp(buffer,{limitInputPixels:640000}).metadata();
  if(format!=='jpeg'||Math.min(width,height)<pilotMinDimension||Math.max(width,height)>pilotMaxDimension)
    return res.status(400).json({error:'invalid_frame'});
  const contents=[{role:'user',parts:[{inlineData:{mimeType:'image/jpeg',data:jpeg}},{text:capturePilotPrompt}]}];
  const generationConfig={candidateCount:1,maxOutputTokens:responseCap,responseMimeType:'application/json',responseJsonSchema:capturePilotSchema,
   thinkingConfig:{thinkingLevel:'LOW',includeThoughts:false}};
  const payload={contents,generationConfig};
  const key=env.VISION_BENCH_GEMINI_KEY;
  stage='count_tokens';
  const counted=await request(endpoint+':countTokens',{generateContentRequest:{model:'models/'+model,...payload}},key,8000,stage,stages);
  if(!Number.isSafeInteger(counted.totalTokens)||counted.totalTokens<1||counted.totalTokens>inputCap)
    return res.status(422).json({error:'input_budget',stages});
  // Reservation persists across instances, errors and tab reloads. The fixed
  // authorization ID is the owner-approved session, shared by both sides.
  stage='reservation';
  const reservation=await capturePilotReservationStore(admitted.database).reserve(admitted.authorizationId,side);
  if(reservation!=='reserved')return res.status(409).json({error:'side_already_reserved',stages:[...stages,{stage,result:'duplicate'}]});
  stages.push({stage,result:'reserved'});
  stage='generation';
  const start=Date.now();
  const result=await request(endpoint+':generateContent',payload,key,12000,stage,stages);
  const usage=result.usageMetadata||{};
  const tokens=Object.fromEntries(['promptTokenCount','candidatesTokenCount','thoughtsTokenCount','totalTokenCount']
    .filter(name=>Number.isSafeInteger(usage[name])).map(name=>[name,usage[name]]));
  const estimatedUsd=Number.isSafeInteger(tokens.promptTokenCount)&&Number.isSafeInteger(tokens.candidatesTokenCount)?
    (tokens.promptTokenCount*admitted.pricing.input+(tokens.candidatesTokenCount+(tokens.thoughtsTokenCount||0))*admitted.pricing.output)/1e6:null;
  return res.status(200).json({...parseCapturePilotResponse(result,width,height),stages,tokens,estimatedUsd,tier:usage.serviceTier||null,latencyMs:Date.now()-start});
 }catch{
  const error={frame:'invalid_frame',count_tokens:'token_count_failed',reservation:'reservation_unavailable',generation:'generation_failed'}[stage];
  return res.status(stage==='frame'?400:502).json({error,stage,stages,latencyMs:Date.now()-started});
 }
}
