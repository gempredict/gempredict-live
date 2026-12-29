import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evaluatePreliminaryGrade} from './engine.mjs';
import {collectorGradeMethod} from '../../lib/collectorGrade.mjs';

const regions={centering:'Centering',corner_top_left:'Corner',edge_top:'Edge',surface:'Surface'};
const sides=['front','back'],areas=['centering','corners','edges','surface'];
const primarySha256={front:'a'.repeat(64),back:'b'.repeat(64)};
function fixture(range=[8,10]){
 const analysis={
  inspectedSides:sides,imageLimitations:[],compactPhotoObservations:sides.flatMap(side=>Object.entries(regions)
   .map(([region,name])=>({side,region,status:'apparent',text:name+': no obvious defect.'}))),
  preliminaryPsa:{method:collectorGradeMethod,scope:'overall',range,traits:areas
   .map(area=>({area,status:'favorable',text:'No obvious issue.'}))},
  hybridCentering:sides.map(side=>({side,status:'automatic',reference:'continuous_printed_border',
   preparedSha256:primarySha256[side],horizontal:[52,48],vertical:[51,49]})),
 };
 return {analysis,review:{authenticityReview:'no_concerns',contradictionReview:'no_concerns',primarySha256:{...primarySha256},observations:[],
  coverage:Object.fromEntries(sides.map(side=>[side,Object.fromEntries(areas.map(area=>[area,'reviewed']))]))}};
}
const mark={markId:'m1',side:'front',area:'surface',kind:'physical_damage',location:'center',
 extent:'localized',visibility:'visible',confidence:'high',severity:1,view:'primary'};

test('complete compatible evidence screens potential 10 while HC1 can cap an otherwise eligible interval',()=>{
 const input=fixture(),original=structuredClone(input);
 const candidate=evaluatePreliminaryGrade(input);
 assert.equal(candidate.status,'potential_gem_mint');
 assert.deepEqual(candidate.range,[8,10]);
 assert.deepEqual(input,original);
 input.analysis.hybridCentering[0].horizontal=[42,58];
 const screened=evaluatePreliminaryGrade(input);
 assert.equal(screened.status,'screened_9_or_lower');
 assert.deepEqual(screened.range,[8,9]);
 assert.equal(screened.limits[0].side,'front');
 assert.equal(screened.limits[0].axis,'horizontal');
 input.analysis.hybridCentering[0].horizontal=[45,55];
 assert.equal(evaluatePreliminaryGrade(input).blockers.at(-1).code,'borderline_centering_needs_confirmation');
});

test('reviewed damage limits the range and linked repeated views do not compound it',()=>{
 const input=fixture([7,10]);
 input.review.observations=[mark,{...mark,view:'alternate'}];
 const one=evaluatePreliminaryGrade(input);
 assert.deepEqual(one.range,[7,9]);
 assert.equal(one.cumulative.distinctSupported,1);
 assert.equal(one.limits[0].location,'center');
 input.review.observations.push({...mark,markId:'m2',area:'corners',location:'top_left'});
 const two=evaluatePreliminaryGrade(input);
 assert.deepEqual(two.range,[7,8]);
 assert.ok(two.limits.some(limit=>limit.code==='cumulative_physical_damage'));
 input.review.observations[0]={...mark,severity:4};
 input.review.observations.splice(1,1);
 assert.equal(evaluatePreliminaryGrade(input).blockers.at(-1).code,'experimental_cap_conflicts_with_eligible_range');
});

test('missing or contradictory evidence cannot grant a range',()=>{
 for(const [mutate,code] of [
  [i=>{i.analysis.preliminaryPsa.reason='inconsistent';},'existing_grade_safeguard'],
  [i=>{i.analysis.imageLimitations=['limited_resolution'];},'existing_grade_safeguard'],
  [i=>{i.analysis.observationEvidenceIncomplete=true;},'incomplete_condition_observations'],
  [i=>{i.analysis.hybridCentering[0].reference='full_art';},'comparable_reference_unavailable'],
  [i=>{i.review.primarySha256.back='c'.repeat(64);},'primary_photo_link_unverified'],
  [i=>{i.review.coverage.back.surface='partial';},'review_coverage_incomplete'],
  [i=>{i.review.observations=[{...mark,markId:null}];},'unlinked_defect_evidence'],
  [i=>{i.review.observations=[{...mark,kind:'suspected_residue'}];},'inspect_residue'],
  [i=>{i.review.observations=[mark,{...mark,side:'back'}];},'conflicting_provenance'],
 ]){
  const input=fixture();
  mutate(input);
  const outcome=evaluatePreliminaryGrade(input);
  assert.equal(outcome.range,null,code);
  assert.ok(outcome.blockers.some(block=>block.code===code),code);
 }
});

test('manual HC1 references are reprojected from same-image points; print imperfections stay separate',()=>{
 const input=fixture();
 Object.assign(input.analysis.hybridCentering[0],{status:'printed_border_unconfirmed',
  transform:[1,0,0,0,1,0,0,0,1],cardWidth:700,cardHeight:980});
 input.review.manualCentering={front:{reviewed:true,preparedSha256:primarySha256.front,
  horizontal:[{x:.05,y:.5},{x:.95,y:.5}],vertical:[{x:.5,y:.05},{x:.5,y:.95}]}};
 input.review.observations=[{...mark,kind:'manufacturing'}];
 const result=evaluatePreliminaryGrade(input);
 assert.deepEqual(result.range,[8,10]);
 assert.equal(result.attributes[0].method,'manually_reviewed');
 assert.equal(result.cautions[0].code,'slight_manufacturing_imperfection');
 input.review.manualCentering.front.preparedSha256=primarySha256.back;
 assert.equal(evaluatePreliminaryGrade(input).blockers[0].code,'manual_reference_unverified');
});

test('GR5.1 exercises eligible intervals across 1–10 without inventing an independent floor',()=>{
 for(let low=1;low<10;low++){
  const input=fixture([low,low+1]);
  const screened=evaluatePreliminaryGrade(input);
  assert.deepEqual(screened.range,[low,low+1]);
  assert.equal(screened.independent.range,null);
 }
 const input=fixture();
 delete input.analysis.preliminaryPsa;
 input.review.observations=[{...mark,severity:2}];
 const screened=evaluatePreliminaryGrade(input);
 assert.equal(screened.independent.experimentalCeiling,8);
 assert.equal(screened.independent.range,null);
 assert.equal(screened.range,null);
 assert.ok(screened.blockers.some(row=>row.code==='independent_grade_range_uncalibrated'));
 input.analysis.preliminaryPsa={reason:'authenticity'};
 assert.equal(evaluatePreliminaryGrade(input).independent.experimentalCeiling,null);
});

test('GR5.1 borderline 8, 9 and 10 cases cannot create replacement grades',()=>{
 const eight=fixture([7,10]);
 eight.review.observations=[{...mark,severity:2}];
 assert.deepEqual(evaluatePreliminaryGrade(eight).range,[7,8]);
 const nine=fixture([8,10]);
 nine.review.observations=[mark];
 assert.deepEqual(evaluatePreliminaryGrade(nine).range,[8,9]);
 nine.analysis.preliminaryPsa.range=[9,10];
 assert.equal(evaluatePreliminaryGrade(nine).range,null);
 const ten=fixture([9,10]);
 ten.analysis.hybridCentering[0].horizontal=[55,45];
 assert.equal(evaluatePreliminaryGrade(ten).range,null);
 ten.analysis.hybridCentering[0].horizontal=[53,47];
 assert.deepEqual(evaluatePreliminaryGrade(ten).range,[9,10]);
 ten.review.authenticityReview='unresolved';
 assert.equal(evaluatePreliminaryGrade(ten).range,null);
});

test('GR5.1 report preview keeps model evidence separate and excludes the pilot summary from snapshots',async()=>{
 const {pilotGradingReviewEnabled,summarizePilotGradingReview}=await import('../../lib/pilotGradingReview.mjs');
 const {createSavedSnapshot}=await import('../../lib/savedReportSnapshot.mjs');
 const {renderReports}=await import('../../tests/helpers/renderReports.mjs');
 const env={VERCEL:'1',VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feature/gemini-capture-pilot-cp2',
  GEMPREDICT_HC1_CENTERING_PILOT:'true',GEMPREDICT_GR51_GRADING_PILOT:'true'};
 assert.equal(pilotGradingReviewEnabled(env,{}),true);
 assert.equal(pilotGradingReviewEnabled({...env,VERCEL_ENV:'production'},{}),false);
 assert.equal(pilotGradingReviewEnabled({...env,VERCEL_GIT_COMMIT_REF:'main'},{}),false);
 assert.equal(pilotGradingReviewEnabled({...env,GEMPREDICT_GR51_GRADING_PILOT:''},{}),false);
 assert.equal(pilotGradingReviewEnabled(env,null),false);
 const {analysis}=fixture();
 analysis.experimentalDefects={observations:[{type:'scratch'}]};
 const summary=summarizePilotGradingReview(analysis);
 assert.equal(summary.modelDefectRecords,1);
 assert.equal(summary.verifiedCumulativeImpact,null);
 assert.ok(summary.blockerCodes.includes('independent_condition_review_missing'));
 assert.doesNotMatch(JSON.stringify(summary),/preparedSha256|transform/);
 const report={success:true,imageAnalysis:{...analysis,pilotGradingReview:summary},prediction:{},financialDecision:{}};
 delete report.imageAnalysis.experimentalDefects;
 assert.match(renderReports(report).upper,/Independent numerical range unavailable/);
 assert.equal(createSavedSnapshot(report).imageAnalysis.pilotGradingReview,undefined);
 const packet=fixture();
 packet.review.observations=[mark];
 report.imageAnalysis.pilotGradingReview=summarizePilotGradingReview(packet.analysis,packet.review);
 assert.match(renderReports(report).upper,/Reviewed cumulative impact/);
 assert.match(renderReports(report).upper,/experimental ceiling 9/);
 assert.equal(createSavedSnapshot(report).imageAnalysis.pilotGradingReview,undefined);
});

test('calibration separates historical replays and requires distinct hash-linked, blind PSA holdout cards',async()=>{
 const {calibrationScore}=await import('./calibration/score.mjs');
 const input=fixture();
 const manifest={historicalEvidence:[{modelRange:[8,10]}],professionalReferences:[]};
 assert.equal(calibrationScore(manifest).calibrationStatus,'insufficient_evidence');
 const source={cardId:'synthetic-only',grader:'PSA',split:'holdout',grade:9,
  primarySha256,outcomeEvidenceRef:'synthetic-outcome',independentReviewRef:'synthetic-review'};
 manifest.professionalReferences=[source,{...source,cardId:'reused-pictures'}];
 const packet={...input,cardId:source.cardId,blindReviewConfirmed:true};
 const score=calibrationScore(manifest,[packet,{...packet,cardId:'reused-pictures'}]);
 assert.equal(score.eligibleHoldoutCards,1);
 assert.equal(score.experimentalRangesContainingGrade,1);
 assert.equal(score.eligibleIndependentRanges,0);
 assert.equal(calibrationScore(manifest,[{...packet,blindReviewConfirmed:false}]).eligibleHoldoutCards,0);
 assert.equal(calibrationScore(manifest,[{...packet,review:{...packet.review,primarySha256:{...primarySha256,back:'f'.repeat(64)}}}]).eligibleHoldoutCards,0);
});
