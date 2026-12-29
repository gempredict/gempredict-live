import {geminiCapturePilotBranch} from './geminiCapturePilot.mjs';
import {readCompactPhotoObservations} from './compactPhotoObservations.mjs';

export const collectorGradeBranch='feature/ai-grading-simplification-phase6c';
export const marketValuationBranch='feature/market-valuation-phase7a';
export const guidedCaptureBranch='feature/guided-mobile-capture-checkpoint2';
export const isMarketValuationBranch=branch=>[marketValuationBranch,guidedCaptureBranch,geminiCapturePilotBranch].includes(branch);
export const isCollectorGradeBranch=branch=>branch===collectorGradeBranch||isMarketValuationBranch(branch);
export const collectorGradeMethod='gemini-collector-screen-v4';
const areas=['centering','corners','edges','surface'];
const levels=['favorable','visible','significant','possible','limited'];
const sides=['front','back'];
const altered=/\b(?:trimmed|trimming|recolored|restored|restoration|counterfeit|altered|alteration|inauthentic)\b/i;
const serious=/\b(?:crease\w*|tear\w*|dent\w*|fray\w*|exposed (?:paper|cardstock)|foil lifting|delamination)\b/i;
const unsafe=/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]|https?:|data:|bearer\s|\bsk-[\w-]{16,}|\bAIza[\w-]{30,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|[$€£]|\b(?:profit|roi|guaranteed|probability|authentic(?:ated|ity verified))\b|\bPSA\s*\d/i;
function presentationText(value,max,note,reason){
 const text=typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
 // Drop an overlong field as a unit so cutting at a length limit cannot
 // erase a later qualifier or turn an uncertain finding into an assertion.
 if(text&&text.length<=max)return text;
 note(reason);
 return null;
}

const label=value=>typeof value==='string'?value.trim().toLowerCase():null;

// Inspect affirmative clauses only. Negation, uncertainty and advice aren't
// affirmative defect reports, even if they name a defect.
function affirmative(text, pattern, allowUncertainty=false){
 return text.split(/[.;,]|\b(?:but|however|although|yet)\b/i).some(value=>{
  const clause=value.trim();
  return pattern.test(clause)&&
    !/\b(?:no|without|not|check|inspect|look for|verify)\b/i.test(clause)&&
    (allowUncertainty||!/\b(?:possible|possibly|may|might|could|suspected)\b/i.test(clause));
 });
}
export const isAffirmativeDamage=text=>affirmative(text,serious);

function usableAreas(rows,side){
 return new Set(rows.filter(row=>row.side===side&&row.status==='apparent'&&
  !/\b(?:unassessable|unreadable|obscured|hidden|out of focus|not visible|cannot assess)\b/i.test(row.text))
  .map(row=>row.attribute));
}

export function evaluateCollectorGrade(proposal,analysis,note=()=>{},qualifiedGemMint=false,recordCoverage,recordInconsistency){
 if(proposal===undefined)return null;
 const withheld=reason=>({method:collectorGradeMethod,range:null,reason});
 if(!proposal||typeof proposal!=='object'||Array.isArray(proposal))return withheld('grading_object_shape');
 const inconsistent=code=>{recordInconsistency?.(code);return withheld('inconsistent');};
 const scope=label(proposal.scope);
 if(!['overall','front','back','insufficient'].includes(scope))return withheld('scope_invalid');
 const concern=label(proposal.concern);
 if(proposal.concern!==undefined&&!['authenticity','photo_coverage','uncertainty'].includes(concern))return withheld('concern_invalid');
 if(Object.keys(proposal).some(key=>!['scope','summary','traits','next','range','concern'].includes(key)))
  note('unexpected_grading_fields');
 const rawTraits=Array.isArray(proposal.traits)?proposal.traits:[];
 if(rawTraits.length!==4)note('traits_format');
 const descriptions=[proposal.summary,...rawTraits.map(trait=>trait?.text)].filter(value=>typeof value==='string');
 if([...descriptions,proposal.next].some(value=>typeof value==='string'&&unsafe.test(value)))
  return withheld('unsafe_grading_text');
 const traits=new Map();
 for(const trait of rawTraits){
  const area=label(trait?.area),status=label(trait?.status);
  if(!areas.includes(area)){note('trait_area_invalid');continue;}
  if(!levels.includes(status)){note('trait_status_invalid');continue;}
  if(traits.has(area)){
   if(traits.get(area).status!==status)return withheld('trait_conflict');
   note('duplicate_trait');continue;
  }
  if(Object.keys(trait).some(key=>!['area','status','text'].includes(key)))note('unexpected_trait_fields');
  if(status==='significant'&&typeof trait.text==='string'&&!isAffirmativeDamage(trait.text)&&
     /\b(?:no|without|not|check|inspect|possible|suspected)\b/i.test(trait.text))return inconsistent('significant_trait_wording');
  const text=presentationText(trait.text,125,note,'trait_text_format');
  traits.set(area,{area,status,...(text?{text}:{})});
 }
 const rows=readCompactPhotoObservations(analysis||{});
 const scoped=scope==='overall'?sides:scope==='insufficient'?[]:[scope];
 const summary=presentationText(proposal.summary,180,note,'summary_format');
 const presented=new Set([summary,...[...traits.values()].map(trait=>trait.text)]);
 const presentationUncertainty=descriptions.some(text=>!presented.has(text.replace(/\s+/g,' ').trim())&&
  /\b(?:uncertain|possibly|possible|may be|might|suspected|obscured)\b/i.test(text));
 const base={method:collectorGradeMethod,scope,summary,
  ...(presentationUncertainty?{presentationUncertainty:true}:{}),
  next:presentationText(proposal.next,150,note,'next_format'),
  traits:areas.flatMap(area=>traits.has(area)?[traits.get(area)]:[]),
  ...(concern?{concern}:{}),range:null};
 const reject=reason=>({...base,reason});
 const coverage=scoped.map(side=>usableAreas(rows,side));
 const hasResolutionLimit=analysis.imageLimitations?.includes('limited_resolution')===true;
 const scopeLimits=scoped.map(side=>analysis.gradingPhotoLimits?.[side]||analysis.imageLimitations||[]);
 const blockedPhoto=limits=>limits.some(code=>['cropped','occluded','limited_resolution'].includes(code))||
   limits.includes('sleeve')&&(limits.includes('glare')||limits.includes('blur'));
 if(recordCoverage){
  const limitedTraits=base.traits.filter(row=>row.status==='limited').length;
  recordCoverage({
   rules:[
    ...(!scoped.length?['no_informative_scope']:[]),
    ...(coverage.some(set=>set.size===0)?['no_usable_observations_on_side']:[]),
    ...(coverage.some(set=>set.size<3)?['fewer_than_three_usable_attributes_on_side']:[]),
    ...(coverage.some(set=>!set.has('surface'))?['surface_not_usable_on_side']:[]),
    ...(new Set(coverage.flatMap(set=>[...set])).size<3?['fewer_than_three_usable_attributes_overall']:[]),
    ...(limitedTraits>=2?['multiple_limited_traits']:[]),
    ...(hasResolutionLimit?['limited_resolution']:[]),
    ...(scopeLimits.some(limits=>limits.includes('cropped'))?['cropped']:[]),
    ...(scopeLimits.some(limits=>limits.includes('occluded'))?['occluded']:[]),
    ...(scopeLimits.some(limits=>limits.includes('sleeve')&&(limits.includes('glare')||limits.includes('blur')))?['sleeve_with_glare_or_blur']:[]),
   ],
   sides:scoped.map((side,index)=>({side,usableAttributes:areas.filter(area=>coverage[index].has(area)),
    centering:coverage[index].has('centering')?'usable':rows.find(row=>row.side===side&&row.attribute==='centering')?.status??'missing',
    limitations:scopeLimits[index].filter(code=>['cropped','occluded','limited_resolution','sleeve','glare','blur','perspective'].includes(code))})),
   limitedTraits,
  });
 }
 if(scoped.length&&coverage.some(set=>set.size===0))return withheld('photo_coverage');
 if(scoped.length===1&&sides.every(side=>usableAreas(rows,side).size>=3))return inconsistent('side_scope_conflict');
 if(concern==='authenticity'||[...descriptions,...rows.map(row=>row.text.replace(/^[^:]*:/,''))]
    .some(text=>affirmative(text,altered,true)))return reject('authenticity');
 if(!scoped.length||concern==='photo_coverage')return reject('photo_coverage');
 if(concern==='uncertainty')return reject('model_abstained');
 if(proposal.range===undefined)return reject('model_abstained');
 if(!Array.isArray(proposal.range)||proposal.range.length!==2||
    !proposal.range.every(grade=>Number.isInteger(grade)&&grade>=1&&grade<=10)||
    proposal.range[0]>=proposal.range[1]||proposal.range[1]-proposal.range[0]>4)return reject('range_invalid');
 if(!scoped.length||coverage.some(set=>set.size<3||!set.has('surface'))||
    new Set(coverage.flatMap(set=>[...set])).size<3||
    base.traits.filter(row=>row.status==='limited').length>=2)return reject('photo_coverage');
 const evidence=rows.filter(row=>scoped.includes(row.side));
 if(evidence.some(row=>row.status==='apparent'&&traits.get(row.attribute)?.status==='favorable'&&
    isAffirmativeDamage(row.text.replace(/^[^:]*:/,''))))return inconsistent('favorable_trait_damage_conflict');
 if(scopeLimits.some(blockedPhoto)||hasResolutionLimit)return reject('photo_coverage');
 const severe=base.traits.some(row=>row.status==='significant')||descriptions.some(isAffirmativeDamage)||
  evidence.some(row=>row.status==='apparent'&&isAffirmativeDamage(row.text.replace(/^[^:]*:/,'')));
 const photoLimits=analysis.imageLimitations||[];
 const gemMintConflict=/\b(?:whitening|chipping|scratches?|scuff\w*|stain\w*|off[- ]center\w*)\b/i;
 const qualifiedPhoto=qualifiedGemMint&&scoped.length===2&&photoLimits.length>0&&
  photoLimits.every(code=>['glare','perspective'].includes(code))&&
  !evidence.some(row=>affirmative(row.text.replace(/^[^:]*:/,''),gemMintConflict,true)||
   affirmative(row.text.replace(/^[^:]*:/,''),/\b(?:obscur\w*|hidden|blurred|concealed|cannot assess|not visible)\b/i,true));
 const meaningfulRisk=presentationUncertainty||base.traits.length!==areas.length||base.traits.some(row=>row.status!=='favorable')||
    evidence.some(row=>row.status!=='apparent');
 if(severe&&proposal.range[1]>=8||proposal.range[1]===10&&(meaningfulRisk||
    coverage.some(set=>set.size!==4)||photoLimits.length&&!qualifiedPhoto))return reject('inconsistent');
 return {...base,range:[...proposal.range],...(proposal.range[1]===10&&qualifiedPhoto?{conditionalGemMint:true}:{})};
}

export function collectorGradeForReport(analysis){
 const saved=analysis?.preliminaryPsa;
 if(saved?.method!==collectorGradeMethod)return null;
 if(!saved.traits)return {method:collectorGradeMethod,range:null,reason:saved.reason};
 const {scope,summary,traits,next,concern,range}=saved;
 const assessed=evaluateCollectorGrade({scope,summary,traits,next,...(range?{range}:{}),...(concern?{concern}:{})},analysis,undefined,saved.conditionalGemMint===true);
 const preserved=saved.presentationUncertainty===true?{...assessed,presentationUncertainty:true}:assessed;
 return assessed?.range||!saved.reason?preserved:{...preserved,reason:saved.reason};
}
