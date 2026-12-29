import { evaluatePreliminaryGrade } from '../benchmarks/preliminary-grading/engine.mjs';
import { geminiCapturePilotBranch } from './geminiCapturePilot.mjs';

export function pilotGradingReviewEnabled(env, diagnostics) {
 return Boolean(diagnostics&&env.VERCEL==='1'&&env.VERCEL_ENV==='preview'&&
  env.VERCEL_GIT_COMMIT_REF===geminiCapturePilotBranch&&
  env.GEMPREDICT_HC1_CENTERING_PILOT==='true'&&env.GEMPREDICT_GR51_GRADING_PILOT==='true');
}

// Product evidence is model-origin unless an offline independent review
// packet has been established. Never treat the report's defect rows as one.
export function summarizePilotGradingReview(analysis, reviewedPacket) {
 const {blockers,independent,cumulative,limits}=evaluatePreliminaryGrade({analysis,review:reviewedPacket});
 const centering=(analysis.hybridCentering??[]).map(({side,status,horizontal,vertical})=>
  ({side,status,...(status==='automatic'?{horizontal,vertical}:{})}));
 const modelDefects=analysis.experimentalDefects?.observations??[];
 return {version:1,status:independent.status,blockerCodes:[...new Set(blockers.map(row=>row.code))],
  centering,modelDefectRecords:modelDefects.filter(row=>row.type!=='none').length,
  verifiedCumulativeImpact:independent.experimentalCeiling===null?null:cumulative,
  verifiedGradeLimits:independent.experimentalCeiling===null?null:limits};
}
