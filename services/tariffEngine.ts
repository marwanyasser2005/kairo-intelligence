import {
  DEFAULT_COMMERCIAL_KWH_PRICE_EGP,
  EGYPT_RESIDENTIAL_ELECTRICITY_SLABS,
  ELECTRICITY_GRID_CARBON_KG_PER_KWH,
  WATER_BLENDED_RATE_EGP_PER_M3,
  WATER_CARBON_KG_PER_M3,
  calculateEgyptianElectricBill,
  slabBaseCost,
  type EgyptianElectricitySlab,
} from '../utils/calculations';
import type { EnergyAnalysisInputs, WaterAnalysisInputs } from '../types';
import { reviewBillExtraction } from './billExtraction';

export type Language = 'ar' | 'en';

export interface AnalysisFacts {
  /** Where the consumption figure came from, so the UI can be honest about certainty. */
  source: 'ocr' | 'meter' | 'bill-inversion' | 'assumption';
  sourceLabel: { ar: string; en: string };
  methodology: { ar: string; en: string };
  /** Set when the inputs fail a physical plausibility check. */
  reviewRequired: boolean;
  warnings: Array<{ ar: string; en: string }>;
}

export interface ElectricityFacts extends AnalysisFacts {
  consumptionKwh: number;
  tier: number | null;
  averagePriceEgpPerKwh: number;
  monthlyCostEgp: number;
  carbonKg: number;
}

export interface WaterFacts extends AnalysisFacts {
  consumptionM3: number;
  blendedRateEgpPerM3: number;
  monthlyCostEgp: number;
  carbonKg: number;
}

const SOURCE_LABELS: Record<AnalysisFacts['source'], { ar: string; en: string }> = {
  ocr: { ar: 'قراءة الفاتورة (OCR)', en: 'Bill OCR reading' },
  meter: { ar: 'قراءة العدّاد', en: 'Meter reading' },
  'bill-inversion': { ar: 'محسوب من الفاتورة', en: 'Derived from bill' },
  assumption: { ar: 'افتراض معلن', en: 'Stated assumption' },
};

const round = (value: number, digits = 2) => {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/**
 * Invert the residential tariff: given a bill in EGP, recover the kWh that
 * produced it. Slabs 3, 6 and 7 reprice the whole month, so the bill jumps at
 * 100, 650 and 1000 kWh and some amounts match no consumption at all. Those
 * return the last kWh before the jump with `exact: false`.
 */
export const electricityKwhFromBill = (
  billEgp: number,
  slabs: readonly EgyptianElectricitySlab[] = EGYPT_RESIDENTIAL_ELECTRICITY_SLABS,
): { kwh: number; tier: number; exact: boolean } => {
  if (!Number.isFinite(billEgp) || billEgp <= 0) {
    return { kwh: 0, tier: 1, exact: true };
  }

  let previousMaxKwh = 0;
  let previousTier = slabs[0].tier;
  for (const slab of slabs) {
    const candidate = slab.startsAtKwh + (billEgp - slabBaseCost(slab, slabs)) / slab.ratePerKwh;
    // A small tolerance absorbs bills that were rounded to whole piastres.
    if (candidate <= previousMaxKwh - 0.05) {
      return { kwh: previousMaxKwh, tier: previousTier, exact: false };
    }
    if (candidate <= slab.maxKwh + 0.05) {
      return { kwh: round(Math.min(candidate, slab.maxKwh), 1), tier: slab.tier, exact: true };
    }
    previousMaxKwh = slab.maxKwh;
    previousTier = slab.tier;
  }

  return { kwh: previousMaxKwh, tier: previousTier, exact: false };
};

export const waterM3FromBill = (
  billEgp: number,
  rateEgpPerM3: number = WATER_BLENDED_RATE_EGP_PER_M3,
): number => {
  if (!Number.isFinite(billEgp) || billEgp <= 0 || !Number.isFinite(rateEgpPerM3) || rateEgpPerM3 <= 0) {
    return 0;
  }
  return round(billEgp / rateEgpPerM3, 1);
};

const tierLabel = (tier: number, language: Language) =>
  language === 'ar' ? `الشريحة ${tier}` : `Tier ${tier}`;

/**
 * Deterministic electricity facts: consumption, tier, blended price, carbon.
 * Precedence: OCR reading > user-entered meter reading > bill inversion.
 */
export const computeElectricityFacts = (
  inputs: EnergyAnalysisInputs,
): ElectricityFacts => {
  const ocrKwh = Number(inputs.ocrData?.consumption_kwh) || 0;
  const meterKwh = Number(inputs.monthly_kwh) || 0;
  const ocrAmount = Number((inputs.ocrData as { total_amount?: number } | null | undefined)?.total_amount) || 0;
  const billEgp = ocrAmount || Number(inputs.monthly_bill) || 0;
  const isResidential = inputs.type === 'residential';

  let consumptionKwh = 0;
  let tier: number | null = null;
  let averagePriceEgpPerKwh = 0;
  let source: AnalysisFacts['source'] = 'assumption';
  let methodology: { ar: string; en: string };
  const tariffWarnings: AnalysisFacts['warnings'] = [];
  const commercialPrice = Number(inputs.assumed_kwh_price_egp) > 0
    ? Number(inputs.assumed_kwh_price_egp)
    : DEFAULT_COMMERCIAL_KWH_PRICE_EGP;

  if (ocrKwh > 0) {
    consumptionKwh = round(ocrKwh, 1);
    source = 'ocr';
    const pricing = isResidential ? calculateEgyptianElectricBill(consumptionKwh) : null;
    tier = pricing?.tier ?? null;
    if (ocrAmount > 0) {
      averagePriceEgpPerKwh = round(ocrAmount / consumptionKwh, 2);
    } else if (billEgp > 0) {
      averagePriceEgpPerKwh = round(billEgp / consumptionKwh, 2);
    } else if (pricing) {
      averagePriceEgpPerKwh = round(pricing.bill / consumptionKwh, 2);
    }
    methodology = {
      ar: 'الاستهلاك مأخوذ من قراءة الفاتورة المرفوعة (OCR)، والسعر الفعلي محسوب من إجمالي الفاتورة.',
      en: 'Consumption comes from the uploaded bill reading (OCR); the effective price is derived from the bill total.',
    };
  } else if (meterKwh > 0) {
    consumptionKwh = round(meterKwh, 1);
    source = 'meter';
    const pricing = isResidential ? calculateEgyptianElectricBill(consumptionKwh) : null;
    tier = pricing?.tier ?? null;
    averagePriceEgpPerKwh = billEgp > 0
      ? round(billEgp / consumptionKwh, 2)
      : pricing
        ? round(pricing.bill / consumptionKwh, 2)
        : round(commercialPrice, 2);
    methodology = billEgp > 0
      ? {
          ar: 'الاستهلاك مُدخل مباشرة من العدّاد، والسعر الفعلي محسوب من إجمالي الفاتورة.',
          en: 'Consumption is entered from the meter; the effective price is derived from the bill total.',
        }
      : pricing
        ? {
            ar: 'الاستهلاك مُدخل مباشرة من العدّاد، والتكلفة مقدرة بشرائح المنازل المنشورة من فاتورة أغسطس 2026، بدون الرسوم.',
            en: 'Consumption is entered from the meter; cost is estimated from the residential slabs published for the August 2026 bill, excluding fees.',
          }
        : {
            ar: `الاستهلاك مُدخل مباشرة من العدّاد، والتكلفة بسعر تجاري مفترض ${commercialPrice} ج.م/ك.و.س. أدخل قيمة الفاتورة لدقة أعلى.`,
            en: `Consumption is entered from the meter; cost uses an assumed commercial price of ${commercialPrice} EGP/kWh. Enter the bill total for higher accuracy.`,
          };
  } else if (billEgp > 0) {
    if (isResidential) {
      const inverted = electricityKwhFromBill(billEgp);
      consumptionKwh = inverted.kwh;
      tier = inverted.tier;
      averagePriceEgpPerKwh = inverted.kwh > 0 ? round(billEgp / inverted.kwh, 2) : 0;
      source = 'bill-inversion';
      methodology = {
        ar: `عكسنا الفاتورة إلى استهلاك باستخدام شرائح المنازل المنشورة من فاتورة أغسطس 2026 (${tierLabel(inverted.tier, 'ar')}). الرسوم والضرائب غير مفصولة، فالاستهلاك الفعلي قد يكون أقل.`,
        en: `The bill was inverted through the residential slabs published for the August 2026 bill (${tierLabel(inverted.tier, 'en')}). Fees and taxes are not separated, so actual consumption may be lower.`,
      };
      if (!inverted.exact) {
        tariffWarnings.push({
          ar: `قيمة الفاتورة تقع بين شريحتين ولا تقابل استهلاكًا محددًا، فاستخدمنا ${inverted.kwh} ك.و.س كتقدير. أدخل قراءة العدّاد للتأكد.`,
          en: `The bill amount falls between two slabs and matches no exact consumption, so ${inverted.kwh} kWh is used as an estimate. Enter the meter reading to confirm.`,
        });
      }
    } else {
      const assumedPrice = commercialPrice;
      consumptionKwh = round(billEgp / assumedPrice, 1);
      averagePriceEgpPerKwh = round(assumedPrice, 2);
      source = 'assumption';
      methodology = {
        ar: `لا تتوفر قراءة كيلوواط ساعة، فحُسب الاستهلاك بسعر تجاري مفترض ${assumedPrice} ج.م/ك.و.س. أدخل القراءة من الفاتورة لدقة أعلى.`,
        en: `No kWh reading was available, so consumption uses an assumed commercial price of ${assumedPrice} EGP/kWh. Enter the meter reading for higher accuracy.`,
      };
    }
  } else {
    methodology = {
      ar: 'لا توجد فاتورة أو قراءة كافية لحساب الاستهلاك، والنتائج تقديرية بالكامل.',
      en: 'No bill or reading was provided, so consumption remains a pure estimate.',
    };
  }

  if (source !== 'assumption' && billEgp > 0 && consumptionKwh > 0 && averagePriceEgpPerKwh === 0) {
    averagePriceEgpPerKwh = round(billEgp / consumptionKwh, 2);
  }

  const review = inputs.ocrData
    ? reviewBillExtraction('electricity', inputs.ocrData)
    : { needsReview: tariffWarnings.length > 0, warnings: tariffWarnings };
  if (review.needsReview) {
    methodology = {
      ar: `${methodology.ar} تحذير: ${review.warnings.map((warning) => warning.ar).join(' ')}`,
      en: `${methodology.en} Warning: ${review.warnings.map((warning) => warning.en).join(' ')}`,
    };
  }

  return {
    source,
    sourceLabel: SOURCE_LABELS[source],
    methodology,
    reviewRequired: review.needsReview,
    warnings: review.warnings,
    consumptionKwh,
    tier,
    averagePriceEgpPerKwh,
    monthlyCostEgp: billEgp > 0 ? round(billEgp, 2) : round(consumptionKwh * averagePriceEgpPerKwh, 2),
    carbonKg: round(consumptionKwh * ELECTRICITY_GRID_CARBON_KG_PER_KWH, 1),
  };
};

/**
 * Deterministic water facts. Precedence: OCR volume > entered volume > bill
 * inversion through the declared blended rate (editable assumption).
 */
export const computeWaterFacts = (
  inputs: WaterAnalysisInputs,
): WaterFacts => {
  const ocrM3 = Number(inputs.ocrData?.total_consumption_m3) || 0;
  const enteredM3 = Number(inputs.monthly_water_use_m3) || 0;
  const ocrAmount = Number(inputs.ocrData?.total_amount) || 0;
  const billEgp = ocrAmount || Number(inputs.monthly_bill) || 0;
  const requestedRate = Number(inputs.assumed_rate_egp_per_m3);
  const rate = requestedRate > 0 ? requestedRate : WATER_BLENDED_RATE_EGP_PER_M3;

  let consumptionM3 = 0;
  let source: AnalysisFacts['source'] = 'assumption';

  if (ocrM3 > 0) {
    consumptionM3 = round(ocrM3, 1);
    source = 'ocr';
  } else if (enteredM3 > 0) {
    consumptionM3 = round(enteredM3, 1);
    source = 'meter';
  } else if (billEgp > 0) {
    consumptionM3 = waterM3FromBill(billEgp, rate);
    source = 'bill-inversion';
  }

  const effectiveRate = consumptionM3 > 0 && billEgp > 0
    ? round(billEgp / consumptionM3, 2)
    : round(rate, 2);

  const sourceNote: Record<AnalysisFacts['source'], { ar: string; en: string }> = {
    ocr: {
      ar: 'الحجم مأخوذ من قراءة الفاتورة المرفوعة (OCR).',
      en: 'Volume comes from the uploaded bill reading (OCR).',
    },
    meter: {
      ar: 'الحجم مُدخل مباشرة من العدّاد.',
      en: 'Volume is entered directly from the meter.',
    },
    'bill-inversion': {
      ar: `حُسب الحجم بقسمة الفاتورة على سعر مدمج ${effectiveRate} ج.م/م³ شامل الرسوم.`,
      en: `Volume is the bill divided by a blended rate of ${effectiveRate} EGP/m³ including fees.`,
    },
    assumption: {
      ar: `لا توجد قراءة كافية؛ النتائج تقديرية بسعر مفترض ${effectiveRate} ج.م/م³.`,
      en: `No sufficient reading was provided; results assume ${effectiveRate} EGP/m³.`,
    },
  };

  const review = inputs.ocrData
    ? reviewBillExtraction('water', inputs.ocrData, {
        peopleCount: Number(inputs.family_size) || Number(inputs.employees_count) || 0,
      })
    : { needsReview: false, warnings: [] };
  const methodology = review.needsReview
    ? {
        ar: `${sourceNote[source].ar} تحذير: ${review.warnings.map((warning) => warning.ar).join(' ')}`,
        en: `${sourceNote[source].en} Warning: ${review.warnings.map((warning) => warning.en).join(' ')}`,
      }
    : sourceNote[source];

  return {
    source,
    sourceLabel: SOURCE_LABELS[source],
    methodology,
    reviewRequired: review.needsReview,
    warnings: review.warnings,
    consumptionM3,
    blendedRateEgpPerM3: effectiveRate,
    monthlyCostEgp: billEgp > 0 ? round(billEgp, 2) : round(consumptionM3 * effectiveRate, 2),
    carbonKg: round(consumptionM3 * WATER_CARBON_KG_PER_M3, 1),
  };
};

/** Prompt block that makes the deterministic numbers authoritative for the model. */
export const factsPromptBlock = (
  facts: ElectricityFacts | WaterFacts,
  language: Language,
): string => {
  const method = facts.methodology[language];
  const source = facts.sourceLabel[language];
  return [
    'COMPUTED FACTS (authoritative, already calculated by the KAIRO tariff engine):',
    `- source: ${source}`,
    `- methodology: ${method}`,
    'consumptionKwh' in facts
      ? `- consumption_kwh: ${facts.consumptionKwh}`
      : `- consumption_m3: ${facts.consumptionM3}`,
    'consumptionKwh' in facts
      ? `- average_price_egp_per_kwh: ${facts.averagePriceEgpPerKwh}`
      : `- blended_rate_egp_per_m3: ${facts.blendedRateEgpPerM3}`,
    `- monthly_cost_egp: ${facts.monthlyCostEgp}`,
    `- carbon_kg_per_month: ${facts.carbonKg}`,
    'tier' in facts && facts.tier ? `- tariff_tier: ${facts.tier}` : '',
    'Use these values verbatim for consumption, price, tier, and carbon. Do not recompute or replace them.',
    'All monetary values you return must be monthly EGP unless the field name says annual.',
    facts.reviewRequired
      ? `PLAUSIBILITY WARNING: this reading failed KAIRO's physical checks (${facts.warnings
          .map((warning) => warning[language])
          .join(' ')}). Treat every derived figure as low-confidence, state the uncertainty in your user-facing text, and recommend verifying the bill values instead of presenting precise savings.`
      : '',
  ].filter(Boolean).join('\n');
};

export const clampScore = (value: unknown): number => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(Math.min(100, Math.max(0, numeric)));
};

export const clampRange = (value: unknown, min: number, max: number): number => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return min;
  return round(Math.min(max, Math.max(min, numeric)), 2);
};
