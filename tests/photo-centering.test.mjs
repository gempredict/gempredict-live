import test from 'node:test';
import assert from 'node:assert/strict';
import {measurePhotoBorders,psaEstimateEligibility} from '../lib/photoCentering.mjs';

test('photo guides measure each native-pixel axis in original side order',()=>{
 const horizontal=[0.10,0.16,0.86,0.90].map(x=>({x,y:0.50}));
 const vertical=[0.08,0.12,0.84,0.92].map(y=>({x:0.50,y}));
 assert.deepEqual(measurePhotoBorders(horizontal,'horizontal',1200,1600),[60,40]);
 assert.deepEqual(measurePhotoBorders(vertical,'vertical',1200,1600),[33,67]);
});

test('cross-axis drift, reversed guides, undersampled borders and malformed inputs are rejected',()=>{
 const points=[0.10,0.16,0.86,0.90].map(x=>({x,y:0.50}));
 assert.equal(measurePhotoBorders([...points].reverse(),'horizontal',1200,1600),null);
 assert.equal(measurePhotoBorders([{...points[0],y:0.65},...points.slice(1)],'horizontal',1200,1600),null);
 assert.equal(measurePhotoBorders([...points.slice(0,3),{x:0.861,y:0.5}],'horizontal',1200,1600),null);
 assert.equal(measurePhotoBorders(points,'horizontal',400,600),null);
 assert.equal(measurePhotoBorders(points,'unexpected',1200,1600),null);
});

test('centering alone and apparently complete condition never manufacture a PSA estimate',()=>{
 const row={front:{needsInspection:false},back:{needsInspection:false}};
 for(const assessment of [null,{rows:[row],grade:10,centeringGeometryVerified:true},{rows:[{...row,back:{needsInspection:true}}]}]){
  const result=psaEstimateEligibility(assessment);
  assert.equal(result.eligible,false);
  assert.equal(result.range,null);
  assert.ok(result.blockers.includes('current_psa_standards_unverified'));
 }
});
