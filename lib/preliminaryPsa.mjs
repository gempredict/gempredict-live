import { compactRegions, readCompactPhotoObservations } from './compactPhotoObservations.mjs';

export const preliminaryPsaBranch = 'feature/ai-assisted-grading-phase6b1';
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

export function preliminaryPsaForReport(analysis) {
 const saved=analysis?.preliminaryPsa;
 if (saved?.method!==psaMethod||saved.company!=='PSA') return null;
 if (!saved.range) return withhold(['photo_coverage','manual_inspection','inconsistent'].includes(saved.reason)?saved.reason:'inconsistent');
 const interpretation=evaluatePreliminaryPsa({range:saved.range,factors:saved.factors},analysis);
 if (!interpretation.range) return interpretation;
 const rows=readCompactPhotoObservations(analysis);
 return {...interpretation,findings:interpretation.factors.map(factor=>{
  const [,side,region,severity]=factorsPattern.exec(factor);
  return {side,severity,text:rows.find(row=>row.side===side&&row.region===region)?.text};
 }).filter(row=>row.text)};
}


export function gemMintCenteringConcern(side,ratio) {
 if (!Object.hasOwn(psaGemMintGuidance,side)||!Array.isArray(ratio)||ratio.length!==2||
     ratio.some(value=>!Number.isInteger(value)||value<0||value>100)||ratio[0]+ratio[1]!==100) return false;
 // Two percentage points are a conservative UI buffer for approximate guides,
 // not a published PSA tolerance or a validated measurement error bound.
 return Math.max(...ratio)>psaGemMintGuidance[side]+2;
}
