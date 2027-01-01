import React,{useEffect,useState} from 'react';
import {SCENARIO_CURRENCIES,EXTRA_COSTS,calculateGradingScenario,displayScenarioInput,syntheticScenarioExample} from '../../lib/gradingScenarios.mjs';
import {clearGradingCosts,gradingCostPreferences,readGradingCosts,saveGradingCosts} from '../../lib/gradingCostPreferences.mjs';
import {FEE_REFERENCE,feeTier,feeEligibility,publishedFeeInput,feeComparison} from '../../lib/gradingFeeReference.mjs';

const labels={acquisitionCost:'Original purchase price (optional)',rawSalePrice:'Estimated raw resale price',rawSellingPercent:'Raw selling fee (%)',rawSellingFixedFee:'Raw fixed selling fee',rawOtherSellingExpenses:'Other raw sale expenses',gradingFee:'Submission fee per card',declaredValueSurcharge:'Value surcharge / additional grading charges',outboundShipping:'Shipping to PSA — batch total',returnShipping:'Return shipping — batch total',insurance:'Insurance — batch total',handling:'Handling — batch total',sellingPercent:'Graded selling fee (%)',sellingFixedFee:'Graded fixed selling fee',otherSellingExpenses:'Other graded sale expenses',gradedSalePrice:'Hypothetical resale price'};
const primaryGrades=['8','9','10'];
const lowerGrades=['1','2','3','4','5','6','7'];
const initialSubmission={provider:'PSA',batchCount:'1',cardIndex:'1',costs:{}};
const optionalRaw=['rawSellingFixedFee','rawOtherSellingExpenses'];
const zero={value:'0',basis:'assumed'};
const modelOptionalCosts=(input,keys)=>({
 ...input,...Object.fromEntries(keys.filter(key=>displayScenarioInput(input[key])==='').map(key=>[key,zero])),
});
const css=`
.economics{--line:#dedfd8;--ink:#20271f;--muted:#535c50;color:var(--ink);font:14px/1.5 system-ui,sans-serif}
.economics *{box-sizing:border-box}.econ-shell{max-width:720px;margin:auto}.economics:not(.econ-embedded){padding:16px}
.economics h1{font-size:1.55rem;margin:0 0 12px}.economics h3{font-size:1rem;margin:12px 0 6px}
.economics p{margin:6px 0}.econ-note,.economics small{color:var(--muted);font-size:.85rem}
.econ-grid,.econ-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px}
.econ-field{display:grid;gap:3px;align-content:start;font-size:.83rem;font-weight:600;min-width:0}
.economics :is(input:not([type=checkbox]),select){width:100%;min-width:0;border:1px solid #aeb5a8;border-radius:7px;padding:7px;background:white;color:var(--ink);font-size:16px;min-height:44px}
.economics button{min-height:44px;border:1px solid #aeb5a8;border-radius:7px;padding:6px 10px;background:white;color:var(--ink);cursor:pointer;font:600 .85rem system-ui}
.economics button:disabled{opacity:.55;cursor:default}.economics :is(input,select,button,summary):focus-visible{outline:2px solid #98753c;outline-offset:2px}
.econ-context{font-weight:650}.econ-summary{margin:12px 0;padding:8px 10px;border-radius:8px;background:#edf1e9}
.econ-summary dt{font-size:.8rem}.econ-summary dd{margin:0;font-weight:750;font-size:1.1rem}
.econ-table{width:100%;table-layout:fixed;border-collapse:collapse;text-align:left;font-size:.85rem}
.econ-table th,.econ-table td{padding:6px 4px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}
.econ-table th:first-child{width:19%}.econ-table caption{text-align:left;font-weight:650;padding:4px 0}
.economics details{border-top:1px solid var(--line);margin-top:12px;padding-top:5px}
.economics summary{cursor:pointer;min-height:44px;padding:10px 0;font-weight:650}
.econ-check{display:flex;gap:6px;margin:8px 0}.econ-section{margin:12px 0}.econ-actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
@media(max-width:340px){.econ-grid{grid-template-columns:1fr}.econ-table{font-size:.8rem}}
`;

export default function GradingScenarioCalculator({
 embedded=false,cardDescription='',cardCategory,gradingContext,marketAssumptions=null,syntheticMarket=false,resume=null,costOwner=null,
}={}) {
 const draft=resume?.initial?.worksheet;
 const [common,setCommon]=useState(draft?.common??{currency:marketAssumptions?.currency??'USD'});
 const [submission,setSubmission]=useState(()=>({...initialSubmission,...draft?.submission,feeEligibility:{category:cardCategory}}));
 const [prices,setPrices]=useState(draft?.prices??{});
 const [description,setDescription]=useState(cardDescription);
 const [lower,setLower]=useState(draft?.lower??false);
 const [advanced,setAdvanced]=useState(draft?.advanced??false);
 const [example,setExample]=useState(false);
 const [savedCosts,setSavedCosts]=useState(null);
 const [costMessage,setCostMessage]=useState('');
 useEffect(()=>{
  let prefs=null;
  try { prefs=readGradingCosts(window.localStorage,costOwner,common.currency); } catch {}
  setSavedCosts(prefs?{owner:costOwner,currency:common.currency,prefs}:null);
  setCostMessage('');
 },[costOwner,common.currency]);
 const preferred=savedCosts?.owner===costOwner&&savedCosts?.currency===common.currency?savedCosts.prefs:null;
 useEffect(()=>{resume?.save({worksheet:{common,submission,prices,lower,advanced}});},[resume,common,submission,prices,lower,advanced]);

 const market=common.currency===marketAssumptions?.currency?marketAssumptions:null;
 const marketPrice=value=>({value,basis:'assumed',source:'completed_sales_median'});
 const shownCommon=market&&common.rawSalePrice===undefined?{...common,rawSalePrice:marketPrice(market.rawSalePrice)}:common;
 const shownPrices={...Object.fromEntries(Object.entries(market?.prices??{}).map(([grade,value])=>[grade,marketPrice(value)])),...prices};
 const autoFilled=shownCommon.rawSalePrice?.source==='completed_sales_median'||
  Object.values(shownPrices).some(value=>value?.source==='completed_sales_median');
 const assumedCommon=modelOptionalCosts(shownCommon,optionalRaw);
 const assumedSubmission={...submission,costs:modelOptionalCosts(submission.costs,EXTRA_COSTS)};
 const resultFor=grade=>calculateGradingScenario(assumedCommon,{...assumedSubmission,grade,gradedSalePrice:shownPrices[grade]??''});
 const visibleGrades=lower?[...primaryGrades,...lowerGrades]:primaryGrades;
 const results=visibleGrades.map(grade=>({grade,result:resultFor(grade)}));
 const baseline=results[0].result;
 const money=c=>c==null?'—':new Intl.NumberFormat('en-US',{style:'currency',currency:common.currency}).format(c/100);
 const tier=feeTier(submission.feeReferenceId),eligibility=feeEligibility(tier,submission.feeEligibility,common.currency),comparison=feeComparison(common,submission);
 const referenceReasons={tier_unknown:'Select a tier.',outdated:'This reference needs a fresh review.',date_invalid:'Reference date cannot be validated.',live_schedule_unverified:'Current schedule is not verified.',service_paused:'This service was paused when checked.',service_sold_out:'This service was sold out when checked.',fee_unknown_or_variable:'A fixed fee is unavailable; enter your own quote.',currency_mismatch_no_conversion:'Published fees are in USD. No conversion is performed.',category_required_or_ineligible:'Choose Pokémon or sports.',submission_quantity_required:'Enter submission quantity.',minimum_cards_not_met:'The minimum card count has not been met.',membership_or_account_required:'Confirm the required membership/account.',declared_value_required:'Enter a declared-value assumption.',declared_value_above_tier:'Declared value exceeds this tier’s cap.',physical_and_submission_requirements_not_confirmed:'Review and confirm submission requirements.'};
 function changeCurrency(currency) {
  const keep=value=>!value?.source;
  setCommon(current=>({...current,currency,...(!keep(current.rawSalePrice)?{rawSalePrice:undefined}:{})}));
  setPrices(current=>Object.fromEntries(Object.entries(current).filter(([,value])=>keep(value))));
  setSubmission(current=>({...current,costs:Object.fromEntries(Object.entries(current.costs).filter(([,value])=>keep(value)))}));
 }
 const changeCost=(key,value)=>setSubmission(s=>({...s,costs:{...s.costs,[key]:{value,basis:'user_supplied'}}}));
 const changeCommon=(key,value)=>setCommon(c=>({...c,[key]:{value,basis:'user_supplied'}}));
 const changeEligibility=(key,value)=>setSubmission(s=>({...s,feeEligibility:{...s.feeEligibility,[key]:value}}));
 const amount=(key,data,onChange,label=labels[key])=><input aria-label={label} type="number" min="0" step="0.01"
   inputMode="decimal" placeholder="—" value={displayScenarioInput(data[key])} onChange={e=>onChange(key,e.target.value)}/>;
 const field=(key,data,onChange)=><label className="econ-field" key={key}>{labels[key]}{amount(key,data,onChange)}
  {data[key]?.source==='completed_sales_median'&&<small>{syntheticMarket?'Synthetic median':'Qualified sales median'}</small>}
  {data[key]?.basis==='published_reference'&&<small>Published fee reference</small>}
  {data[key]?.source==='illustrative_starter'&&<small>Illustrative starter</small>}</label>;
 const starter=value=>({value,basis:'assumed',source:'illustrative_starter'});
 function loadStarters() {
  setCommon(c=>({...c,...(displayScenarioInput(c.rawSellingPercent)===''?{rawSellingPercent:starter('10')}:{})}));
  setSubmission(s=>({...s,costs:{...s.costs,
   ...(displayScenarioInput(s.costs.gradingFee)===''?{gradingFee:starter('25')}:{}),
   ...(displayScenarioInput(s.costs.sellingPercent)===''?{sellingPercent:starter('10')}:{})}}));
 }
 function loadExample() {
  const e=syntheticScenarioExample();
  setCommon(e.common);setSubmission(e.scenarios[0]);setPrices({'8':'100','9':'140','10':'250'});
  setDescription('Synthetic collector card');setExample(true);
 }
 function useSavedCosts() {
  setCommon(c=>({...c,...preferred.raw}));
  setSubmission(s=>({...s,costs:{...s.costs,...preferred.graded}}));
  setCostMessage('Saved costs applied to this card.');
 }
 function storeCosts() {
  let stored=false;
  try { stored=saveGradingCosts(window.localStorage,costOwner,common,submission.costs); } catch {}
  if(stored) setSavedCosts({owner:costOwner,currency:common.currency,prefs:gradingCostPreferences(common,submission.costs)});
  setCostMessage(stored?'Your entered costs were saved for this currency.':'Costs could not be saved on this browser.');
 }
 function forgetCosts() {
  let cleared=false;
  try { cleared=clearGradingCosts(window.localStorage,costOwner,common.currency); } catch {}
  if(cleared) setSavedCosts(null);
  setCostMessage(cleared?'Saved costs removed. The current worksheet still has its values.':'Costs could not be removed on this browser.');
 }
 const capExceeded=common.currency===tier?.currency&&tier?.maxDeclaredValue!=null&&
  results.some(({result})=>result.inputs.gradedSalePrice.amount>tier.maxDeclaredValue*100);
 const Container=embedded?'section':'main';
 return <Container className={embedded?'economics econ-embedded':'economics'} aria-label="Grading scenario calculator">
  <style>{css}</style><div className="econ-shell">
   {embedded?<p className="econ-context">{cardDescription}</p>:<>
    <h1>Grading scenario calculator</h1>
    <label className="econ-field">Card name or description (optional)<input aria-label="Card name or description (optional)"
      maxLength={160} value={description} onChange={e=>setDescription(e.target.value)}/></label>
   </>}
   {gradingContext&&<p className="econ-note">{gradingContext}</p>}
   {example&&<p role="status"><strong>Synthetic example loaded.</strong> Prices and costs are invented.</p>}
   {embedded&&!marketAssumptions&&<p className="econ-note">No eligible sale medians are available. Enter your own resale assumptions.</p>}
   <div className="econ-actions">
    <button type="button" onClick={loadStarters} disabled={common.currency!=='USD'}>Fill blank costs with illustrative USD starters</button>
    {!embedded&&<button type="button" onClick={loadExample}>Load synthetic example</button>}

   </div>
   <p className="econ-note">Starter costs are $25 grading and 10% selling fees. These are editable examples, not current rates.</p>
   {marketAssumptions&&!market&&<p className="econ-note">Switch to {marketAssumptions.currency} to use the sale medians. Review any amounts you entered when changing currency.</p>}
   {autoFilled&&<p className="econ-note" role="status">{syntheticMarket?'Synthetic':'Qualified historical'} medians fill prices you haven’t entered. Edit any price to use your own assumption. Raw condition: {market.condition.replaceAll('_',' ')}. Shipping {market.shipping}, tax {market.tax}{market.buyerPremium&&`, buyer premium ${market.buyerPremium}`}.</p>}
   <div className="econ-grid">
    {field('rawSalePrice',shownCommon,changeCommon)}
    {field('gradingFee',submission.costs,changeCost)}
    {field('rawSellingPercent',common,changeCommon)}
    {field('sellingPercent',submission.costs,changeCost)}
   </div>
   <dl className="econ-summary" aria-live="polite">
    <div><dt>Keep after raw sale</dt><dd>{money(baseline.rawAlternativeNetCents)}</dd></div>
    <div><dt>Graded price to break even</dt><dd>{money(baseline.incrementalBreakEvenSalePriceCents)}</dd></div>
   </dl>
   <table className="econ-table"><caption>Hypothetical resale by grade</caption>
    <thead><tr><th scope="col">Grade</th><th scope="col">Resale</th><th scope="col">Versus selling raw</th></tr></thead>
    <tbody>{results.map(({grade,result})=><tr key={grade} aria-label={`PSA ${grade} scenario`}>
      <th scope="row">PSA {grade}</th>
      <td>{amount(grade,shownPrices,(key,value)=>setPrices(p=>({...p,[key]:value})),`PSA ${grade} hypothetical resale price`)}{shownPrices[grade]?.source==='completed_sales_median'&&<small>{syntheticMarket?'Synthetic median':'Qualified median'}</small>}</td>
      <td style={{color:result.incrementalBenefitCents>0?'#20583e':result.incrementalBenefitCents<0?'#95362d':undefined}}>{result.incrementalBenefitCents>0?'+':''}{money(result.incrementalBenefitCents)}{result.incrementalBenefitCents!==null&&<small> {result.incrementalBenefitCents>0?'More':result.incrementalBenefitCents<0?'Less':'Same'}</small>}</td>
    </tr>)}</tbody>
   </table>
   <p className="econ-note">Blank optional expenses count as zero. A dash means more inputs are needed or the outcome cannot be calculated. Scenarios do not predict a grade.</p>
   {capExceeded&&<p role="status">An assumed resale price exceeds this tier’s value cap. Check potential upcharges.</p>}
   <details aria-label="Advanced options" open={advanced} onToggle={e=>setAdvanced(e.currentTarget.open)}>
    <summary>Advanced options</summary>
    {costOwner&&embedded&&<section aria-label="Reusable cost preferences">
      <h3>My grading and selling costs</h3>
      <p className="econ-note">Save your entered submission fee and selling fees for {common.currency} on this browser. Saved costs apply when you choose to use them.</p>
      <div className="econ-actions">
        <button type="button" disabled={!gradingCostPreferences(common,submission.costs)} onClick={storeCosts}>Save my costs</button>
        {preferred&&<><button type="button" onClick={useSavedCosts}>Use saved costs</button>
        <button type="button" onClick={forgetCosts}>Forget saved costs</button></>}
      </div>
      {costMessage&&<p role="status">{costMessage}</p>}
    </section>}
    <div className="econ-grid">
      <label className="econ-field">Currency<select aria-label="Currency" value={common.currency} onChange={e=>changeCurrency(e.target.value)}>
       {SCENARIO_CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label>
      {field('acquisitionCost',common,changeCommon)}
      {optionalRaw.map(k=>field(k,common,changeCommon))}
      {EXTRA_COSTS.map(k=>field(k,submission.costs,changeCost))}
      {[['batchCount','Cards sharing batch costs'],['cardIndex','This card’s allocation index']].map(([key,label])=>
        <label className="econ-field" key={key}>{label}<input aria-label={label} type="number" min="1" step="1"
          value={submission[key]} onChange={e=>setSubmission(s=>({...s,[key]:e.target.value}))}/></label>)}
    </div>
    <p className="econ-note">Shipping, insurance and handling are batch totals. Review monetary inputs when changing currency. No currency conversion is applied.</p>
    <label className="econ-field">PSA service tier<select aria-label="PSA service tier" value={submission.feeReferenceId||''} onChange={e=>setSubmission(s=>({...s,feeReferenceId:e.target.value,costs:{...s.costs,gradingFee:s.costs.gradingFee?.basis==='published_reference'?'':s.costs.gradingFee}}))}><option value="">Enter my own submission fee</option>{FEE_REFERENCE.tiers.filter(t=>t.provider==='PSA').map(t=><option key={t.id} value={t.id}>{t.tier} · {t.submissionFee===null?'Fee unavailable / variable':t.currency+' '+t.submissionFee}{t.availability!=='listed'?' · '+t.availability:''}</option>)}</select></label>
    {tier&&<div className="econ-section"><h3>{tier.tier} · {tier.submissionFee===null?'Quote required':tier.currency+' '+tier.submissionFee+' / card'}</h3><p className="econ-note">Reference checked {tier.checkedOn}. Review limit: {FEE_REFERENCE.reviewAfterDays} days. Availability can change sooner. Maximum insured value: {tier.maxDeclaredValue==null?'not established':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(tier.maxDeclaredValue)} (USD). Estimated turnaround: {tier.turnaroundBusinessDays||'unknown'} business days, not guaranteed.</p>
     <div className="econ-grid"><label className="econ-field">Submission category<select aria-label="Submission category" value={submission.feeEligibility?.category||''} onChange={e=>changeEligibility('category',e.target.value)}><option value="">Choose category</option><option value="pokemon">Pokémon</option><option value="sports">Sports</option></select></label><label className="econ-field">Cards in this service submission<input aria-label="Cards in this service submission" type="number" min="1" step="1" value={submission.feeEligibility?.submissionCount||''} onChange={e=>changeEligibility('submissionCount',e.target.value)}/></label>{tier.maxDeclaredValue!==null&&<label className="econ-field">Declared card value (USD assumption)<input aria-label="Declared card value (USD assumption)" type="number" min="0" step="0.01" value={submission.feeEligibility?.declaredValue||''} onChange={e=>changeEligibility('declaredValue',e.target.value)}/></label>}</div>
     <details><summary>Published eligibility &amp; source details</summary><p className="econ-note">US direct card grading only, not dual autograph services. Minimum quantity: {tier.minimumCards||'not stated'}. Membership: {tier.membership.replace(/_/g,' ')}. Effective date: {tier.effectiveDate||'not stated'}. {tier.notes}</p>{tier.sourceIds.map(id=><p key={id} className="econ-source"><a href={FEE_REFERENCE.sources[id].url} target="_blank" rel="noopener noreferrer">Official PSA source</a> · {FEE_REFERENCE.sources[id].notes}</p>)}</details>
     {['collector_account','collectors_club'].includes(tier.membership)&&<label className="econ-check"><input aria-label="Required membership confirmed" type="checkbox" checked={submission.feeEligibility?.member===true} onChange={e=>changeEligibility('member',e.target.checked)}/>I have the required membership/account.</label>}
     <label className="econ-check"><input aria-label="Submission requirements confirmed" type="checkbox" checked={submission.feeEligibility?.requirementsConfirmed===true} onChange={e=>changeEligibility('requirementsConfirmed',e.target.checked)}/>I reviewed PSA’s card eligibility, submission and current availability requirements. This is my confirmation, not independent card verification.</label>
     <button className="econ-button secondary" type="button" disabled={!eligibility.allowed} onClick={()=>setSubmission(s=>({...s,serviceTier:tier.tier,costs:{...s.costs,gradingFee:publishedFeeInput(common,s)}}))}>Use published grading fee</button>
     {!eligibility.allowed&&<p className="econ-message" role="status">{eligibility.reasons.map(x=>referenceReasons[x]||'Check the published submission requirements.').join(' ')}</p>}
     {comparison?.overridden&&<p className="econ-note">Manual fee assumption{comparison.differs?' differs from the published reference':' — published reference is not active'}.</p>}
    </div>}
    <label className="econ-check"><input aria-label="Show lower grade scenarios" type="checkbox" checked={lower}
     onChange={e=>setLower(e.target.checked)}/>Include PSA 1–7 in the comparison</label>
    <table className="econ-table"><caption>Lifetime profit / loss and ROI</caption>
     <thead><tr><th scope="col">Grade</th><th scope="col">Graded net proceeds</th><th scope="col">Lifetime profit / loss</th><th scope="col">ROI</th></tr></thead>
     <tbody>{results.map(({grade,result})=><tr key={grade}><th scope="row">PSA {grade}</th>
      <td>{money(result.netSaleProceedsCents)}</td><td>{money(result.profitCents)}</td>
      <td>{result.roiPercent===null?'—':result.roiPercent.toFixed(2)+'%'}</td></tr>)}</tbody>
    </table>
    <p className="econ-note">Lifetime break-even resale: {money(baseline.breakEvenSalePriceCents)}. Lifetime results require purchase cost. ROI includes selling expenses.</p>
   </details>
  </div>
 </Container>;
}
