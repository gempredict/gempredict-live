export const tierIds = Object.freeze(['free', 'collector', 'pro']);
export const defaultPlans = Object.freeze({
  free: Object.freeze({ name: 'Free', priceCents: 0, scans: 2, capMicros: 150000 }),
  collector: Object.freeze({ name: 'Collector', priceCents: 499, scans: 10, capMicros: 750000 }),
  pro: Object.freeze({ name: 'Pro', priceCents: 999, scans: 25, capMicros: 1875000 }),
});

export const defaultPolicy = Object.freeze({
  plans: defaultPlans,
  perScanMicros: 75000,
  siteMonthlyMicros: 25000000,
});

const bounded = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;

export function validatePolicy(input) {
  if (!input?.plans || Object.keys(input.plans).length !== tierIds.length ||
      !bounded(input.perScanMicros, 1, 5000000) || !bounded(input.siteMonthlyMicros, 0, 1000000000)) {
    throw Error('invalid_sandbox_policy');
  }
  const plans = Object.fromEntries(tierIds.map(id => {
    const p = input.plans[id];
    if (!p || !bounded(p.priceCents, 0, 999999) || (id === 'free' && p.priceCents !== 0) ||
        !bounded(p.scans, 0, 1000) || !bounded(p.capMicros, 0, 1000000000)) {
      throw Error('invalid_sandbox_policy');
    }
    return [id, Object.freeze({ name: defaultPlans[id].name, priceCents: p.priceCents, scans: p.scans, capMicros: p.capMicros })];
  }));
  return Object.freeze({ plans: Object.freeze(plans), perScanMicros: input.perScanMicros, siteMonthlyMicros: input.siteMonthlyMicros });
}

export const publicPlans = plans => tierIds.map(id => ({ id, name: plans[id].name, priceCents: plans[id].priceCents, scans: plans[id].scans }));
