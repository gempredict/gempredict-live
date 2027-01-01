import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const sha=/^[0-9a-f]{64}$/;
const grade=value=>Number.isInteger(value)&&value>=1&&value<=10;
export const strata=['raw:development','raw:holdout','slab:development','slab:holdout'];

function photoPair(record) {
 const {front,back}=record?.primarySha256??{};
 return sha.test(front)&&sha.test(back)&&front!==back?[front,back]:null;
}
function matchesPair(record,pair) {
 const hashes=photoPair(record);
 return hashes?.[0]===pair[0]&&hashes?.[1]===pair[1];
}
function gradesFrom(trial) {
 if (trial.withheld===true&&trial.grade==null&&trial.range==null) return {withheld:true};
 if (trial.withheld===true) return null;
 const range=trial.range??(grade(trial.grade)?[trial.grade,trial.grade]:null);
 if (!Array.isArray(range)||range.length!==2||!range.every(grade)||range[0]>range[1]||
     (trial.grade!=null&&(!grade(trial.grade)||trial.grade<range[0]||trial.grade>range[1]))) return null;
 return {range,point:trial.grade??null};
}
const region=/^(front|back)\/(corners|edges|surface)\/[a-z0-9_-]{1,32}$/;
const axes=['front_lr','front_tb','back_lr','back_tb'];
const withholdingClasses=new Set(['photo_coverage','photographic_limitations','inconsistent','authenticity','manual_inspection','malformed_grading','model_abstained']);
const ratio=value=>Number.isFinite(value)&&value>0&&value<100;

export function scoreGr6({blind=[],truth=[],trials=[]}={}) {
 const groups=Object.fromEntries(strata.map(key=>[key,{
  eligibleCards:0,withheld:0,withholdingReasons:{},numericalRanges:0,containsGrade:0,rangesTooHigh:0,rangesTooLow:0,
  pointGrades:0,exact:0,withinOne:0,overgraded:0,undergraded:0,psa10Calls:0,falsePsa10:0,
  centering:{pairs:0,absoluteError:0,withinFivePoints:0,missingPrediction:0},
  centeringByAxis:Object.fromEntries(axes.map(axis=>[axis,{pairs:0,absoluteError:0,signedError:0,missingPrediction:0}])),
  defects:{reviewed:0,truePositive:0,falsePositive:0,missed:0,trueNegative:0,unassessable:0},
 }]));
 const excluded=[];
 const duplicated=(values,value)=>values.filter(item=>item===value).length>1;
 const ids=blind.map(card=>card?.cardId);
 const physicalCards=blind.map(card=>card?.physicalCardId);
 const hashes=blind.flatMap(card=>photoPair(card)??[]);
 for (const card of blind) {
  const id=card?.cardId;
  const bucket=groups[card?.photoKind+':'+card?.split];
  const pair=photoPair(card);
  const refs=truth.filter(row=>row.cardId===id);
  const predictions=trials.filter(row=>row.cardId===id);
  const outcome=refs[0], trial=predictions[0];
  const estimate=trial&&gradesFrom(trial);
  let reason;
  if (card?.photoKind==='unverified') reason='photo_provenance_unverified';
  else if (!id||!bucket||!pair||!card.physicalCardId||!['pokemon','baseball'].includes(card.category)) reason='invalid_blind_record';
  else if (duplicated(ids,id)||duplicated(physicalCards,card.physicalCardId)||pair.some(hash=>duplicated(hashes,hash))) reason='duplicate_card_or_photo';
  else if (refs.length!==1||!grade(outcome.grade)||outcome.grader!=='PSA'||!outcome.outcomeEvidenceRef||
           outcome.verifiedOutcome!==true||!matchesPair(outcome,pair)) reason='professional_outcome_missing_or_unlinked';
  else if (predictions.length!==1||!matchesPair(trial,pair)||!trial.modelVersion||!trial.scanRef||
           trial.blindReviewConfirmed!==true||trial.lockedBeforeGradeReveal!==true) reason='blind_trial_missing_or_unlinked';
  else if (!estimate) reason='invalid_prediction';
  if (reason) {excluded.push({cardId:id??null,reason});continue;}
  bucket.eligibleCards++;
  if (estimate.withheld) {
   bucket.withheld++;
   const reason=withholdingClasses.has(trial.withholdingReason)?trial.withholdingReason:'other_or_unspecified';
   bucket.withholdingReasons[reason]=(bucket.withholdingReasons[reason]??0)+1;
  }
  else {
   const [low,high]=estimate.range;
   bucket.numericalRanges++;
   if (outcome.grade>=low&&outcome.grade<=high) bucket.containsGrade++;
   if (low>outcome.grade) bucket.rangesTooHigh++;
   if (high<outcome.grade) bucket.rangesTooLow++;
   if (estimate.point!==null) {
    bucket.pointGrades++;
    const delta=estimate.point-outcome.grade;
    if (delta===0) bucket.exact++;
    if (Math.abs(delta)<=1) bucket.withinOne++;
    if (delta>0) bucket.overgraded++;
    if (delta<0) bucket.undergraded++;
    if (estimate.point===10) {
     bucket.psa10Calls++;
     if (outcome.grade!==10) bucket.falsePsa10++;
    }
   }
  }
  if (!outcome.independentReviewRef) continue;
  for (const axis of axes) {
   const reference=outcome.centering?.[axis], observed=trial.centering?.[axis];
   if (!ratio(reference)) continue;
   const axisSummary=bucket.centeringByAxis[axis];
   if (!ratio(observed)) {bucket.centering.missingPrediction++;axisSummary.missingPrediction++;continue;}
   axisSummary.pairs++;
   axisSummary.absoluteError+=Math.abs(reference-observed);
   axisSummary.signedError+=observed-reference;
   const error=Math.abs(reference-observed);
   bucket.centering.pairs++;
   bucket.centering.absoluteError+=error;
   if (error<=5) bucket.centering.withinFivePoints++;
  }
  for (const [key,reference] of Object.entries(outcome.defects??{})) {
   if (!region.test(key)||!['present','clear'].includes(reference)) continue;
   const observed=trial.defects?.[key];
   bucket.defects.reviewed++;
   if (!['present','clear'].includes(observed)) bucket.defects.unassessable++;
   else if (reference==='present') bucket.defects[observed==='present'?'truePositive':'missed']++;
   else bucket.defects[observed==='present'?'falsePositive':'trueNegative']++;
  }
 }
 for (const bucket of Object.values(groups)) {
  const {absoluteError,pairs}=bucket.centering;
  bucket.centering.meanAbsoluteError=pairs?absoluteError/pairs:null;
  delete bucket.centering.absoluteError;
  for (const axis of Object.values(bucket.centeringByAxis)) {
   axis.meanAbsoluteError=axis.pairs?axis.absoluteError/axis.pairs:null;
   axis.meanSignedError=axis.pairs?axis.signedError/axis.pairs:null;
   delete axis.absoluteError;
   delete axis.signedError;
  }
  bucket.status=bucket.eligibleCards?'descriptive_only':'insufficient_evidence';
 }
 return {groups,excluded,unpairedHistoricalTrials:trials.filter(trial=>!blind.some(card=>card.cardId===trial.cardId)).length};
}

if (process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
 const [, ,blindPath,truthPath,trialsPath]=process.argv;
 if (!blindPath||!truthPath||!trialsPath) throw Error('Usage: node gr6.mjs blind.json truth.json trials.json');
 const [blind,truth,trials]=await Promise.all([blindPath,truthPath,trialsPath].map(async path=>JSON.parse(await readFile(path,'utf8'))));
 console.log(JSON.stringify(scoreGr6({blind,truth,trials}),null,2));
}
