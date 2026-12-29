// Offline GR5 prototype. This module is deliberately outside app and API paths.
import {collectorGradeForReport} from '../../lib/collectorGrade.mjs';
import {reviewHybridCentering} from '../../lib/hybridCenteringGeometry.mjs';
import {assessImpact} from '../grading-impact/impact.mjs';

const sides=['front','back'];
const axes=['horizontal','vertical'];
const references={front:55,back:75};
const physicalCaps={1:9,2:8,3:6,4:4};
const hashPattern=/^[a-f0-9]{64}$/;
const validRatio=pair=>Array.isArray(pair)&&pair.length===2&&
 pair.every(value=>Number.isInteger(value)&&value>0&&value<100)&&pair[0]+pair[1]===100;

function linkedCentering(rows,review,side){
 const matches=Array.isArray(rows)?rows.filter(row=>row?.side===side):[];
 const reading=matches.length===1?matches[0]:null;
 const hash=review.primarySha256?.[side];
 if(typeof hash!=='string'||!hashPattern.test(hash)||reading?.preparedSha256!==hash)
  return {reason:'primary_photo_link_unverified'};
 if(reading.reference!=='continuous_printed_border')return {reason:'comparable_reference_unavailable'};
 const manual=review.manualCentering?.[side];
 if(manual!==undefined){
  if(manual?.reviewed!==true||manual.preparedSha256!==hash||
   !Array.isArray(reading.transform)||reading.transform.length!==9||!reading.transform.every(Number.isFinite))
   return {reason:'manual_reference_unverified'};
  const horizontal=reviewHybridCentering(reading,manual.horizontal,'horizontal');
  const vertical=reviewHybridCentering(reading,manual.vertical,'vertical');
  return horizontal&&vertical?{method:'manually_reviewed',horizontal,vertical}:{reason:'manual_reference_unverified'};
 }
 if(reading.status!=='automatic'||!axes.every(axis=>validRatio(reading[axis])))
  return {reason:'automatic_centering_unavailable'};
 return {method:'automatic',horizontal:reading.horizontal,vertical:reading.vertical};
}

export function evaluatePreliminaryGrade({analysis,review}={}){
 const blockers=[];
 const limits=[];
 const cautions=[];
 const independent={range:null,experimentalCeiling:null,status:'withheld'};
 const result={version:2,method:'gr51-experimental',range:null,status:'withheld',blockers,limits,cautions,attributes:[],independent};
 const proposal=analysis?.preliminaryPsa;
 if(analysis?.observationEvidenceIncomplete)blockers.push({code:'incomplete_condition_observations'});
 const existing=proposal?.range&&!proposal.reason?collectorGradeForReport(analysis):null;
 if(proposal!=null&&(!existing?.range||existing.scope!=='overall'))blockers.push({code:'existing_grade_safeguard',
  reason:proposal?.reason??existing?.reason??'eligible_overall_range_unavailable'});
 // Independent review must explicitly account for photo quality and authenticity.
 // Preserve the recorded product gates even when there is no model range.
 if(!sides.every(side=>analysis?.inspectedSides?.includes(side))||analysis?.photoSideUncertain?.length||
    analysis?.imageLimitations?.length||analysis?.visualSafetyFlags?.imageQualityLimited||
    Object.values(analysis?.gradingPhotoLimits??{}).some(codes=>codes?.length))
  blockers.push({code:'independent_photo_evidence_limited'});
 if(analysis?.visualSafetyFlags?.unverifiedStructuralRisk)
  blockers.push({code:'unresolved_structural_risk'});
 if(review?.authenticityReview!=='no_concerns'||review?.contradictionReview!=='no_concerns')
  blockers.push({code:'safety_review_missing_or_unresolved'});
 if(!review||!Array.isArray(review.observations)||!review.coverage){
  blockers.push({code:'independent_condition_review_missing'});
  return result;
 }
 const centering={};
 for(const side of sides){
  const evidence=linkedCentering(analysis?.hybridCentering,review,side);
  if(evidence.reason)blockers.push({code:evidence.reason,side,area:'centering'});
  else centering[side]=evidence;
 }
 let impact;
 try{impact=assessImpact({observations:review.observations,coverage:review.coverage,centering});}
 catch{blockers.push({code:'invalid_condition_review'});return result;}
 result.attributes=impact.attributes;
 result.cumulative=impact.cumulative;
 for(const {side,area,coverage} of impact.attributes){
  if(coverage!=='reviewed')blockers.push({code:'review_coverage_incomplete',side,area});
 }
 if(impact.cumulative.unlinkedObservations)blockers.push({code:'unlinked_defect_evidence'});
 for(const mark of impact.marks){
  const detail={markId:mark.id,side:mark.side,area:mark.area,location:mark.location,kind:mark.kind};
  if(mark.disposition!=='supported'){
   blockers.push({code:mark.disposition,...detail});
   continue;
  }
  if(mark.kind==='physical_damage')
   limits.push({code:'physical_defect',...detail,severity:mark.severity,experimentalCap:physicalCaps[mark.severity]});
  else if(mark.severity>=2)
   limits.push({code:'visible_manufacturing_imperfection',...detail,severity:mark.severity,experimentalCap:9});
  else cautions.push({code:'slight_manufacturing_imperfection',...detail});
 }
 const physical=impact.marks.filter(mark=>mark.disposition==='supported'&&mark.kind==='physical_damage');
 if(physical.length>=3||new Set(physical.map(mark=>mark.area)).size>=2)
  limits.push({code:'cumulative_physical_damage',markIds:physical.map(mark=>mark.id),experimentalCap:8});
 const manufacturing=impact.marks.filter(mark=>mark.disposition==='supported'&&mark.kind==='manufacturing');
 if(manufacturing.length>=2)
  limits.push({code:'cumulative_manufacturing_imperfections',markIds:manufacturing.map(mark=>mark.id),experimentalCap:9});

 for(const side of sides){
  if(!centering[side])continue;
  for(const axis of axes){
   const ratio=centering[side][axis];
   const delta=Math.max(...ratio)-references[side];
   if(delta>=2)limits.push({code:'outside_gem_mint_centering_reference',side,area:'centering',axis,ratio,experimentalCap:9});
   else if(delta>=-1)cautions.push({code:'near_gem_mint_centering_reference',side,axis,ratio});
  }
 }
 if(blockers.length)return result;
 const experimentalCeiling=Math.min(10,...limits.map(limit=>limit.experimentalCap));
 const borderline=cautions.some(item=>item.code==='near_gem_mint_centering_reference');
 const independentConflict=existing?.range&&experimentalCeiling<=existing.range[0];
 independent.experimentalCeiling=borderline&&experimentalCeiling===10||independentConflict?null:experimentalCeiling;
 independent.status=independentConflict?'conflicting_evidence':'no_validated_lower_bound';
 if(!existing?.range){
  blockers.push({code:'independent_grade_range_uncalibrated'});
  return result;
 }
 const [low,high]=existing.range;
 result.eligibleSourceRange=[low,high];
 if(existing.conditionalGemMint)cautions.push({code:'existing_conditional_gem_mint_requires_in_hand_review'});
 const capped=Math.min(high,experimentalCeiling);
 if(capped===10&&borderline){
  blockers.push({code:'borderline_centering_needs_confirmation'});
  return result;
 }
 // Do not invent a lower bound, one-point grade or replacement range when
 // the independent screen and the eligible model interval disagree.
 if(capped<=low){
  blockers.push({code:'experimental_cap_conflicts_with_eligible_range'});
  return result;
 }
 result.range=[low,capped];
 result.status=capped===10?'potential_gem_mint':'screened_9_or_lower';
 return result;
}
