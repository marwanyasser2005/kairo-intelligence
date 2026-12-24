import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateImpactMetric,
  calculateImpactPortfolio,
  type ImpactAction,
  type ImpactMeasurement,
} from '../services/impactVerification';

const action: ImpactAction = {
  title: 'Optimise cooling schedule',
  owner: 'Facility manager',
  startedAt: '2026-08-01',
  scope: 'Building A',
  notes: 'Equivalent occupancy',
};

const measurement: ImpactMeasurement = {
  id: 'energy-1',
  metric: 'energy',
  baselineValue: 1200,
  baselineDays: 30,
  followUpValue: 900,
  followUpDays: 30,
  unitCost: 2,
  baselineEvidence: 'invoice-baseline-001',
  followUpEvidence: 'invoice-followup-002',
  sameScope: true,
  baselineStart: '2025-08-01',
  followUpStart: '2026-08-01',
};

test('normalises periods and calculates transparent savings', () => {
  const result = calculateImpactMetric(measurement, action);
  assert.ok(result);
  assert.equal(result.baselineDaily, 40);
  assert.equal(result.followUpDaily, 30);
  assert.equal(result.savedDuringFollowUp, 300);
  assert.equal(result.annualizedSaving, null);
  assert.deepEqual(result.issues, []);
  assert.equal(result.percentChange, 25);
  assert.equal(result.financialSaving, 600);
  assert.equal(result.evidenceScore, 100);
  assert.equal(result.status, 'documented');
});

test('compares unequal periods using daily intensity', () => {
  const result = calculateImpactMetric(
    { ...measurement, baselineValue: 1400, baselineDays: 28, followUpValue: 700, followUpDays: 20 },
    action,
  );
  assert.ok(result);
  assert.equal(result.baselineDaily, 50);
  assert.equal(result.followUpDaily, 35);
  assert.equal(result.savedDuringFollowUp, 300);
  assert.equal(result.percentChange, 30);
});

test('rejects invalid baselines instead of fabricating a result', () => {
  assert.equal(calculateImpactMetric({ ...measurement, baselineValue: 0 }, action), null);
  assert.equal(calculateImpactMetric({ ...measurement, followUpValue: -1 }, action), null);
});

test('marks a portfolio repeatable only with positive, complete evidence', () => {
  const complete = calculateImpactPortfolio([measurement], action);
  assert.equal(complete.repeatable, true);

  const incomplete = calculateImpactPortfolio(
    [{ ...measurement, followUpEvidence: '', sameScope: false }],
    action,
  );
  assert.equal(incomplete.repeatable, false);
  assert.ok(incomplete.averageEvidence < 85);
});


const scoreOf = (overrides: Partial<ImpactMeasurement>) => {
  const result = calculateImpactMetric({ ...measurement, ...overrides }, action);
  assert.ok(result);
  return result;
};

test('a summer-to-winter drop is never presented as proven savings', () => {
  const result = scoreOf({
    baselineStart: '2026-07-01',
    followUpStart: '2027-01-01',
    baselineValue: 1000,
    followUpValue: 400,
  });
  assert.deepEqual(result.issues, ['season-mismatch']);
  assert.equal(result.status, 'indicative');
});

test('season matching wraps around the new year', () => {
  assert.deepEqual(scoreOf({ baselineStart: '2024-12-20', followUpStart: '2027-01-05' }).issues, []);
});

test('placeholder, duplicate or missing evidence stays indicative', () => {
  assert.equal(scoreOf({ baselineEvidence: 'abc', followUpEvidence: 'abc' }).status, 'indicative');
  assert.ok(scoreOf({ followUpEvidence: 'invoice-baseline-001' }).issues.includes('same-evidence'));
  assert.equal(scoreOf({ followUpEvidence: 'invoice-baseline-001' }).status, 'indicative');
  assert.deepEqual(scoreOf({ baselineEvidence: 'فاتورة ٤٤١٢' }).issues, []);
});

test('records without dates, or measured in the wrong order, stay indicative', () => {
  assert.deepEqual(scoreOf({ baselineStart: undefined }).issues, ['missing-dates']);
  assert.equal(scoreOf({ baselineStart: undefined }).status, 'indicative');
  assert.ok(scoreOf({ followUpStart: '2026-07-20' }).issues.includes('wrong-order'));
});

test('a week of data is supported at most', () => {
  const result = scoreOf({ baselineDays: 7, followUpDays: 7 });
  assert.deepEqual(result.issues, ['short-period']);
  assert.equal(result.status, 'supported');
});

test('annual savings are only reported from full-year periods', () => {
  const result = scoreOf({ baselineDays: 365, followUpDays: 365, baselineValue: 14600, followUpValue: 10950 });
  assert.equal(result.annualizedSaving, 3650);
});

test('financial savings are net and never double count a cost reading', () => {
  const worse = { ...measurement, id: 'water-1', metric: 'water' as const, baselineValue: 100, followUpValue: 200, unitCost: 1 };
  assert.equal(calculateImpactPortfolio([measurement, worse], action).totalFinancialSaving, 500);
  const cost = { ...measurement, id: 'cost-1', metric: 'cost' as const, baselineValue: 2400, followUpValue: 1800 };
  assert.equal(calculateImpactPortfolio([measurement, cost], action).totalFinancialSaving, 600);
});

test('rejects invalid costs and overflowing calculations', () => {
  for (const unitCost of [NaN, Infinity, -1]) {
    assert.equal(calculateImpactMetric({ ...measurement, unitCost }, action), null);
  }
  assert.equal(calculateImpactMetric({ ...measurement, baselineValue: Number.MAX_VALUE }, action), null);
});

test('portfolio is not repeatable when an invalid measurement is excluded', () => {
  const result = calculateImpactPortfolio([measurement, { ...measurement, baselineValue: 0 }], action);
  assert.equal(result.results.length, 1);
  assert.equal(result.repeatable, false);
});

test('portfolio requires comparable scope for every measurement', () => {
  const result = calculateImpactPortfolio([measurement, measurement, { ...measurement, sameScope: false }], action);
  assert.equal(result.repeatable, false);
});

test('one weak metric blocks repeatability even when the average is high', () => {
  const weak = { ...measurement, followUpStart: '2026-12-01' };
  const result = calculateImpactPortfolio([measurement, measurement, measurement, weak], action);
  assert.ok(result.averageEvidence >= 85);
  assert.equal(result.repeatable, false);
});
