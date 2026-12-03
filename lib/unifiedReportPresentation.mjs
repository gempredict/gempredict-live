import {compactRegions} from './compactPhotoObservations.mjs';
import {collectorConditions} from './collectorPresentation.mjs';
// Presentation only. Takes an already protected report; never grants evidence trust.
const categoryNames={pokemon:'Pokémon',sports:'Sports card',mtg:'Magic: The Gathering',yugioh:'Yu-Gi-Oh!',dragonball:'Dragon Ball',onepiece:'One Piece',tcg:'Trading card'};
const text=v=>typeof v==='string'&&v.trim()?v.trim().slice(0,180):typeof v==='number'&&Number.isFinite(v)?String(v):null;
export function unifiedReportPresentation(report={}){
 const identity=report.identityV2||{},card=report.canonicalCard||{};
 const selected=categoryNames[report.cardType]?report.cardType:null;
 const category=categoryNames[identity.category]?identity.category:selected;
 const conflict=!!selected&&!!category&&selected!==category;
 // Sport/team metadata is deliberately not copied into a Pokémon identity panel.
 const fields=[['Set / product',text(card.brandSet)||text(identity.set)],['Collector number',text(card.cardNumber)||text(identity.collectorNumber)],['Release year',text(card.year)||text(identity.year)],['Language',text(card.language)||text(identity.language)],['Rarity',report.sourceCatalogEvidence?.rarity?.proposalStatus==='conflict'?'Unresolved — conflicting rarity evidence':identity.category==='pokemon'&&report.identityVerification?.catalog?.source==='tcgdex'&&report.rarityVerification?.verified===true?text(card.rarity):(text(card.rarity)||text(identity.rarity))?'Proposed: '+(text(card.rarity)||text(identity.rarity))+' — unverified':null],['Printing / parallel',(text(card.parallel)||text(identity.parallel))?'Proposed: '+(text(card.parallel)||text(identity.parallel))+' — unverified':null]];
 const supported=category==='pokemon'&&identity.category==='pokemon'&&report.identityVerification?.catalog?.source==='tcgdex'&&!conflict&&!report.userIdentityConflicts?.length&&(report.coreCatalogIdentity?.supported===true||report.pokemonIdentityStatus?.catalogVerified===true);
 const count=report.marketData?.count;
 return {category:conflict?'Category needs review':categoryNames[category]||'Category unresolved',categoryConflict:conflict,fields:fields.map(([label,value])=>({label,value:value||'Unresolved'})),identityLabel:conflict||report.imageAnalysis?.identityReadingsIncomplete?'Identity needs review':supported?'Core catalog support':'Identification proposal',
  discovery:{status:report.marketData?.success===true?'Active listings only':report.marketData?'Discovery unavailable':'Not requested',returnedCount:Number.isInteger(count)&&count>=0?count:null},
  // No qualified bridge is installed. Unknown counts/history are not zero sales.
  sales:['Raw','PSA 8','PSA 9','PSA 10'].map(group=>({group,status:'Not available',sample:'No qualified feed connected',amount:null})),
  financialStatus:'Withheld',printingStatus:'Exact printing is not independently verified. Listing candidates cannot establish comparable value.'};
}

// Presentation only: complete identifiers and original evidence are never rewritten.
export function reportHero(report={}){
 const c=report.canonicalCard||{},i=report.identityV2||{};
 const subject=text(c.subject)||text(i.subject),number=text(c.cardNumber)||text(i.collectorNumber);
 return {title:subject?subject+(number?' #'+number:''):text(report.cardTitle)||'Card identity unresolved',subtitle:[text(c.year)||text(i.year),text(c.brandSet)||text(i.set)].filter(Boolean).join(' · ')||'Year / set unresolved',printing:text(c.parallel)||text(i.parallel)||null};
}
const stable=value=>value&&typeof value==='object'?Array.isArray(value)?value.map(stable):Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):typeof value==='string'?value.trim().replace(/\s+/g,' '):value;
export function distinctConditionRows(rows=[]){
 const seen=new Set();return rows.filter(row=>{const key=JSON.stringify(stable(row));if(seen.has(key))return false;seen.add(key);return true;});
}
// Collector copy over already validated findings. Never alters certainty or evidence.
function collectorFindingText(o){
 if(o.certainty==='unassessable')return o.observationStatus==='tentative_visible_area_observation'?'No obvious defect reported in visible regions (tentative).':'Unable to assess reliably.';
 if(o.code==='no_defect_observed')return 'No visible defect in inspected regions.';
 return (o.certainty==='suspected'?'Suspected ':'Visible ')+String(o.code||'condition finding').replace(/_/g,' ')+'.';
}
export function conditionSnapshot(overview=[]){
 return overview.map(a=>{
  const observations=distinctConditionRows(a.observations||[]),groups=new Map();
  for(const o of observations){const {region,...facts}=o;const key=JSON.stringify(stable(facts));const g=groups.get(key)||{...o,collectorText:collectorFindingText(o),locations:[]};if(o.region)g.locations.push(o.region);groups.set(key,g);}
  const values=[...groups.values()];
  const rank=side=>values.some(o=>o.side===side&&(o.certainty!=='unassessable'||o.observationStatus==='tentative_visible_area_observation'))?0:values.some(o=>o.side===side)?1:2;
  const brief=['front','back'].sort((a,b)=>rank(a)-rank(b)).flatMap(side=>{
   const rows=values.filter(o=>o.side===side);if(!rows.length)return a.providedSides?.includes(side)&&!values.some(o=>!o.side&&o.reportedSide===side)?[(side==='front'?'Front':'Back')+' '+(a.name||a.key||'condition').toLowerCase()+': not assessed.']:[];
   const clean=rows.filter(o=>o.code==='no_defect_observed'&&o.certainty==='confirmed'),tentative=rows.some(o=>o.observationStatus==='tentative_visible_area_observation');
   const damage=[...new Set(rows.filter(o=>o.code!=='no_defect_observed'&&o.certainty!=='unassessable').map(o=>(o.certainty==='suspected'?'suspected ':'visible ')+o.code.replace(/_/g,' ')))];
   const damageRegions=rows.filter(o=>o.code!=='no_defect_observed'&&o.certainty!=='unassessable').reduce((n,o)=>n+o.locations.length,0);
   const phrases=damage.map(v=>v+(damage.length===1&&damageRegions>1?' ('+damageRegions+' regions)':''));
   if(clean.length){const count=clean.reduce((n,o)=>n+o.locations.length,0);phrases.push('no visible defect in inspected regions'+(count>1?' ('+count+' regions)':''));}
   if(tentative)phrases.push('no obvious defect reported (tentative)');
   if(rows.some(o=>o.certainty==='unassessable'&&o.observationStatus!=='tentative_visible_area_observation'))phrases.push(phrases.length?'other regions unassessable':'unable to assess reliably');
   return [(side==='front'?'Front':'Back')+' '+(a.name||a.key||'condition').toLowerCase()+': '+phrases.join('; ')+'.'];
  });
  const unknown=values.filter(o=>!o.side);
  for(const side of [...new Set(unknown.map(o=>o.reportedSide||null))])brief.push(side?'Reported '+side+' (side unverified): unable to assess reliably.':'Photo side unknown: unable to assess reliably.');
  return {...a,observations,groups:values,brief:brief.join(' ')||'No supported observation available.'};
 });
}

// Compact Gemini observations carry a certainty label and prose, not a
// structured defect verdict. Only explicitly worded findings get a label.
export function compactFindingLabel(row) {
 if(row.status==='not_assessable')return 'Not assessable';
 if(row.status==='possible')return 'Possible defect or limitation';
 const text=String(row.text||'');
 const finding=text.slice(text.indexOf(':')+1).trim();
 if(/^(?:no (?:obvious |visible |apparent )?(?:defects?|damage|wear|whitening|chipping|scratches?|creases?|dents?)\b|(?:appears |looks )clean\b)/i.test(finding)&&
    !/\b(?:but|except|however|although|possible|suspected)\b/i.test(finding))return 'No obvious defect';
 if(/\b(?:possible|suspected|may be|could be)\b/i.test(finding))return 'Possible defect or limitation';
 if(!/\b(?:no|not|without|glare|reflection|sleeve|holder|artwork|ink|printing|unclear)\b/i.test(finding)&&
    /\b(?:damage|wear|whitening|chipping|scratch(?:es|ed)?|crease[ds]?|dents?|fraying|off[- ]center(?:ed)?)\b/i.test(finding))return 'Reported visible defect';
 return 'Photo observation';
}


const implications={
 centering:'An uneven border can work against a higher grade. Check the card design and use a straight-on view before judging alignment.',
 corners:'Whitening, wear or deformation can work against a higher grade. Inspect the affected corners under even light.',
 edges:'Whitening or chipping can work against a higher grade. Check the full edge under even light.',
 surface:'Scratches, dents or creases can work against a higher grade. Tilt the card under diffuse light to check for marks.',
};
const sides=['front','back'];
const attributes=['centering','corners','edges','surface'];

function visibleSignals(regional,compact) {
 const labels=compact.map(compactFindingLabel);
 return {
  positive:labels.includes('No obvious defect')||regional.some(row=>row.code==='no_defect_observed'&&
   (row.certainty==='confirmed'||row.observationStatus==='tentative_visible_area_observation')),
  visible:labels.includes('Reported visible defect')||regional.some(row=>row.code!=='no_defect_observed'&&row.certainty==='confirmed'),
  possible:labels.includes('Possible defect or limitation')||regional.some(row=>row.code!=='no_defect_observed'&&row.certainty==='suspected'),
  limited:labels.includes('Not assessable')||regional.some(row=>row.certainty==='unassessable'),
  neutral:labels.includes('Photo observation'),
 };
}

function sideAssessment(analysis,attribute,side) {
 const presented=Array.isArray(analysis.inspectedSides)?analysis.inspectedSides.includes(side):null;
 const uncertain=analysis.photoSideUncertain?.includes(side);
 const compact=presented&&!uncertain?(analysis.compactPhotoObservations||[]).filter(row=>row.side===side&&row.attribute===attribute):[];
 const regional=presented&&!uncertain?(analysis.conditionAssessments?.[attribute]?.observations||[]).filter(row=>row.side===side):[];
 const result=visibleSignals(regional,compact);
 const evidence=result.positive||result.visible||result.possible||result.neutral;
 const expected=attribute==='surface'?['surface']:Object.keys(compactRegions).filter(key=>compactRegions[key][0]===attribute);
 const complete=expected.every(region=>compact.some(row=>row.region===region&&row.status!=='not_assessable'));
 const phrases=[];
 if(result.visible){
  const reported=regional.find(row=>row.certainty==='confirmed'&&row.code!=='no_defect_observed')?.code?.replace(/_/g,' ');
  const cues=/\b(whitening|chipping|scratches?|creases?|dents?|fraying|off[- ]center(?:ed)?)\b/i;
  const compactCue=compact.find(row=>compactFindingLabel(row)==='Reported visible defect')?.text.match(cues)?.[1]?.toLowerCase();
  phrases.push('Visible defect reported'+(reported||compactCue?' — '+(reported||compactCue):''));
 }
 if(result.possible)phrases.push('Possible defect or limitation');
 if(result.positive)phrases.push('No obvious defect in some inspected areas');
 const descriptive=compact.find(row=>compactFindingLabel(row)==='Photo observation');
 if(descriptive&&!result.visible&&!result.possible)phrases.push(descriptive.text);
 if(uncertain)phrases.push('Photo side uncertain');
 else if(presented===false)phrases.push('Not assessable — photo unavailable');
 else if(!evidence)phrases.push('Not assessable');
 else if(result.limited||!complete)phrases.push('Coverage limited');
 return {...result,evidence,allPositive:complete&&compact.every(row=>compactFindingLabel(row)==='No obvious defect'),
  needsInspection:!evidence||result.limited||!complete,summary:phrases.join(' · ')};
}

export function collectorGradingAssessment(analysis) {
 if(!analysis)return {heading:'Start with a Full Analysis',next:'Add front and back photos to assess condition before considering grading.'};
 const overview=conditionSnapshot(collectorConditions(analysis));
 const rows=attributes.map(attribute=>{
  const detail=overview.find(row=>row.key===attribute);
  const front=sideAssessment(analysis,attribute,'front'),back=sideAssessment(analysis,attribute,'back');
  const concern=front.visible||back.visible||front.possible||back.possible;
  const implication=concern?implications[attribute]:attribute==='centering'?
   'Use a straight-on view to check alignment against the card design.':null;
  return {...detail,front,back,implication};
 });
 const coverage=side=>rows.filter(row=>row[side].evidence).length;
 const positive=side=>rows.filter(row=>row[side].positive).length;
 const visible=rows.filter(row=>row.front.visible||row.back.visible).map(row=>row.key);
 const possible=rows.filter(row=>row.front.possible||row.back.possible).map(row=>row.key);
 const photoLimited=analysis.photoSideUncertain?.length>0||analysis.imageLimitations?.length>0;
 const needsRetake=sides.filter(side=>rows.some(row=>row[side].needsInspection));
 const insufficient=coverage('front')===0||coverage('back')<=1;
 const promising=!photoLimited&&!needsRetake.length&&!visible.length&&!possible.length&&rows.every(row=>sides.every(side=>row[side].allPositive));
 const heading=visible.length?'Visible condition concerns':insufficient?'Insufficient photographic evidence':
  promising?'Promising visible condition':'Further inspection needed';
 const highlights=[
  ...sides.filter(side=>positive(side)>0).map(side=>(side==='front'?'Front':'Back')+' looks favorable in some inspected areas.'),
  ...(visible.length?['Visible concerns: '+visible.join(', ')+'.']:[]),
  ...(possible.length?['Check possible issues in '+possible.join(', ')+'.']:[]),
 ];
 const review=needsRetake.length===1?'the '+needsRetake[0]:'both sides';
 const next=needsRetake.length||photoLimited?
  'Inspect '+review+' in hand and retake limited views with the full card in focus. Avoid glare from sleeves or holders.':
  'Inspect the card in hand under angled light before deciding whether to submit.';
 return {heading,highlights,next,rows};
}
