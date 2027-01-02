import {preliminaryPsaForReport} from '../../lib/preliminaryPsa.mjs';
import {collectorGradingAssessment, unifiedReportPresentation} from '../../lib/unifiedReportPresentation.mjs';

export function projectNativeReport(card,saved) {
  const estimate = preliminaryPsaForReport(saved.imageAnalysis);
  const report = unifiedReportPresentation(saved);
  const assessment = collectorGradingAssessment(saved.imageAnalysis);
  const identity = {set:report.fields.find(row=>row.label==='Set / product')?.value,
    printing:report.fields.find(row=>row.label==='Printing / parallel')?.value,
    status:report.identityLabel};
  const asking = (saved.savedListingView?.candidates ?? []).slice(0,6)
    .filter(row => Number.isFinite(row?.amount) && row.amount > 0 &&
      /^[A-Z]{3}$/.test(row.currency ?? '') && typeof row.title==='string' && row.title.trim())
    .map(row => ({title:row.title.trim().slice(0,180),amount:row.amount,currency:row.currency}));
  return {...card, set:identity.set, identity, condition:(assessment.rows ?? []).map(row=>({
    label:row.name ?? row.key, front:row.front.summary, back:row.back.summary,
  })), grade:estimate?.range ? {range:estimate.range,scope:estimate.scope} : null, asking};
}
