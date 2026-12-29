import {readFile} from 'node:fs/promises';
import {evaluatePreliminaryGrade} from '../engine.mjs';

const hash=/^[a-f0-9]{64}$/;
export function calibrationScore(manifest, packets=[]){
 const sources=manifest.professionalReferences;
 const candidates=new Map(packets.map(packet=>[packet.cardId,packet]));
 const usedIds=new Set();
 const usedPhotos=new Set();
 const outcomes=[];
 for(const source of sources){
  const packet=candidates.get(source.cardId);
  if(!source.cardId||usedIds.has(source.cardId)||source.grader!=='PSA'||source.split!=='holdout'||
    !Number.isInteger(source.grade)||source.grade<1||source.grade>10||!source.outcomeEvidenceRef||
    !source.independentReviewRef||!packet||packet.blindReviewConfirmed!==true)continue;
  const hashes=['front','back'].map(side=>source.primarySha256?.[side]);
  if(hashes[0]===hashes[1]||!['front','back'].every((side,index)=>
    hash.test(hashes[index])&&!usedPhotos.has(hashes[index])&&hashes[index]===packet.review?.primarySha256?.[side]))continue;
  usedIds.add(source.cardId);
  hashes.forEach(value=>usedPhotos.add(value));
  const result=evaluatePreliminaryGrade(packet);
  const [low,high]=result.range??[];
  outcomes.push({covered:result.range?source.grade>=low&&source.grade<=high:null,
   independentRangeAvailable:result.independent.range!==null});
 }
 const scored=outcomes.filter(row=>row.covered!==null);
 return {historicalEvidenceRecords:manifest.historicalEvidence.length,professionalReferences:sources.length,
  eligibleHoldoutCards:outcomes.length,experimentalScreenRanges:scored.length,
  eligibleIndependentRanges:outcomes.filter(row=>row.independentRangeAvailable).length,
  experimentalRangesContainingGrade:scored.length?scored.filter(row=>row.covered).length:null,
  calibrationStatus:scored.length?'descriptive_screen_counts_only':'insufficient_evidence'};
}

if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const manifest=JSON.parse(await readFile(new URL('./manifest.json',import.meta.url)));
 console.log(JSON.stringify(calibrationScore(manifest),null,2));
}
