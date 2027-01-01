// Explicitly synthetic arithmetic. No current provider fees/prices/policies.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GRADING_PROVIDERS,calculateGradingScenario,allocateBatchCents,syntheticScenarioExample,MAX_CENTS} from '../lib/gradingScenarios.mjs';
import {protectFinancialReport,FINANCIAL_FIELDS} from '../lib/financialSafety.mjs';
const example=()=>syntheticScenarioExample();
const calc=(c={},s={},costs={})=>{const e=example();return calculateGradingScenario({...e.common,...c},{...e.scenarios[0],...s,costs:{...e.scenarios[0].costs,...costs}});};
test('all five provider scenarios use independently hand-calculated example with no implied provider schedule',()=>{
 const e=example();assert.deepEqual(e.scenarios.map(s=>s.provider),['PSA','BGS','CGC','SGC','TAG']);
 for(const s of e.scenarios){const r=calculateGradingScenario(e.common,s);assert.equal(r.status,'calculated');assert.equal(r.gradingInvestmentCents,3500);assert.equal(r.upfrontInvestmentCents,13500);assert.equal(r.totalInvestmentCents,16500);assert.equal(r.sellingPercentageFeeCents,2500);assert.equal(r.netSaleProceedsCents,22000);assert.equal(r.profitCents,8500);assert.equal(r.rawAlternativeNetCents,10300);assert.equal(r.incrementalBenefitCents,8200);assert.equal(r.breakEvenSalePriceCents,15556);assert.equal(r.incrementalBreakEvenSalePriceCents,15889);assert.ok(Math.abs(r.roiPercent-100*85/165)<1e-10);assert.equal(r.expectedValue,null);assert.equal(r.recommendation,null);assert.equal(r.verifiedMarketValue,false);assert.ok(Object.values(r.inputs).every(v=>v.basis==='assumed'));}
});
test('shipping allocations sum to each batch total without gaining or losing cents',()=>{
 for(const count of [1,2,3,7,100])for(const total of [0,1,2,101,1000,10001])assert.equal(Array.from({length:count},(_,i)=>allocateBatchCents(total,count,i+1)).reduce((a,b)=>a+b,0),total);
 assert.deepEqual([1,2,3].map(i=>allocateBatchCents(1000,3,i)),[334,333,333]);assert.throws(()=>allocateBatchCents(10,0,1));assert.throws(()=>allocateBatchCents(10,2,3));
 const a=calc({}, {batchCount:'3',cardIndex:'1'},{outboundShipping:'10'}),b=calc({}, {batchCount:'3',cardIndex:'3'},{outboundShipping:'10'});assert.equal(a.allocationCents.outboundShipping,334);assert.equal(b.allocationCents.outboundShipping,333);
});
test('negative outcomes, percentage plus fixed fees, and zero investment have defined results',()=>{
 const r=calc({}, {gradedSalePrice:'50'});assert.equal(r.netSaleProceedsCents,4000);assert.equal(r.profitCents,-9500);assert.equal(r.incrementalBenefitCents,-9800);assert.ok(r.roiPercent<0);
 const free=calc({acquisitionCost:'0'},{gradedSalePrice:'0'},{gradingFee:'0',declaredValueSurcharge:'0',outboundShipping:'0',returnShipping:'0',insurance:'0',handling:'0',sellingFixedFee:'0',otherSellingExpenses:'0',sellingPercent:'0'});assert.equal(free.totalInvestmentCents,0);assert.equal(free.profitCents,0);assert.equal(free.roiPercent,null);assert.equal(free.roiUnavailableReason,'zero_investment');assert.equal(free.breakEvenSalePriceCents,0);
});
test('acquisition basis changes lifetime return, not grading benefit versus today’s raw sale',()=>{
 const a=calc({acquisitionCost:'1'}),b=calc({acquisitionCost:'500'});assert.equal(a.incrementalBenefitCents,b.incrementalBenefitCents);assert.equal(a.incrementalBreakEvenSalePriceCents,b.incrementalBreakEvenSalePriceCents);assert.notEqual(a.profitCents,b.profitCents);assert.notEqual(a.breakEvenSalePriceCents,b.breakEvenSalePriceCents);
 const unknown=calc({acquisitionCost:''});assert.equal(unknown.profitCents,null);assert.equal(unknown.totalInvestmentCents,null);assert.equal(unknown.incrementalBenefitCents,8200);
});
test('missing inputs do not default to zero; available ledgers still calculate independently',()=>{
 const r=calc({}, {}, {insurance:''});assert.equal(r.gradingInvestmentCents,null);assert.equal(r.profitCents,null);assert.equal(r.netSaleProceedsCents,22000);assert.equal(r.status,'incomplete');assert.ok(r.issues.some(i=>i.field==='insurance'));
 const noPrice=calc({}, {gradedSalePrice:''});assert.equal(noPrice.profitCents,null);assert.equal(noPrice.breakEvenSalePriceCents,15556);
 const raw=calc({rawSalePrice:''});assert.equal(raw.incrementalBenefitCents,null);assert.equal(raw.profitCents,8500);
});
test('fees of 100 percent cannot imply a finite profitable break-even; invalid fees/costs reject',()=>{
 const r=calc({}, {}, {sellingPercent:'100'});assert.equal(r.breakEvenSalePriceCents,null);assert.equal(r.breakEvenUnavailableReason,'selling_fee_retains_no_proceeds');assert.equal(r.netSaleProceedsCents,-500);
 for(const v of ['-1','100.01','NaN','Infinity','1e3','10.001'])assert.ok(calc({}, {}, {sellingPercent:v}).issues.some(i=>i.field==='sellingPercent'));
 for(const v of ['-0.01','NaN','1.001',String(MAX_CENTS),' '])assert.equal(calc({}, {}, {gradingFee:v}).gradingInvestmentCents,null);
 assert.equal(calc({}, {batchCount:'0'}).gradingInvestmentCents,null);assert.equal(calc({}, {batchCount:'1.5'}).gradingInvestmentCents,null);
});
test('break-even is the first nonnegative-profit cent under exact rounded variable/fixed fees',()=>{
 for(const pct of ['0','2.9','12.35','99.99']){
  const r=calc({}, {}, {sellingPercent:pct});const at=calc({}, {gradedSalePrice:(r.breakEvenSalePriceCents/100).toFixed(2)},{sellingPercent:pct});assert.ok(at.profitCents>=0);if(r.breakEvenSalePriceCents>0)assert.ok(calc({}, {gradedSalePrice:((r.breakEvenSalePriceCents-1)/100).toFixed(2)},{sellingPercent:pct}).profitCents<0);
 }
 const half=calc({}, {gradedSalePrice:'0.05'},{sellingPercent:'10'});assert.equal(half.sellingPercentageFeeCents,1);
});
test('manual provenance and currencies are explicit; client claims cannot create verified schedules or expected values',()=>{
 const bad=calc({}, {}, {gradingFee:{value:'25',basis:'verified_schedule',date:'2026-11-08',source:'claimed'}});assert.equal(bad.gradingInvestmentCents,null);assert.ok(bad.issues.some(i=>i.reason==='unsupported_provenance'));
 assert.equal(calc({currency:'JPY'}).profitCents,null);assert.equal(calc({}, {provider:'OTHER'}).profitCents,null);
 const r=calc({}, {probability:1,grade:'10',identityConfidence:99});assert.equal(r.expectedValue,null);assert.equal(r.verifiedMarketValue,false);assert.equal(r.recommendation,null);assert.equal(calc({}, {turnaroundDays:'-1'}).turnaroundDays,null);
});
test('scenario calculations are immutable and cannot authorize protected reports or change identity/condition data',()=>{
 const e=example(),before=structuredClone(e);const r=calculateGradingScenario(e.common,e.scenarios[0]);assert.deepEqual(e,before);
 const identity={subject:'Synthetic card',cardNumber:'PA-JD'},condition={visualObservations:[],inspectedSides:['front']};const safe=protectFinancialReport({canonicalCard:identity,identityV2:{category:'sports'},imageAnalysis:condition,manualScenario:r,financialDecision:{allowed:true},rawValue:999});assert.deepEqual(safe.canonicalCard,identity);assert.equal(safe.financialDecision.allowed,false);for(const k of FINANCIAL_FIELDS)assert.equal(safe[k],null);assert.equal(safe.imageAnalysis.worthGrading,null);assert.equal(r.kind,'manual_hypothetical_grading_scenario');
});

test('actual PSA workflow loads explicit synthetic inputs and recalculates editable prices without active other providers',async()=>{
 const {scenarioCalculatorInteraction}=await import('./helpers/renderReports.mjs');
 const ui=await scenarioCalculatorInteraction();let tree=ui.render();
 const button=text=>ui.nodes(tree,n=>n.type==='button'&&(typeof n.props.children==='string'?n.props.children:n.props.children?.join?.('')).includes(text))[0];
 assert.match(ui.html(tree),/Grading scenario calculator/);assert.equal(ui.nodes(tree,n=>n.type==='input'&&n.props.value==='250').length,0);
 button('Load synthetic example').props.onClick();tree=ui.render();
 const price=ui.nodes(tree,n=>n.type==='input'&&n.props['aria-label']==='PSA 10 hypothetical resale price')[0];price.props.onChange({target:{value:'50'}});
 tree=ui.render();let html=ui.html(tree);
 for(const label of ['Synthetic example loaded','-$95.00','$155.56','$158.89','PSA 8','PSA 9','PSA 10'])assert.ok(html.includes(label),label);
 assert.ok(!/Beckett|BGS|CGC|SGC|TAG/.test(html));
 ui.nodes(tree,n=>n.type==='input'&&n.props['aria-label']==='PSA 10 hypothetical resale price')[0].props.onChange({target:{value:''}});
 tree=ui.render();assert.equal(ui.nodes(tree,n=>n.type==='input'&&n.props['aria-label']==='PSA 10 hypothetical resale price')[0].props.value,'');
});

test('embedded calculator carries card and category and shows break-even without a graded resale assumption',async()=>{
 const {scenarioCalculatorInteraction}=await import('./helpers/renderReports.mjs');
 const ui=await scenarioCalculatorInteraction({}, {embedded:true,cardDescription:'Shohei Ohtani #700',cardCategory:'sports'});
 let tree=ui.render();
 const control=(type,test)=>ui.nodes(tree,node=>node.type===type&&test(node.props))[0];
 const set=(label,value)=>control('input',p=>p['aria-label']===label).props.onChange({target:{value}});
 assert.match(ui.html(tree),/Shohei Ohtani #700/);
 assert.doesNotMatch(ui.html(tree),/Card name or description|Load synthetic example/);
 set('Estimated raw resale price','50');
 set('Raw selling fee (%)','0');
 tree=ui.render();
 const tier=control('select',p=>p['aria-label']==='PSA service tier');
 tier.props.onChange({target:{value:tier.props.children[1][0].props.value}});
 tree=ui.render();
 assert.equal(control('select',p=>p['aria-label']==='Submission category').props.value,'sports');
 set('Submission fee per card','20');
 set('Graded selling fee (%)','10');

 tree=ui.render();
 assert.match(ui.html(tree),/\$77\.78/);
 assert.match(ui.html(tree),/Hypothetical resale by grade/);
});

test('MI4 clears imported medians on currency change without deleting manual acquisition costs',async()=>{
 const {scenarioCalculatorInteraction}=await import('./helpers/renderReports.mjs');
 const ui=await scenarioCalculatorInteraction({}, {embedded:true,marketAssumptions:{
  currency:'USD',condition:'near_mint',shipping:'excluded',tax:'excluded',rawSalePrice:'40',prices:{8:'60',9:'90',10:'140'},
 }});
 let tree=ui.render();
 const input=label=>ui.nodes(tree,node=>node.type==='input'&&node.props['aria-label']===label)[0];
 input('Original purchase price (optional)').props.onChange({target:{value:'20'}});
 tree=ui.render();
 assert.equal(input('Estimated raw resale price').props.value,'40');
 ui.nodes(tree,node=>node.type==='select'&&node.props['aria-label']==='Currency')[0].props.onChange({target:{value:'EUR'}});
 tree=ui.render();
 assert.equal(input('Estimated raw resale price').props.value,'');
 assert.equal(input('Original purchase price (optional)').props.value,'20');
 assert.doesNotMatch(ui.html(tree),/Qualified historical medians fill prices/);
});

test('MI6 automatic medians fill untouched fields without entering the report draft',async()=>{
 const {scenarioCalculatorInteraction}=await import('./helpers/renderReports.mjs');
 const {manualWorksheet}=await import('../lib/reportResume.mjs');
 const draft=manualWorksheet({common:{rawSalePrice:{value:'57',basis:'user_supplied'}}});
 const marketAssumptions={currency:'USD',condition:'near_mint',rawSalePrice:'40',prices:{9:'91',10:'120'}};
 const ui=await scenarioCalculatorInteraction({}, {embedded:true,marketAssumptions,resume:{initial:{worksheet:draft}}});
 let tree=ui.render();
 const input=label=>ui.nodes(tree,node=>node.type==='input'&&node.props['aria-label']===label)[0];
 assert.equal(input('Estimated raw resale price').props.value,'57');
 assert.equal(input('PSA 9 hypothetical resale price').props.value,'91');
 assert.equal(input('PSA 8 hypothetical resale price').props.value,'');
 input('PSA 9 hypothetical resale price').props.onChange({target:{value:''}});
 tree=ui.render();
 assert.equal(input('PSA 9 hypothetical resale price').props.value,'');
 assert.equal(input('PSA 10 hypothetical resale price').props.value,'120');
 const worksheet=manualWorksheet({common:{rawSalePrice:{value:'40',basis:'assumed',source:'completed_sales_median'}},prices:{10:{value:'120',basis:'assumed',source:'completed_sales_median'},9:''}});
 assert.equal(worksheet.common.rawSalePrice,undefined);
 assert.deepEqual(worksheet.prices,{9:''});
});

test('MI6 confirmed costs are isolated by account and currency and exclude individual card and market data',async()=>{
 const {saveGradingCosts,readGradingCosts,clearGradingCosts}=await import('../lib/gradingCostPreferences.mjs');
 const owner='10000000-0000-4000-8000-000000000001',other='10000000-0000-4000-8000-000000000002';
 const data=new Map();
 const storage={setItem:(key,value)=>data.set(key,value),getItem:key=>data.get(key),removeItem:key=>data.delete(key)};
 const manual=value=>({value,basis:'user_supplied'});
 assert.equal(saveGradingCosts(storage,owner,{currency:'USD',rawSellingPercent:manual('5'),rawSalePrice:manual('123')},{
  gradingFee:manual('22.50'),sellingFixedFee:manual('0'),sellingPercent:manual('101'),
  outboundShipping:manual('6'),otherSellingExpenses:manual('8'),
 }),true);
 assert.deepEqual(readGradingCosts(storage,owner,'USD'),{
  raw:{rawSellingPercent:manual('5')},graded:{gradingFee:manual('22.50'),sellingFixedFee:manual('0')},
 });
 for(const [account,currency] of [[other,'USD'],[owner,'CAD'],[null,'USD']])assert.equal(readGradingCosts(storage,account,currency),null);
 assert.equal(saveGradingCosts(storage,owner,{currency:'USD'},{
  gradingFee:{value:'25',basis:'assumed',source:'illustrative_starter'},
  sellingPercent:{value:'10',basis:'published_reference'},
 }),false);
 assert.equal(clearGradingCosts(storage,owner,'USD'),true);
 assert.equal(readGradingCosts(storage,owner,'USD'),null);
});
