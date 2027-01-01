import {SCENARIO_CURRENCIES, validScenarioCost} from './gradingScenarios.mjs';

const key = 'gempredict.grading-costs.v1';
const rawFields = ['rawSellingPercent', 'rawSellingFixedFee'];
const gradedFields = ['gradingFee', 'sellingPercent', 'sellingFixedFee'];

function costFields(source, fields) {
  return Object.fromEntries(fields.flatMap(field => {
    const input = source?.[field];
    return input?.basis === 'user_supplied' && !input.source &&
      validScenarioCost(input.value, field.endsWith('Percent'))
      ? [[field, {value: input.value, basis: 'user_supplied'}]] : [];
  }));
}

export function gradingCostPreferences(common, costs) {
  const raw = costFields(common, rawFields);
  const graded = costFields(costs, gradedFields);
  return SCENARIO_CURRENCIES.includes(common?.currency) &&
    (Object.keys(raw).length || Object.keys(graded).length) ? {raw, graded} : null;
}

function storageKey(owner, currency) {
  return typeof owner === 'string' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(owner) &&
    SCENARIO_CURRENCIES.includes(currency) ? `${key}.${owner}.${currency}` : null;
}

export function readGradingCosts(storage, owner, currency) {
  const id = storageKey(owner, currency);
  if (!id) return null;
  try {
    const saved = JSON.parse(storage.getItem(id));
    return gradingCostPreferences({currency, ...costFields(saved?.raw, rawFields)}, saved?.graded);
  } catch {
    return null;
  }
}

export function saveGradingCosts(storage, owner, common, costs) {
  const id = storageKey(owner, common?.currency);
  const saved = gradingCostPreferences(common, costs);
  if (!id || !saved) return false;
  try {
    storage.setItem(id, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

export function clearGradingCosts(storage, owner, currency) {
  const id = storageKey(owner, currency);
  if (!id) return false;
  try {
    storage.removeItem(id);
    return true;
  } catch {
    return false;
  }
}
