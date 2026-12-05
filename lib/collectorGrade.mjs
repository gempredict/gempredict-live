import {readCompactPhotoObservations} from './compactPhotoObservations.mjs';

export const collectorGradeBranch='feature/ai-grading-simplification-phase6c';
export const collectorGradeMethod='gemini-collector-screen-v4';
const areas=['centering','corners','edges','surface'];
const levels=['favorable','visible','significant','possible','limited'];
const sides=['front','back'];
const altered=/\b(?:trimmed|trimming|recolored|restored|restoration|counterfeit|altered|alteration|inauthentic)\b/i;
const serious=/\b(?:crease\w*|tear\w*|dent\w*|fray\w*|exposed (?:paper|cardstock)|foil lifting|delamination)\b/i;
const unsafe=/[\x00-\x1f\x7f]|https?:|data:|bearer\s|\bsk-[\w-]{16,}|\bAIza[\w-]{30,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|[$€£]|\b(?:profit|roi|guaranteed|probability|authentic(?:ated|ity verified))\b|\bPSA\s*\d/i;
const shortText=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!unsafe.test(value);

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

export function evaluateCollectorGrade(proposal,analysis){
 if(proposal===undefined)return null;
 const withheld=reason=>({method:collectorGradeMethod,range:null,reason});
 if(!proposal||typeof proposal!=='object'||Array.isArray(proposal)||
    Object.keys(proposal).some(key=>!['scope','summary','traits','next','range','concern'].includes(key))||
    !['overall','front','back','insufficient'].includes(proposal.scope)||
    !shortText(proposal.summary,180)||!shortText(proposal.next,150)||
    !Array.isArray(proposal.traits)||proposal.traits.length!==4||
    (proposal.concern!==undefined&&proposal.concern!=='authenticity'))
  return withheld('malformed_grading');
 const traits=new Map();
 for(const trait of proposal.traits){
  if(!trait||!areas.includes(trait.area)||traits.has(trait.area)||!levels.includes(trait.status)||
     !shortText(trait.text,125)||Object.keys(trait).length!==3)return withheld('malformed_grading');
  // Explicit no-damage clauses must not be promoted to significant damage.
  if(trait.status==='significant'&&!isAffirmativeDamage(trait.text)&&
     /\b(?:no|without|not|check|inspect|possible|suspected)\b/i.test(trait.text))return withheld('inconsistent');
  traits.set(trait.area,{area:trait.area,status:trait.status,text:trait.text.trim()});
 }
 const rows=readCompactPhotoObservations(analysis||{});
 const scoped=proposal.scope==='overall'?sides:proposal.scope==='insufficient'?[]:[proposal.scope];
 const base={method:collectorGradeMethod,scope:proposal.scope,summary:proposal.summary.trim(),next:proposal.next.trim(),
  traits:areas.map(area=>traits.get(area)),...(proposal.concern?{concern:proposal.concern}:{}),range:null};
 const reject=reason=>({...base,reason});
 const coverage=scoped.map(side=>usableAreas(rows,side));
 if(scoped.length&&coverage.some(set=>set.size===0))return withheld('photo_coverage');
 if(scoped.length===1&&sides.every(side=>usableAreas(rows,side).size>=3))return withheld('inconsistent');
 if(proposal.concern==='authenticity'||[proposal.summary,...base.traits.map(row=>row.text),...rows.map(row=>row.text.replace(/^[^:]*:/,''))]
    .some(text=>affirmative(text,altered,true)))return reject('authenticity');
 if(proposal.range===undefined)return reject('model_abstained');
 if(!Array.isArray(proposal.range)||proposal.range.length!==2||
    !proposal.range.every(grade=>Number.isInteger(grade)&&grade>=1&&grade<=10)||
    proposal.range[0]>=proposal.range[1]||proposal.range[1]-proposal.range[0]>4)return reject('malformed_grading');
 if(!scoped.length||coverage.some(set=>set.size<3||!set.has('surface'))||
    new Set(coverage.flatMap(set=>[...set])).size<3||
    base.traits.filter(row=>row.status==='limited').length>=2)return reject('photo_coverage');
 const evidence=rows.filter(row=>scoped.includes(row.side));
 if(evidence.some(row=>row.status==='apparent'&&traits.get(row.attribute)?.status==='favorable'&&
    isAffirmativeDamage(row.text.replace(/^[^:]*:/,''))))return withheld('inconsistent');
 if(scoped.some(side=>{
  const limits=analysis.gradingPhotoLimits?.[side]||analysis.imageLimitations||[];
  return limits.some(code=>['cropped','occluded','limited_resolution'].includes(code))||
   limits.includes('sleeve')&&(limits.includes('glare')||limits.includes('blur'));
 })||analysis.imageLimitations?.includes('limited_resolution'))return reject('photo_coverage');
 const severe=base.traits.some(row=>row.status==='significant')||
  evidence.some(row=>row.status==='apparent'&&isAffirmativeDamage(row.text.replace(/^[^:]*:/,'')));
 const meaningfulRisk=base.traits.some(row=>row.status!=='favorable')||
    evidence.some(row=>row.status!=='apparent');
 if(severe&&proposal.range[1]>=8||proposal.range[1]===10&&(meaningfulRisk||
    coverage.some(set=>set.size!==4)||analysis.imageLimitations?.length))return reject('inconsistent');
 return {...base,range:[...proposal.range]};
}

export function collectorGradeForReport(analysis){
 const saved=analysis?.preliminaryPsa;
 if(saved?.method!==collectorGradeMethod)return null;
 if(!saved.traits)return {method:collectorGradeMethod,range:null,reason:saved.reason};
 const {scope,summary,traits,next,concern,range}=saved;
 const assessed=evaluateCollectorGrade({scope,summary,traits,next,...(range?{range}:{}),...(concern?{concern}:{})},analysis);
 return assessed?.range||!saved.reason?assessed:{...assessed,reason:saved.reason};
}
