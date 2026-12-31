import {SCENARIO_CURRENCIES} from './gradingScenarios.mjs';

const key = 'gempredict.report-resume.v1';
const ttl = 30 * 60_000;
const reportId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const commonFields = ['acquisitionCost','rawSalePrice','rawSellingPercent','rawSellingFixedFee','rawOtherSellingExpenses'];
const costFields = ['gradingFee','declaredValueSurcharge','outboundShipping','returnShipping','insurance','handling','sellingPercent','sellingFixedFee','otherSellingExpenses'];
const grades = Array.from({length:10},(_,i)=>String(i+1));
const numeric = value => typeof value==='string' && /^(?:\d{0,10}(?:\.\d{0,4})?)$/.test(value);
const starterValues={gradingFee:'25',rawSellingPercent:'10',sellingPercent:'10'};
const manualFields = (source, fields) => Object.fromEntries(fields.flatMap(field=>{
  const item=source?.[field];
  if (item?.source==='illustrative_starter' && item.basis==='assumed' && Object.hasOwn(starterValues,field) && starterValues[field]===item.value)
    return [[field,{value:item.value,basis:'assumed',source:'illustrative_starter'}]];
  return (item?.basis==='user_supplied'||item?.basis==='assumed'&&item.value==='0') && !item.source && numeric(item.value)
    ? [[field,{value:item.value,basis:item.basis}]] : [];
}));

export function manualWorksheet({step,common,submission,prices,lower,advanced}={}) {
  return {
    step:[0,1,2].includes(step)?step:0,
    common:{currency:SCENARIO_CURRENCIES.includes(common?.currency)?common.currency:'USD',...manualFields(common,commonFields)},
    submission:{
      costs:manualFields(submission?.costs,costFields),
      ...Object.fromEntries(['batchCount','cardIndex'].flatMap(field=>numeric(submission?.[field])?[[field,submission[field]]]:[])),
    },
    prices:Object.fromEntries(grades.flatMap(grade=>numeric(prices?.[grade])?[[grade,prices[grade]]]:[])),
    lower:lower===true,
    advanced:advanced===true,
  };
}

export function reportResumeStorage() {
  try { return window.sessionStorage; } catch { return null; }
}

export function clearReportResume(storage) {
  try { storage.removeItem(key); } catch {}
}

export function readReportResume(storage,owner,now=Date.now()) {
  try {
    const raw=storage.getItem(key);
    if (!raw) return null;
    const value=JSON.parse(raw);
    if (!owner || value?.owner!==owner || !reportId.test(value?.id) ||
        !Number.isFinite(value.expiresAt) || value.expiresAt<=now || value.expiresAt>now+ttl) {
      clearReportResume(storage);
      return null;
    }
    return {id:value.id,owner,expiresAt:value.expiresAt,...preferences(value)};
  } catch { clearReportResume(storage); return null; }
}

function preferences(value) {
  const cohort=['Raw','PSA 8','PSA 9','PSA 10'].includes(value.cohort)?value.cohort:'Raw';
  const lookback=[7,14,30].includes(value.lookback)?value.lookback:7;
  return {cohort,lookback,economics:value.economics===true,worksheet:manualWorksheet(value.worksheet)};
}

export function startReportResume(storage,owner,id,now=Date.now()) {
  if (!owner || !reportId.test(id)) return;
  try { storage.setItem(key,JSON.stringify({owner,id,expiresAt:now+ttl})); } catch {}
}

export function updateReportResume(storage,owner,id,patch,now=Date.now()) {
  const current=readReportResume(storage,owner,now);
  if (current?.id!==id) return;
  try { storage.setItem(key,JSON.stringify({...current,...preferences({...current,...patch})})); } catch {}
}
