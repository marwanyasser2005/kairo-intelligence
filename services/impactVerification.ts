export type ImpactMetricId = 'energy' | 'water' | 'food' | 'carbon' | 'cost';

export interface ImpactMetricDefinition {
  id: ImpactMetricId;
  unit: string;
  label: { ar: string; en: string };
  annualUnit: string;
}

export interface ImpactMeasurement {
  id: string;
  metric: ImpactMetricId;
  baselineValue: number;
  baselineDays: number;
  followUpValue: number;
  followUpDays: number;
  unitCost?: number;
  baselineEvidence: string;
  followUpEvidence: string;
  sameScope: boolean;
  /** First day of each period (YYYY-MM-DD). Absent in records saved before 2026-12. */
  baselineStart?: string;
  followUpStart?: string;
}

/** Why a comparison cannot reach a higher evidence level. */
export type ImpactIssue =
  | 'weak-baseline-evidence'
  | 'weak-follow-up-evidence'
  | 'same-evidence'
  | 'scope-differs'
  | 'missing-dates'
  | 'wrong-order'
  | 'season-mismatch'
  | 'short-period'
  | 'action-incomplete';

export interface ImpactAction {
  title: string;
  owner: string;
  startedAt: string;
  scope: string;
  notes: string;
}

export interface VerifiedMetricResult {
  id: string;
  metric: ImpactMetricId;
  unit: string;
  baselineDaily: number;
  followUpDaily: number;
  savedDuringFollowUp: number;
  /** Null unless both periods cover about a full year; a short saving is not multiplied up. */
  annualizedSaving: number | null;
  percentChange: number;
  financialSaving: number;
  evidenceScore: number;
  status: 'documented' | 'supported' | 'indicative';
  issues: ImpactIssue[];
}

export const IMPACT_METRICS: ImpactMetricDefinition[] = [
  { id: 'energy', unit: 'kWh', annualUnit: 'kWh/year', label: { ar: 'الطاقة', en: 'Energy' } },
  { id: 'water', unit: 'm³', annualUnit: 'm³/year', label: { ar: 'المياه', en: 'Water' } },
  { id: 'food', unit: 'kg', annualUnit: 'kg/year', label: { ar: 'هدر الغذاء', en: 'Food waste' } },
  { id: 'carbon', unit: 'kg CO₂e', annualUnit: 'kg CO₂e/year', label: { ar: 'الانبعاثات', en: 'Emissions' } },
  { id: 'cost', unit: 'EGP', annualUnit: 'EGP/year', label: { ar: 'التكلفة المباشرة', en: 'Direct cost' } },
];

const finitePositive = (value: number) => Number.isFinite(value) && value > 0;
const round = (value: number, precision = 2) => {
  const multiplier = 10 ** precision;
  return Math.round((value + Number.EPSILON) * multiplier) / multiplier;
};

const DAY_MS = 86_400_000;
const MIN_DOCUMENTED_DAYS = 28;
const FULL_YEAR_DAYS = 330;
/** Periods whose midpoints are further apart in the calendar differ in cooling load. */
const MAX_SEASON_GAP_DAYS = 31;

/**
 * The reference is free text, so this cannot prove a document exists. It only
 * rejects entries that cannot point at one: an invoice or meter reference has
 * a number and more than a few characters.
 */
const isTraceableReference = (value: string) => {
  const text = value.trim();
  return text.length >= 5 && /\p{N}/u.test(text);
};

const parseDay = (value: string | undefined) => {
  const time = value ? Date.parse(`${value}T00:00:00Z`) : Number.NaN;
  return Number.isFinite(time) ? time : null;
};

/** Distance between two dates within the year, ignoring which year (0-182). */
const calendarGapDays = (first: number, second: number) => {
  const gap = (Math.abs(first - second) / DAY_MS) % 365.25;
  return Math.min(gap, 365.25 - gap);
};

export const findImpactIssues = (
  measurement: ImpactMeasurement,
  action: ImpactAction,
): ImpactIssue[] => {
  const issues: ImpactIssue[] = [];
  const baselineReference = measurement.baselineEvidence.trim();
  const followUpReference = measurement.followUpEvidence.trim();
  if (!isTraceableReference(baselineReference)) issues.push('weak-baseline-evidence');
  if (!isTraceableReference(followUpReference)) issues.push('weak-follow-up-evidence');
  if (baselineReference && baselineReference === followUpReference) issues.push('same-evidence');
  if (!measurement.sameScope) issues.push('scope-differs');

  const baselineStart = parseDay(measurement.baselineStart);
  const followUpStart = parseDay(measurement.followUpStart);
  const actionStart = parseDay(action.startedAt);
  if (baselineStart === null || followUpStart === null) {
    issues.push('missing-dates');
  } else {
    const baselineEnd = baselineStart + measurement.baselineDays * DAY_MS;
    if (
      baselineEnd > followUpStart ||
      (actionStart !== null && (baselineEnd > actionStart || followUpStart < actionStart))
    ) {
      issues.push('wrong-order');
    }
    const coversFullYear =
      Math.min(measurement.baselineDays, measurement.followUpDays) >= FULL_YEAR_DAYS;
    const midpointGap = calendarGapDays(
      baselineStart + (measurement.baselineDays * DAY_MS) / 2,
      followUpStart + (measurement.followUpDays * DAY_MS) / 2,
    );
    if (measurement.metric !== 'food' && !coversFullYear && midpointGap > MAX_SEASON_GAP_DAYS) {
      issues.push('season-mismatch');
    }
  }

  if (Math.min(measurement.baselineDays, measurement.followUpDays) < MIN_DOCUMENTED_DAYS) {
    issues.push('short-period');
  }
  if (!action.title.trim() || !action.owner.trim() || !action.scope.trim() || actionStart === null) {
    issues.push('action-incomplete');
  }
  return issues;
};

/** Any of these makes the before/after difference unusable as proof. */
const BLOCKING_ISSUES: ReadonlySet<ImpactIssue> = new Set<ImpactIssue>([
  'weak-baseline-evidence',
  'weak-follow-up-evidence',
  'same-evidence',
  'scope-differs',
  'missing-dates',
  'wrong-order',
  'season-mismatch',
]);

/**
 * Completeness of the evidence record, not a probability that the saving is
 * real. A blocking issue caps it below "supported"; any other issue caps it
 * below "documented".
 */
export const calculateEvidenceScore = (
  measurement: ImpactMeasurement,
  action: ImpactAction,
) => {
  const issues = findImpactIssues(measurement, action);
  const has = (issue: ImpactIssue) => issues.includes(issue);
  let score = 0;
  if (!has('weak-baseline-evidence')) score += 20;
  if (!has('weak-follow-up-evidence') && !has('same-evidence')) score += 20;
  if (!has('scope-differs')) score += 15;
  if (!has('missing-dates') && !has('wrong-order') && !has('season-mismatch')) score += 25;
  if (!has('short-period')) score += 10;
  if (!has('action-incomplete')) score += 10;
  if (issues.some((issue) => BLOCKING_ISSUES.has(issue))) return Math.min(score, 55);
  return issues.length > 0 ? Math.min(score, 80) : score;
};

export const calculateImpactMetric = (
  measurement: ImpactMeasurement,
  action: ImpactAction,
): VerifiedMetricResult | null => {
  if (
    !finitePositive(measurement.baselineValue) ||
    !finitePositive(measurement.baselineDays) ||
    !Number.isFinite(measurement.followUpValue) ||
    measurement.followUpValue < 0 ||
    !finitePositive(measurement.followUpDays) ||
    (measurement.unitCost !== undefined && (!Number.isFinite(measurement.unitCost) || measurement.unitCost < 0))
  ) {
    return null;
  }

  const definition = IMPACT_METRICS.find((item) => item.id === measurement.metric);
  if (!definition) return null;

  const baselineDaily = measurement.baselineValue / measurement.baselineDays;
  const followUpDaily = measurement.followUpValue / measurement.followUpDays;
  const dailySaving = baselineDaily - followUpDaily;
  const savedDuringFollowUp = dailySaving * measurement.followUpDays;
  const annualizedSaving =
    Math.min(measurement.baselineDays, measurement.followUpDays) >= FULL_YEAR_DAYS
      ? round(dailySaving * 365)
      : null;
  const percentChange = (dailySaving / baselineDaily) * 100;
  const financialSaving =
    measurement.metric === 'cost'
      ? savedDuringFollowUp
      : savedDuringFollowUp * Math.max(0, measurement.unitCost ?? 0);
  // annualizedSaving is legitimately null for periods shorter than a year.
  const derived = [baselineDaily, followUpDaily, savedDuringFollowUp, annualizedSaving ?? 0, percentChange, financialSaving];
  if (baselineDaily <= 0 || !derived.every((value) => Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER / 100)) {
    return null;
  }
  const issues = findImpactIssues(measurement, action);
  const evidenceScore = calculateEvidenceScore(measurement, action);

  return {
    id: measurement.id,
    metric: measurement.metric,
    unit: definition.unit,
    baselineDaily: round(baselineDaily),
    followUpDaily: round(followUpDaily),
    savedDuringFollowUp: round(savedDuringFollowUp),
    annualizedSaving,
    percentChange: round(percentChange, 1),
    financialSaving: round(financialSaving),
    evidenceScore,
    status:
      evidenceScore >= 85
        ? 'documented'
        : evidenceScore >= 60
          ? 'supported'
          : 'indicative',
    issues,
  };
};

export const calculateImpactPortfolio = (
  measurements: ImpactMeasurement[],
  action: ImpactAction,
) => {
  const results = measurements
    .map((measurement) => calculateImpactMetric(measurement, action))
    .filter((result): result is VerifiedMetricResult => Boolean(result));
  const positiveResults = results.filter((result) => result.savedDuringFollowUp > 0);
  const averageEvidence = results.length
    ? Math.round(results.reduce((sum, result) => sum + result.evidenceScore, 0) / results.length)
    : 0;

  return {
    results,
    positiveResults: positiveResults.length,
    averageEvidence,
    // Net of any metric that got worse. A direct cost reading already contains
    // the priced energy/water saving, so the two are never added together.
    totalFinancialSaving: round(
      (results.some((result) => result.metric === 'cost')
        ? results.filter((result) => result.metric === 'cost')
        : results
      ).reduce((sum, result) => sum + result.financialSaving, 0),
    ),
    repeatable:
      results.length > 0 &&
      results.length === measurements.length &&
      positiveResults.length === results.length &&
      // Checked per result: an average would let strong metrics hide a weak one.
      results.every((result) => result.status === 'documented'),
  };
};

