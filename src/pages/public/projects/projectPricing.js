// Pricing, quantity and earnings helpers for the public project page.
// Pure functions only, so they can be checked without rendering the page.
import { SQ_METERS_PER_UNIT } from '../../admin/Projects/landCalculator.js';

// 1 Qunta is treated as 100 square yards. Change this one constant if your
// local definition differs.
export const SQ_YARDS_PER_QUNTA = 100;

export const UNIT_OPTIONS = {
  yard: { key: 'yard', label: 'Sq. Yards', short: 'sq yd', presets: [10, 25, 50, 100, 250, 500], defaultQty: 10 },
  qunta: { key: 'qunta', label: 'Quntas', short: 'qunta', presets: [1, 2, 5, 10, 25, 50], defaultQty: 1 }
};

// Used only when a project has no land area or price, so the page never shows a blank price.
const PLAUSIBLE_PRICE_PER_SQ_YD = { min: 1000, max: 200000 };

const INDICATIVE_PRICE_PER_SQ_YD = { 'Real Estate': 18000, Commercial: 24000, Farmland: 9000, Energy: 12000 };

const toNumber = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const formatINR = (value, digits = 0) => {
  const number = toNumber(value);
  if (number === null) return '—';
  return `₹ ${number.toLocaleString('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: 0 })}`;
};

export const formatNumber = (value, digits = 0) => {
  const number = toNumber(value);
  if (number === null) return '—';
  return number.toLocaleString('en-IN', { maximumFractionDigits: digits });
};

export const toSqYards = (quantity, unitKey) => (unitKey === 'qunta' ? quantity * SQ_YARDS_PER_QUNTA : quantity);

// Total land area of the project in square yards, or null if the project does not store it.
export const getTotalSqYards = (project) => {
  const total = toNumber(project?.totalLandArea);
  const factor = SQ_METERS_PER_UNIT[project?.landAreaUnit];
  if (!total || !factor) return null;
  return (total * factor) / SQ_METERS_PER_UNIT['Sq. Yards'];
};

// Price for one square yard. A listed override wins, then the project's own
// price per unit divided by the area of one unit, then an indicative figure.
export const getPricePerSqYd = (project) => {
  const override = toNumber(project?.pricePerSqYd);
  if (override && override > 0) return { value: override, source: 'listed' };

  const perUnit = toNumber(project?.pricePerUnit);
  const totalSqYards = getTotalSqYards(project);
  const units = toNumber(project?.totalUnits);
  if (perUnit && totalSqYards && units) {
    const derived = Math.round(perUnit / (totalSqYards / units));
    // Outside this range the stored unit price is almost certainly in another unit, so do not quote it.
    if (derived >= PLAUSIBLE_PRICE_PER_SQ_YD.min && derived <= PLAUSIBLE_PRICE_PER_SQ_YD.max) {
      return { value: derived, source: 'derived' };
    }
  }
  return { value: INDICATIVE_PRICE_PER_SQ_YD[project?.category] || 15000, source: 'indicative' };
};

// Square yards still open for sale, or null when the total area is unknown.
export const getAvailableSqYards = (project) => {
  const totalSqYards = getTotalSqYards(project);
  const units = toNumber(project?.totalUnits);
  if (!totalSqYards || !units) return null;
  // soldUnits is the source of truth. availableUnits is a cached project field
  // and can lag after payment flows update inventory.
  const available = Math.max(0, units - (toNumber(project?.soldUnits) || 0));
  return (totalSqYards * available) / units;
};

export const getPriceForQuantity = (quantity, unitKey, pricePerSqYd) =>
  Math.round(toSqYards(quantity, unitKey) * pricePerSqYd);

// Largest whole quantity in the chosen unit that is still available.
export const getMaxQuantity = (availableSqYards, unitKey) => {
  if (availableSqYards === null) return Infinity;
  return Math.floor(availableSqYards / (unitKey === 'qunta' ? SQ_YARDS_PER_QUNTA : 1));
};

// Projected figures only. Not a guarantee of returns.
export const calculateEarnings = ({ amount, annualRatePercent, tenureYears, mode }) => {
  const rate = (toNumber(annualRatePercent) || 0) / 100;
  const years = Math.max(1, Math.round(toNumber(tenureYears) || 1));

  if (mode === 'lease') {
    const annualIncome = amount * rate;
    return {
      mode,
      years,
      annualIncome,
      monthlyIncome: annualIncome / 12,
      totalIncome: annualIncome * years,
      finalValue: amount,
      rows: Array.from({ length: years }, (_, index) => ({
        year: index + 1,
        primary: annualIncome * (index + 1),
        secondary: annualIncome / 12
      }))
    };
  }

  const finalValue = amount * Math.pow(1 + rate, years);
  return {
    mode,
    years,
    annualIncome: amount * rate,
    monthlyIncome: (amount * rate) / 12,
    totalIncome: finalValue - amount,
    finalValue,
    rows: Array.from({ length: years }, (_, index) => {
      const value = amount * Math.pow(1 + rate, index + 1);
      return { year: index + 1, primary: value, secondary: value - amount };
    })
  };
};

// Seed data stores some dashes and quotes as mojibake. Repair the common cases and drop markdown bold markers.
export const cleanText = (text) => String(text || '')
  .replace(/â€“|â€”/g, '–')
  .replace(/â€™|â€˜/g, "'")
  .replace(/â€œ|â€\u009d|â€/g, '"')
  .replace(/\*\*/g, '')
  .replace(/\r\n/g, '\n');

export const getParagraphs = (text) => cleanText(text)
  .split(/\n+/)
  .map((line) => line.trim())
  .filter(Boolean);
