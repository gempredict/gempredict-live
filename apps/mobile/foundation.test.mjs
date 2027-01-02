import assert from 'node:assert/strict';
import test from 'node:test';
import { demoReports, getDemoReport } from './demoReports.mjs';
import { cohorts, compareManualScenarios } from './scenarios.mjs';

test('the development collection has resolvable synthetic reports and rejects unknown IDs', () => {
  assert.equal(new Set(demoReports.map(card => card.id)).size, demoReports.length);
  for (const card of demoReports) assert.equal(getDemoReport(card.id), card);
  assert.equal(getDemoReport('missing'), null);
  assert.equal(getDemoReport('constructor'), null);
});

test('the native worksheet reuses the existing grade comparison and break-even', () => {
  const scenarios = compareManualScenarios({ rawPrice: '40', gradingFee: '25', sellingPercent: '10',
    prices: { 'PSA 8': '60', 'PSA 9': '90' } });
  assert.deepEqual(cohorts, ['Raw', 'PSA 8', 'PSA 9', 'PSA 10']);
  assert.equal(scenarios[0].result.rawAlternativeNetCents, 3600);
  assert.equal(scenarios[0].result.incrementalBreakEvenSalePriceCents, 6778);
  assert.deepEqual(scenarios.map(({result}) => result.incrementalBenefitCents), [-700, 2000, null]);
});

test('blank price assumptions leave financial estimates unavailable', () => {
  for (const { result } of compareManualScenarios({})) {
    assert.equal(result.rawAlternativeNetCents, null);
    assert.equal(result.incrementalBreakEvenSalePriceCents, null);
    assert.equal(result.incrementalBenefitCents, null);
  }
});
