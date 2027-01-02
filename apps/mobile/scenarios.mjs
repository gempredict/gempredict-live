import { calculateGradingScenario, EXTRA_COSTS } from '../../lib/gradingScenarios.mjs';

export const cohorts = Object.freeze(['Raw', 'PSA 8', 'PSA 9', 'PSA 10']);

export function compareManualScenarios({ rawPrice, gradingFee, sellingPercent, prices }) {
  const common = { currency: 'USD', rawSalePrice: rawPrice, rawSellingPercent: sellingPercent,
    rawSellingFixedFee: '0', rawOtherSellingExpenses: '0' };
  const costs = { ...Object.fromEntries(EXTRA_COSTS.map(key => [key, '0'])), gradingFee, sellingPercent };
  return cohorts.slice(1).map(cohort => ({
    cohort,
    result: calculateGradingScenario(common, {
      provider: 'PSA', grade: cohort.slice(4), batchCount: '1', cardIndex: '1', costs,
      gradedSalePrice: prices?.[cohort],
    }),
  }));
}
