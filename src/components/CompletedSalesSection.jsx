import React from 'react';
import {completedSalesView,SALES_COHORTS} from '../../lib/completedSales.mjs';

const amount=(minor,currency)=>currency+' '+(minor/100).toFixed(Number.isInteger(minor)?2:3);

function SampleDetails({sample}) {
 return <details><summary>Sample details</summary>
  <div className="gp-detail-body">
   {sample.medianMinor!==null&&<p>Average: {amount(sample.averageMinor,sample.currency)} · Observed range: {amount(sample.lowMinor,sample.currency)}–{amount(sample.highMinor,sample.currency)}</p>}
   <p>{sample.firstSale} to {sample.lastSale}. Latest sale: {sample.latestSaleAgeDays} UTC days before evaluation. {sample.independentSettlementCount} of {sample.count} independently verified for settlement.</p>
   <p>{sample.condition&&'Raw condition: '+sample.condition.replaceAll('_',' ')+'. '}Shipping {sample.shipping}, tax {sample.tax}{sample.buyerPremium&&', buyer premium '+sample.buyerPremium}.</p>
   {sample.transactions.length>0?<details><summary>Permitted supporting transactions</summary>
    {sample.transactions.map(t=><div key={t.key}><p>{t.saleDate} · {amount(t.minor,t.currency)} · {t.provider}<br/>
     {t.settlement==='independently_verified'?'Independently verified settlement':'Provider-confirmed amount, settlement not independently verified'}<br/>Source reference: {t.reference}</p>
     {t.sourceUrl&&<a href={t.sourceUrl} target="_blank" rel="noopener noreferrer">Original source</a>}</div>)}
   </details>:<p>Transaction display is unavailable under the source policy.</p>}
  </div>
 </details>;
}

export default function CompletedSalesSection({evidence=null,demo=false,sectionId}) {
 const view=completedSalesView(evidence);
 return <section className="gp-u-section" id={sectionId} aria-label="Completed sales evidence">
  <style>{'.gp-sales-comparison{width:100%;border-collapse:collapse;text-align:left;overflow-wrap:anywhere}.gp-sales-comparison th,.gp-sales-comparison td{vertical-align:top;padding:6px 4px;border-bottom:1px solid #dfd8ca}.gp-sales-comparison tbody th{min-width:3.6em}.gp-sales-comparison details{margin:4px 0}'}</style>
  <div className="gp-section-head"><h3>Completed-sales comparison</h3>{demo&&<span className="gp-synthetic" aria-label="Synthetic example">Synthetic</span>}</div>
  {view?.qualified.length>0?<p className="gp-fine">Qualified historical samples. Resale outcomes may differ.</p>:
   <p className="gp-fine">No qualified completed-sales prices are available for this card.</p>}
  <table className="gp-sales-comparison" aria-label="Completed-sales comparison by grade">
   <thead><tr><th scope="col">Grade</th><th scope="col">Qualified median</th><th scope="col">Sample</th></tr></thead>
   <tbody>{SALES_COHORTS.flatMap(group=>{
    const samples=view?.summaries.find(row=>row.group===group)?.samples??[];
    return samples.length?samples.map((sample,i)=><tr key={group+':'+i}>
     <th scope="row">{group}</th>
     <td>{sample.medianMinor===null?'Sample too small':amount(sample.medianMinor,sample.currency)}</td>
     <td>{sample.count} {sample.count===1?'sale':'sales'}<SampleDetails sample={sample}/></td>
    </tr>):[<tr key={group}><th scope="row">{group}</th><td>Unavailable</td><td>—</td></tr>];
   })}</tbody>
  </table>
  <details><summary>Sales evidence &amp; coverage</summary><div className="gp-detail-body">
   <p>{view?`${view.windowDays}-day requested window. At least ${view.minSample} sales per price basis. Provider lookback: ${view.coverage.lookbackDays===null?'unknown':view.coverage.lookbackDays+' days'}. Completeness: ${view.coverage.complete===true?'reported complete':view.coverage.complete===false?'partial sample':'unknown'}. Quarantined records: ${view.quarantined.length}.`:'Qualified prices require commercially permitted data and independent printing, price and transaction evidence.'}</p>
   <p>Active asking prices and provider-reported research sales stay in their own sections. Each qualified sample preserves its currency and shipping, tax and buyer premium basis.</p>
  </div></details>
 </section>;
}
