import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {assessImpact} from './impact.mjs';

const mark={markId:'m1',side:'front',area:'surface',kind:'physical_damage',location:'center',extent:'localized',
 visibility:'visible',confidence:'high',severity:2,view:'primary'};

test('same physical mark counts once and different reviewed marks retain cumulative impact',()=>{
 const result=assessImpact({observations:[mark,{...mark,view:'alternate'},{...mark,markId:'m2',location:'left',area:'edges'}]});
 assert.equal(result.cumulative.distinctSupported,2);
 assert.equal(result.cumulative.affectedSideAreas,2);
 assert.deepEqual(result.marks[0].supportingViews,['alternate','primary']);
 assert.equal(result.grade,null);
});

test('unknown linkage, conflicting attribution, severity disagreement and possible residue never become damage',()=>{
 const result=assessImpact({observations:[mark,{...mark,side:'back'}, {...mark,markId:null},
  {...mark,markId:'m2',kind:'suspected_residue'}, {...mark,markId:'m3',confidence:'low'},
  {...mark,markId:'m4'}, {...mark,markId:'m4',severity:3,view:'alternate'}]});
 assert.deepEqual(result.marks.map(row=>row.disposition),
  ['conflicting_provenance','inspect_residue','inspect_uncertainty','inspect_uncertainty']);
 assert.equal(result.cumulative.distinctSupported,0);
 assert.equal(result.cumulative.unlinkedObservations,1);
 assert.throws(()=>assessImpact({observations:[{...mark,visibility:'possible'}]}),/invalid_reviewed_evidence/);
});

test('manufacturing, reviewed centering and unavailable coverage stay distinguishable',()=>{
 const result=assessImpact({observations:[{...mark,kind:'manufacturing'}],
  coverage:{front:{centering:'reviewed'}},centering:{front:{method:'manually_reviewed',horizontal:[42,58],vertical:[49,51]}}});
 const front=result.attributes.find(row=>row.side==='front'&&row.area==='surface');
 assert.equal(front.manufacturing,1);
 assert.equal(front.physicalDamage,0);
 assert.equal(result.attributes[0].status,'measurement_available');
 assert.equal(result.attributes[4].status,'unavailable');
 assert.equal(result.cumulative.incompleteCoverage,true);
});

test('grade examples are explicitly hypothetical, cover 1–10 and carry no verified outcomes',async()=>{
 const cases=JSON.parse(await readFile(new URL('./illustrative-grades.json',import.meta.url)));
 assert.deepEqual(cases.map(row=>row.hypotheticalGrade),[1,2,3,4,5,6,7,8,9,10]);
 assert.ok(cases.every(row=>row.status==='unvalidated_illustration'&&row.professionalOutcome===null));
});
