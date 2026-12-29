import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import sharp from 'sharp';
import {measureHybridCentering,readCenteringReferences} from '../lib/hybridCentering.mjs';
import {projectCenteringPoint,reviewHybridCentering} from '../lib/hybridCenteringGeometry.mjs';
import {evaluateCollectorGrade} from '../lib/collectorGrade.mjs';
import {createSavedSnapshot} from '../lib/savedReportSnapshot.mjs';

const {cases}=JSON.parse(await readFile(new URL('../benchmarks/centering/manifest.json',import.meta.url)));
const view=[540,15,232,25,776,150,-.022,.02,1];
const tilted=[450,125,232,180,750,150,.1,.02,1];
const outer=[[0,0],[1,0],[1,1],[0,1]];
const polygon=(matrix,points)=>points.map(([x,y])=>{
 const point=projectCenteringPoint(matrix,{x,y});
 return [point.x,point.y].join(',');
}).join(' ');

async function fixture(matrix,insets){
 const inner=insets?[[insets[0],insets[2]],[1-insets[1],insets[2]],
  [1-insets[1],1-insets[3]],[insets[0],1-insets[3]]]:null;
 const svg=`<svg width="1000" height="1100"><rect width="1000" height="1100" fill="#24252a"/>
 <polygon points="${polygon(matrix,outer)}" fill="#cdcdcd"/>
 ${inner?`<polygon points="${polygon(matrix,inner)}" fill="#536f92"/>`:''}</svg>`;
 return sharp(Buffer.from(svg)).png().toBuffer();
}

test('HC1 rectifies verified borders and abstains on unsupported layouts or pose',async()=>{
 for(const entry of cases){
  const image=await fixture(entry.id.endsWith('tilted')?tilted:view,entry.insets);
  const copy=Buffer.from(image);
  const result=await measureHybridCentering(image,entry.design);
  assert.deepEqual(image,copy);
  if(!entry.expected){assert.notEqual(result.status,'automatic',entry.id);continue;}
  assert.equal(result.status,'automatic');
  assert.ok(Math.abs(result.horizontal[0]-entry.expected.horizontal[0])<=3);
  assert.ok(Math.abs(result.vertical[0]-entry.expected.vertical[0])<=3);
 }
});

test('HC1 supports manually reviewed reference positions when printed borders cannot be verified',async()=>{
 const result=await measureHybridCentering(await fixture(view,null),'continuous_printed_border');
 assert.equal(result.status,'printed_border_unconfirmed');
 const points=[.04,.94].map(x=>{
  const p=projectCenteringPoint(view,{x,y:.5});
  return {x:p.x/1000,y:p.y/1100};
 });
 assert.deepEqual(reviewHybridCentering(result,points,'horizontal'),[40,60]);
 assert.equal(reviewHybridCentering(result,[...points].reverse(),'horizontal'),null);
 assert.equal(reviewHybridCentering({status:'design_reference_unavailable'},points,'horizontal'),null);
 const report=createSavedSnapshot({success:true,imageAnalysis:{hybridCentering:[result]},prediction:{},financialDecision:{}});
 assert.equal(report.imageAnalysis.hybridCentering,undefined);
});

test('HC1 accepts only scoped, unique allowlisted design references',()=>{
 const side='front',reference='continuous_printed_border';
 assert.deepEqual([...readCenteringReferences([{side,reference}],['front','back'])],[[side,reference]]);
 assert.equal(readCenteringReferences([{side,reference},{side,reference}],['front','back']).size,0);
 assert.equal(readCenteringReferences([{side,reference,ratio:[50,50]}],['front']).size,0);
 assert.equal(readCenteringReferences([{side:'back',reference}],['front']).size,0);
});

test('HC1 grading diagnostic codes preserve the existing inconsistent verdict',()=>{
 const areas={centering:'Centering',corner_top_left:'Corner',edge_top:'Edge',surface:'Surface'};
 const analysis={inspectedSides:['front','back'],imageLimitations:['limited_resolution'],
  compactPhotoObservations:['front','back'].flatMap(side=>Object.entries(areas)
   .map(([region,name])=>({side,region,status:'apparent',text:name+': no obvious defect.'})))};
 const proposal={scope:'overall',range:[8,10],traits:['centering','corners','edges','surface']
  .map(area=>({area,status:'favorable',text:'No obvious issue.'}))};
 const scenarios=[
  ['significant_trait_wording',p=>{p.traits[0]={area:'centering',status:'significant',text:'Possible centering issue.'};}],
  ['side_scope_conflict',p=>{p.scope='back';}],
  ['favorable_trait_damage_conflict',(_p,a)=>{a.compactPhotoObservations[1].text='Corner: visible dent.';}],
 ];
 for(const [expected,mutate] of scenarios){
  const p=structuredClone(proposal),a=structuredClone(analysis);
  mutate(p,a);
  let code;
  const result=evaluateCollectorGrade(p,a,undefined,true,undefined,value=>{code=value;});
  assert.equal(result.reason,'inconsistent');
  assert.equal(result.range,null);
  assert.equal(code,expected);
 }
});
