// Offline GR4 research only. No imports from the application or grading paths.
const areas=['centering','corners','edges','surface'];
const sides=['front','back'];
const kinds=['manufacturing','suspected_residue','physical_damage','uncertain'];
const locations=['top_left','top','top_right','left','center','right','bottom_left','bottom','bottom_right'];
const extents=['point','localized','extended','unknown'];
const visibility=['visible','possible','unassessable'];
const confidence=['low','medium','high','unknown'];
const coverageStates=['reviewed','partial','unassessable'];

function validFinding(row) {
 return row&&sides.includes(row.side)&&areas.includes(row.area)&&row.area!=='centering'&&
  kinds.includes(row.kind)&&locations.includes(row.location)&&extents.includes(row.extent)&&
  visibility.includes(row.visibility)&&confidence.includes(row.confidence)&&
  (row.severity===null||row.visibility==='visible'&&Number.isInteger(row.severity)&&row.severity>=1&&row.severity<=4)&&
  typeof row.view==='string'&&/^[\w-]{1,48}$/.test(row.view)&&
  (row.markId===null||typeof row.markId==='string'&&/^[\w-]{1,48}$/.test(row.markId));
}

const agrees=(a,b)=>['side','area','kind','location'].every(field=>a[field]===b[field]);
const sufficient=row=>row.visibility==='visible'&&['medium','high'].includes(row.confidence)&&
 row.severity!==null&&row.extent!=='unknown';

function assessCentering(value) {
 const ratio=pair=>Array.isArray(pair)&&pair.length===2&&
  pair.every(n=>Number.isInteger(n)&&n>0&&n<100)&&pair[0]+pair[1]===100;
 if(!['automatic','manually_reviewed'].includes(value?.method)||
   !ratio(value.horizontal)||!ratio(value.vertical))return {status:'unavailable'};
 return {status:'measurement_available',method:value.method,
  horizontal:[...value.horizontal],vertical:[...value.vertical]};
}

// markId is reviewer-assigned on the physical card. Model IDs and spatial
// similarity do not establish linkage or distinctness in this research input.
export function assessImpact({observations=[],coverage={},centering={}}={}) {
 if(!Array.isArray(observations)||observations.length>80||!observations.every(validFinding))
  throw Error('invalid_reviewed_evidence');
 const groups=new Map();
 let unlinked=0;
 for(const row of observations){
  if(row.markId===null){unlinked++;continue;}
  const group=groups.get(row.markId)??[];
  group.push(row);
  groups.set(row.markId,group);
 }
 const marks=Array.from(groups,([id,rows])=>{
  const first=rows[0];
  const conflict=rows.some(row=>!agrees(row,first));
  const visible=rows.filter(sufficient);
  const severity=visible.length?Math.max(...visible.map(row=>row.severity)):null;
  const severityDisagreement=visible.some(row=>row.severity!==severity);
  const disposition=conflict?'conflicting_provenance':first.kind==='suspected_residue'?'inspect_residue':
   first.kind==='uncertain'||!visible.length||severityDisagreement?'inspect_uncertainty':'supported';
  return {id,side:conflict?null:first.side,area:conflict?null:first.area,kind:conflict?null:first.kind,
   location:conflict?null:first.location,disposition,severity:disposition==='supported'?severity:null,
   supportingViews:[...new Set(rows.map(row=>row.view))].sort(),
   evidence:rows.map(({view,extent,visibility,confidence,severity})=>({view,extent,visibility,confidence,severity}))};
 });
 const attributes=sides.flatMap(side=>areas.map(area=>{
  const state=coverage[side]?.[area];
  const reviewed=coverageStates.includes(state)?state:'unassessable';
  if(area==='centering')return {side,area,coverage:reviewed,...assessCentering(centering[side])};
  const supported=marks.filter(mark=>mark.side===side&&mark.area===area&&mark.disposition==='supported');
  return {side,area,coverage:reviewed,physicalDamage:supported.filter(mark=>mark.kind==='physical_damage').length,
   manufacturing:supported.filter(mark=>mark.kind==='manufacturing').length,
   highestObservedSeverity:supported.length?Math.max(...supported.map(mark=>mark.severity)):null};
 }));
 const supported=marks.filter(mark=>mark.disposition==='supported');
 return {version:1,experimental:true,grade:null,marks,attributes,
  cumulative:{distinctSupported:supported.length,affectedSideAreas:new Set(supported.map(mark=>mark.side+'/'+mark.area)).size,
   inspectionRequired:marks.length-supported.length,unlinkedObservations:unlinked,
   incompleteCoverage:attributes.some(row=>row.coverage!=='reviewed'||row.status==='unavailable')}};
}
