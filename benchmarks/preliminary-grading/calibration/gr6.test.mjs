import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreGr6} from './gr6.mjs';

function row(i,photoKind='raw',split='holdout') {
 const cardId='synthetic-'+i;
 const primarySha256={front:String(i*2).padStart(64,'0'),back:String(i*2+1).padStart(64,'0')};
 return {
  blind:{cardId,physicalCardId:cardId,category:'baseball',photoKind,split,primarySha256},
  truth:{cardId,grader:'PSA',grade:9,outcomeEvidenceRef:'synthetic-outcome',verifiedOutcome:true,primarySha256,
   independentReviewRef:'synthetic-condition',centering:{front_lr:52,back_tb:51},
   defects:{'front/surface/lower':'present','back/edges/left':'clear','back/corners/top_left':'present'}},
  trial:{cardId,primarySha256,modelVersion:'synthetic',scanRef:'synthetic-scan',blindReviewConfirmed:true,lockedBeforeGradeReveal:true,
   grade:10,centering:{front_lr:55},defects:{'front/surface/lower':'present','back/edges/left':'present'}},
 };
}
const score=(...rows)=>scoreGr6(Object.fromEntries(['blind','truth','trials'].map(key=>[key,rows.map(row=>row[key==='trials'?'trial':key])])));

test('reports range and point accuracy separately, including false PSA 10 and withholding',()=>{
 const a=row(1),b=row(2),c=row(3),d=row(4);
 b.truth.grade=8;b.trial.grade=undefined;b.trial.range=[8,10];
 c.trial.grade=undefined;c.trial.withheld=true;
 d.truth.grade=10;d.trial.grade=8;
 const group=score(a,b,c,d).groups['raw:holdout'];
 assert.equal(group.eligibleCards,4);
 assert.equal(group.withheld,1);
 assert.equal(group.numericalRanges,3);
 assert.equal(group.containsGrade,1);
 assert.equal(group.pointGrades,2);
 assert.equal(group.withinOne,1);
 assert.equal(group.overgraded,1);
 assert.equal(group.undergraded,1);
 assert.equal(group.falsePsa10,1);
 assert.equal(group.status,'descriptive_only');
});

test('stratifies raw and slab, and scores only independently reviewed and assessable regions',()=>{
 const a=row(1),b=row(2,'slab','development');
 delete b.truth.independentReviewRef;
 const {groups}=score(a,b);
 assert.deepEqual(groups['raw:holdout'].centering,{pairs:1,missingPrediction:1,withinFivePoints:1,meanAbsoluteError:3});
 assert.deepEqual(groups['raw:holdout'].defects,{reviewed:3,truePositive:1,falsePositive:1,missed:0,trueNegative:0,unassessable:1});
 assert.equal(groups['slab:development'].eligibleCards,1);
 assert.equal(groups['slab:development'].defects.reviewed,0);
 assert.equal(groups['slab:holdout'].status,'insufficient_evidence');
});

test('rejects leakage, wrong photo linkage, unverified outcomes and cross-split reuse',()=>{
 const a=row(1),b=row(2),c=row(3),d=row(4),e=row(5,'slab','development');
 a.trial.lockedBeforeGradeReveal=false;
 b.trial.primarySha256={...b.trial.primarySha256,front:'a'.repeat(64)};
 c.truth.verifiedOutcome=false;
 e.blind.physicalCardId=d.blind.physicalCardId;
 const {excluded}=score(a,b,c,d,e);
 assert.deepEqual(excluded.map(row=>row.reason),[
  'blind_trial_missing_or_unlinked','blind_trial_missing_or_unlinked',
  'professional_outcome_missing_or_unlinked','duplicate_card_or_photo','duplicate_card_or_photo',
 ]);
 assert.equal(scoreGr6({trials:[a.trial]}).unpairedHistoricalTrials,1);
});
