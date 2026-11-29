import React from 'react';
import {collectorLimitations} from '../../lib/collectorPresentation.mjs';
import {compactFindingLabel,collectorGradingAssessment} from '../../lib/unifiedReportPresentation.mjs';
export default function ConditionSnapshot({data=null,demo=false,assessment=null}){
 if(!data)return <p className="gp-empty">Condition analysis: not requested. No photographic condition assessment is available.</p>;
 const overview=(assessment||collectorGradingAssessment(data)).rows,limitations=collectorLimitations(data);
 const compact=data.compactPhotoObservations||[];
 const photoNotes=data.modelPhotoNotes||[];
 return <>
  <div className="gp-condition-grid">{overview.map(row=><div className="gp-condition" key={row.key}>
   <h4>{row.name}</h4>
   <p><strong>Front</strong> · {row.front.summary}</p>
   <p><strong>Back</strong> · {row.back.summary}</p>
   {row.implication&&<p className="gp-fine">{row.implication}</p>}
  </div>)}</div>
  {demo&&<p className="gp-fine">Synthetic observations.</p>}
  {limitations.length>0&&<p className="gp-fine">Photo limitations · {collectorLimitations(data,{compact:true}).join(', ')}.</p>}
  <details><summary>Detailed Condition Findings</summary><div className="gp-detail-body">
   {overview.map(a=><section className="gp-condition-detail" key={a.key}><h4>{a.name}</h4>{a.groups.length>0&&<p>{a.brief}</p>}
   {compact.filter(row=>row.attribute===a.key).map((row,i)=><p key={i}>{row.side==='front'?'Front':'Back'} · {compactFindingLabel(row)}: {row.text}</p>)}
   {a.groups.length?a.groups.map((o,n)=><div key={n}><p><strong>{o.side==='front'?'Front photo':o.side==='back'?'Back photo':o.reportedSide?'Reported '+o.reportedSide+' — side provenance unverified':'Photograph not established'}</strong> · {o.collectorText}{o.reasonCodes?.includes('contradictory_observations')?' Overlapping observations disagree.':''}</p><p className="gp-fine">{o.certainty.replace(/_/g,' ')}{o.cue?' · '+o.cue.replace(/_/g,' '):''}{o.locations.length?' · '+o.locations.length+' model-proposed region(s)':''}</p>{o.locations.length>0&&<p className="gp-fine">Image regions: {o.locations.map(r=>'['+r.join(', ')+']').join('; ')}. Locations are not independently verified geometry.</p>}</div>):!compact.some(row=>row.attribute===a.key)&&!photoNotes.some(note=>note.attribute===a.key)&&<p>No supported observations.</p>}</section>)}
   {limitations.length>0&&<><h4>Photo limitations</h4>{[...new Set(limitations)].map(s=><p key={s}>{s}</p>)}</>}
   {photoNotes.filter(note=>!compact.some(row=>row.attribute===note.attribute&&row.side===note.side)).map((n,i)=><p key={i}>Model photo note — unverified ({n.side||'unknown photo'}): {n.text}</p>)}
   <p>Suspected defects require physical confirmation. A professional grade is unavailable from these photographs. Centering requires measured geometry.</p>
   <details><summary>Inspection coverage &amp; original evidence</summary><pre>{JSON.stringify({modelPhotoNotes:data.modelPhotoNotes,visualObservations:data.visualObservations,conditionAssessments:data.conditionAssessments,inspectionCoverage:data.inspectionCoverage,conditionEvidenceLimits:data.conditionEvidenceLimits,centeringMeasurementStatus:data.centeringMeasurementStatus,imageSummary:data.imageSummary,gradingRisk:data.gradingRisk},null,2)}</pre></details>
  </div></details>
 </>;
}
