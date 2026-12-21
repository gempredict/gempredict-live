import {pilotCorners} from './geminiCapturePilot.mjs';

// Match the successful standalone point trial's full-image [y,x] convention.
export const capturePilotPrompt = 'Inspect this photograph for one physical trading card. Return one JSON object with points_yx: exactly four points on the outer physical corners, in clockwise order, each [y,x] normalized to 0–1000 over the full image. Locate the perimeter of the card itself, including where straight edges meet at rounded corners. Exclude printed borders, artwork, shadows and nearby objects. Return points_yx:null when no card is present or when any physical corner is clipped, obscured or uncertain. Return JSON only.';

export const capturePilotSchema = {
  type:'object', required:['points_yx'], additionalProperties:false,
  properties:{points_yx:{anyOf:[{type:'null'},{type:'array',minItems:4,maxItems:4,
    items:{type:'array',minItems:2,maxItems:2,items:{type:'number',minimum:0,maximum:1000}}}]}},
};

export function parseCapturePilotResponse(result,width,height){
  const candidate=result?.candidates?.[0];
  if(result?.candidates?.length!==1||candidate.finishReason!=='STOP')
    return {points:null,error:'generation_incomplete'};
  const parts=candidate.content?.parts;
  let body;
  try{
    if(!Array.isArray(parts))throw Error();
    body=JSON.parse(parts.filter(p=>!p.thought).map(p=>p.text).join(''));
  }catch{return {points:null,error:'malformed_json'};}
  if(body&&typeof body==='object'&&!Array.isArray(body)&&body.points_yx===null)
    return {points:null,error:'corners_unavailable'};
  if(!body||typeof body!=='object'||Array.isArray(body)||!pilotCorners(body.points_yx,width,height))
    return {points:null,error:'invalid_coordinates'};
  return {points:body.points_yx};
}
