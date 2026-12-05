import {collectorGradeForReport,collectorGradeMethod,isAffirmativeDamage} from './collectorGrade.mjs';
import { compactRegions, readCompactPhotoObservations } from './compactPhotoObservations.mjs';

export const preliminaryPsaBranch = 'feature/ai-assisted-grading-phase6b1';
export const tentativePsaBranch = 'feature/tentative-grading-phase6b3';
export const tentativePsaMethod = 'gemini-psa-screen-v3';
export const practicalPsaBranch = 'feature/practical-grading-eligibility-phase6b2';
export const practicalPsaMethod = 'gemini-psa-screen-v2';
export const psaMethod = 'gemini-psa-screen-v1';
export const psaGemMintGuidance = Object.freeze({front:55,back:75});
const sides = ['front','back'];
const regions = [...Object.keys(compactRegions),'surface'];
const limited = /\b(?:obscured|obscures|cannot assess|not assessable|out of focus|unclear|unreadable)\b/i;
const authenticity = /\b(?:alteration|altered|trimmed|trimming|recolored|restored|restoration|counterfeit|inauthentic|authenticity)\b/i;
const damage = /\b(?:whitening|wear|chipping|fraying|scuff\w*|scratches?|dent\w*|crease\w*|peeling|tear\w*|stain\w*|off[- ]center\w*)\b/i;
const material = /\b(?:dent\w*|crease\w*|tear\w*|peeling|stain\w*|crumpl\w*|severe|significant|major)\b/i;
const favorable = /^(?:no (?:obvious |visible |apparent )?|without )[^.;,]+[.!]?$/i;
const qualification = /\b(?:but|except|though|however|with)\b/i;
const uncertainty = /\b(?:possible|suspected|may be|could be)\b/i;
const evidenceText = row => row.text.slice(row.text.indexOf(':')+1).trim();
const negativeOnly = text => favorable.test(text)&&!qualification.test(text);
const key = row => row.side+'/'+row.region;
const factorsPattern = /^(front|back)\/([a-z_]+)\/(favorable|minor|moderate|material|uncertain)$/;
const withhold = reason => ({method:psaMethod,company:'PSA',range:null,reason});

export function evaluatePreliminaryPsa(proposal, analysis) {
 if (proposal==null) return null;
 if (typeof proposal!=='object'||Array.isArray(proposal)||Object.keys(proposal).some(k=>!['range','factors','concern'].includes(k))) return withhold('inconsistent');
 const rows = readCompactPhotoObservations(analysis||{});
 if (analysis.imageLimitations?.length||analysis.photoSideUncertain?.length||
     sides.some(side=>regions.some(region=>!rows.some(row=>row.side===side&&row.region===region&&row.status==='apparent')))||
     rows.some(row=>row.status!=='apparent'||limited.test(evidenceText(row))||uncertainty.test(evidenceText(row))))
  return withhold('photo_coverage');
 if (proposal.concern!==undefined||rows.some(row=>authenticity.test(evidenceText(row)))) return withhold('manual_inspection');

 const {range,factors} = proposal;
 if (!Array.isArray(range)||range.length!==2||!range.every(grade=>Number.isInteger(grade)&&grade>=1&&grade<=10)||
     range[0]>range[1]||range[1]-range[0]>3||range[0]===10||
     !Array.isArray(factors)||factors.length<4||factors.length>6) return withhold('inconsistent');
 const indexed = new Map();
 for (const factor of factors) {
  const match=typeof factor==='string'&&factor.length<70&&factorsPattern.exec(factor);
  if (!match) return withhold('inconsistent');
  const [,side,region,severity]=match, ref=side+'/'+region;
  const supporting=rows.filter(row=>key(row)===ref);
  if (indexed.has(ref)||supporting.length!==1||severity==='uncertain') return withhold('inconsistent');
  const text=evidenceText(supporting[0]);
  const defect=damage.test(text)&&!negativeOnly(text);
  if ((severity==='favorable')===defect||
      (severity!=='material'&&material.test(text)&&!negativeOnly(text))) return withhold('inconsistent');
  indexed.set(ref,{side,region,severity,text:supporting[0].text});
 }
 if (new Set([...indexed.values()].map(row=>compactRegions[row.region]?.[0]||'surface')).size!==4||
     !sides.every(side=>[...indexed.values()].some(row=>row.side===side))) return withhold('inconsistent');

 // Conservative product consistency checks. These are not PSA grade caps.
 const findings=rows.filter(row=>!negativeOnly(evidenceText(row)));
 if (findings.some(row=>material.test(evidenceText(row)))||
     [...indexed.values()].some(row=>row.severity==='material')) return withhold('manual_inspection');
 if (findings.some(row=>damage.test(evidenceText(row))&&(!indexed.has(key(row))||range[1]===10)))
  return withhold('inconsistent');
 return {method:psaMethod,company:'PSA',range:[...range],factors:[...factors]};
}

const practicalReasons = ['photo_coverage','photographic_limitations','authenticity','model_abstained',
 'malformed_grading','inconsistent','material_damage_conflict','insufficient_precision',
 'limitation_scope_unverified','tentative_damage_support_insufficient'];
const defect = /\b(?:exposed cardstock|rounding|rounded corners?|foil lifting|lifting foil|delamination)\b/i;
const serious = /\b(?:exposed cardstock|foil lifting|lifting foil|delamination)\b/i;
const sideHidden = /\b(?:hidden|obscur\w*|cannot (?:see|assess)|blocked|not (?:visible|assessable)|out of focus|unreadable|cannot rule out)\b/i;
const hasDamage = text=>!negativeOnly(text)&&(damage.test(text)||defect.test(text));
const hasMaterialDamage = text=>hasDamage(text)&&(material.test(text)||serious.test(text));
const attribute = row=>compactRegions[row.region]?.[0]||'surface';
const withholdPractical = reason=>({...withhold(reason),method:practicalPsaMethod});
const validRange = range=>Array.isArray(range)&&range.length===2&&range.every(grade=>Number.isInteger(grade)&&grade>=1&&grade<=10)&&range[0]<=range[1];

function hasAuthenticityConcern(text){
 return text.split(/[.;,]|\b(?:but|however)\b/i).some(clause=>authenticity.test(clause)&&
  !/^\s*(?:no\b|without\b|check\b|inspect\b|verify\b|look for\b)/i.test(clause));
}

function localizedLimitation(code,rows){
 const name=code==='glare'?/\b(?:glare|reflection)\b/i:/\b(?:perspective|angle)\b/i;
 return rows.some(row=>{
  const text=evidenceText(row);
  return row.status==='apparent'&&name.test(text)&&/\b(?:minor|slight|localized|small)\b/i.test(text)&&
   /\b(?:still visible|fully visible|remain\w* visible|outside the (?:card|inspection area)|does not obscure)\b/i.test(text);
 });
}

function reportedLocalized(code,analysis,rows){
 const affected=sides.filter(side=>analysis.gradingPhotoLimits?.[side]?.includes(code));
 return affected.length>0&&affected.every(side=>localizedLimitation(code,rows.filter(row=>row.side===side)));
}

const scopePattern = /^(front|back)\/(glare|perspective)\/(centering|corners|edges|surface)\/(slight|localized)\/(inspectable_nonmaterial|inspectable_uncertain)$/;

function limitationScopes(scopes,analysis,rows,reliable){
 if(!Array.isArray(scopes)||scopes.length>8)return null;
 const parsed=[];
 for(const entry of scopes){
  const match=typeof entry==='string'&&entry.length<=80&&scopePattern.exec(entry);
  if(!match)return null;
  const [,side,code,area,extent,impact]=match;
  if(parsed.some(row=>row.side===side&&row.code===code&&row.area===area)||
    !analysis.imageLimitations?.includes(code)||!analysis.gradingPhotoLimits?.[side]?.includes(code)||
    !rows.some(row=>row.side===side&&attribute(row)===area&&reliable(row)))return null;
  parsed.push({side,code,area,extent,impact});
 }
 const limitations=analysis.imageLimitations||[];
 if(limitations.some(code=>!parsed.some(row=>row.code===code))||
    sides.some(side=>(analysis.gradingPhotoLimits?.[side]||[]).some(code=>!parsed.some(row=>row.side===side&&row.code===code))))return null;
 return parsed;
}

export function evaluatePracticalPsa(proposal,analysis,revision=2){
 const v3=revision===3,method=v3?tentativePsaMethod:practicalPsaMethod;
 const reject=reason=>({...withholdPractical(reason),method});
 if(proposal===undefined)return null;
 if(!proposal||typeof proposal!=='object'||Array.isArray(proposal)||
  Object.keys(proposal).some(name=>!(name==='scopes'&&v3||['range','factors','concern'].includes(name))))return reject('malformed_grading');
 if(proposal.concern!==undefined){
  if(typeof proposal.concern!=='string'||!proposal.concern.trim()||proposal.concern.length>100||proposal.range!==undefined||proposal.factors!==undefined||proposal.scopes!==undefined)
   return reject('malformed_grading');
  return reject(proposal.concern==='authenticity'?'authenticity':proposal.concern==='photo_coverage'?'photo_coverage':'model_abstained');
 }
 const {range,factors}=proposal;
 if(!validRange(range)||!Array.isArray(factors)||factors.length<4||factors.length>6)return reject('malformed_grading');
 if(range[0]===range[1]||range[1]-range[0]>4)return reject('insufficient_precision');
 const rows=readCompactPhotoObservations(analysis);
 const reliable=row=>row.status==='apparent'&&!limited.test(evidenceText(row))&&
  !sideHidden.test(evidenceText(row).replace(/does not obscure/ig,''))&&!uncertainty.test(evidenceText(row));
 if(rows.some(row=>hasAuthenticityConcern(evidenceText(row))))return reject('authenticity');
 if(analysis.photoSideUncertain?.length||
    sides.some(side=>regions.some(region=>!rows.some(row=>row.side===side&&row.region===region&&reliable(row))))||
    rows.some(row=>row.status==='not_assessable'||sideHidden.test(evidenceText(row).replace(/does not obscure/ig,''))||
     (!reliable(row)&&(range[1]>=9||hasMaterialDamage(evidenceText(row))))))
  return reject('photo_coverage');
 const limitations=[...new Set(analysis.imageLimitations||[])];
 let scopes=[];
 if(v3){
  if(limitations.some(code=>range[1]>=9||!['glare','perspective'].includes(code)))return reject('photographic_limitations');
  scopes=limitationScopes(proposal.scopes===undefined?[]:proposal.scopes,analysis,rows,reliable);
  if(!scopes)return reject('limitation_scope_unverified');
 }else if(limitations.some(code=>range[1]>=9||!['glare','perspective'].includes(code)||!reportedLocalized(code,analysis,rows)))
  return reject('photographic_limitations');

 const indexed=new Map();
 for(const factor of factors){
  const match=typeof factor==='string'&&factor.length<70&&factorsPattern.exec(factor);
  if(!match)return reject('inconsistent');
  const [,side,region,severity]=match,ref=side+'/'+region;
  const supporting=rows.filter(row=>key(row)===ref&&reliable(row));
  if(indexed.has(ref)||!supporting.length||severity==='uncertain')return reject('inconsistent');
  const damaged=supporting.some(row=>hasDamage(evidenceText(row)));
  const significant=supporting.some(row=>hasMaterialDamage(evidenceText(row)));
  if((severity==='favorable')===damaged||(significant&&severity!=='material'))return reject('inconsistent');
  indexed.set(ref,{side,region,severity});
 }
 const principal=[...indexed.values()];
 if(new Set(principal.map(attribute)).size!==4||!sides.every(side=>principal.some(row=>row.side===side)))return reject('inconsistent');
 const materialRows=rows.filter(row=>reliable(row)&&hasMaterialDamage(evidenceText(row)));
 // Screening bands are GemPredict consistency policy, not official PSA deductions.
 if((materialRows.length||principal.some(row=>row.severity==='material'))&&range[1]>=8)
  return reject('material_damage_conflict');
 if(range[1]===10&&rows.some(row=>hasDamage(evidenceText(row))))return reject('inconsistent');
 const tentative=scopes.some(row=>row.impact==='inspectable_uncertain');
 if(tentative){
  // A low upper bound alone cannot justify the other end of the interval.
  // Require independently located visible physical damage across attributes,
  // including a principal reference, and affirmative coverage throughout.
  const physicalDamage=materialRows.filter(row=>attribute(row)!=='centering');
  const scopedDamage=physicalDamage.filter(row=>!scopes.some(scope=>scope.side===row.side&&scope.area===attribute(row)));
  if(range[1]>4||rows.some(row=>!reliable(row))||
     new Set(scopedDamage.map(attribute)).size<2||
     !scopedDamage.some(row=>indexed.get(key(row))?.severity==='material'))
   return reject('tentative_damage_support_insufficient');
 }
 return {method,company:'PSA',range:[...range],factors:[...factors],limitations,
  ...(v3?{level:tentative?'tentative':'preliminary',scopes:[...(proposal.scopes||[])]}:{})};
}

export function practicalPsaDiagnostic(proposal,result,analysis,revision=2){
 const proposedRange=validRange(proposal?.range)?[...proposal.range]:null;
 const proposalStatus=proposal===undefined?'missing':result?.reason==='malformed_grading'?'malformed':
  proposedRange?'proposed':'abstained';
 const rows=readCompactPhotoObservations(analysis);
 const scopes=revision===3&&Array.isArray(result?.scopes)?result.scopes:[];
 const limitations=Object.fromEntries(['glare','perspective','blur','cropped','occluded','sleeve','limited_resolution']
  .filter(code=>analysis.imageLimitations?.includes(code)).map(code=>{
   const matched=scopes.filter(scope=>scope.split('/')[1]===code);
   const classification=matched.length?matched.some(scope=>scope.endsWith('/inspectable_uncertain'))?
    'structured_inspectable_uncertain':'structured_nonmaterial':
    revision===2&&['glare','perspective'].includes(code)&&reportedLocalized(code,analysis,rows)?
    'localized_reported':'material_or_unresolved';
   return [code,classification];
  }));
 return {method:revision===3?tentativePsaMethod:practicalPsaMethod,proposalStatus,proposedRange,
  ...(revision===3?{assessmentLevel:result?.level||null,preliminaryEligible:result?.level==='preliminary',
   tentativeEligible:result?.level==='tentative',acceptedScopes:scopes}:{}),
  serverStatus:result?.range?'accepted':'withheld',serverRange:result?.range||null,
  reason:practicalReasons.includes(result?.reason)?result.reason:null,
  coverage:Object.fromEntries(sides.map(side=>[side,Object.fromEntries(['apparent','possible','not_assessable']
   .map(status=>[status,rows.filter(row=>row.side===side&&row.status===status).length]))])),limitations};
}

export function practicalDamageFindings(analysis){
 return readCompactPhotoObservations(analysis||{}).filter(row=>row.status==='apparent'&&hasMaterialDamage(evidenceText(row))&&
  (isAffirmativeDamage(evidenceText(row))||!(/\b(?:no|without|not|possible|check|inspect)\b/i.test(evidenceText(row)))));
}

export function preliminaryPsaForReport(analysis) {
 const saved=analysis?.preliminaryPsa;
 if(saved?.method===collectorGradeMethod)return collectorGradeForReport(analysis);
 if (![psaMethod,practicalPsaMethod,tentativePsaMethod].includes(saved?.method)||saved.company!=='PSA') return null;
 const v3=saved.method===tentativePsaMethod,practical=v3||saved.method===practicalPsaMethod;
 if (!saved.range) return practical?{...withholdPractical(practicalReasons.includes(saved.reason)?saved.reason:'inconsistent'),method:saved.method}:
  withhold(['photo_coverage','manual_inspection','inconsistent'].includes(saved.reason)?saved.reason:'inconsistent');
 const proposal={range:saved.range,factors:saved.factors,...(v3?{scopes:saved.scopes}:{})};
 const interpretation=practical?evaluatePracticalPsa(proposal,analysis,v3?3:2):evaluatePreliminaryPsa(proposal,analysis);
 if(v3&&interpretation.range&&interpretation.level!==saved.level)
  return {...withholdPractical('inconsistent'),method:tentativePsaMethod};
 if (!interpretation.range) return interpretation;
 const rows=readCompactPhotoObservations(analysis);
 const findings=interpretation.factors.flatMap(factor=>{
  const [,side,region,severity]=factorsPattern.exec(factor);
  return rows.filter(row=>row.side===side&&row.region===region&&(!practical||row.status==='apparent')&&
    (!practical||severity==='favorable'||hasDamage(evidenceText(row))))
   .map(row=>({...row,severity:practical&&hasMaterialDamage(evidenceText(row))?'material':severity}));
 });
 if(practical)for(const row of practicalDamageFindings(analysis))
  if(!findings.some(item=>item.side===row.side&&item.region===row.region&&item.text===row.text))findings.push({...row,severity:'material'});
 return {...interpretation,findings};
}

export function gemMintCenteringConcern(side,ratio) {
 if (!Object.hasOwn(psaGemMintGuidance,side)||!Array.isArray(ratio)||ratio.length!==2||
     ratio.some(value=>!Number.isInteger(value)||value<0||value>100)||ratio[0]+ratio[1]!==100) return false;
 // Two percentage points are a conservative UI buffer for approximate guides,
 // not a published PSA tolerance or a validated measurement error bound.
 return Math.max(...ratio)>psaGemMintGuidance[side]+2;
}
