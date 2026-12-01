// The money planner: rough totals for each country option, grown by a yearly
// rise to the years the student would study, in SGD and USD.

import { COST_OPTIONS, MONEY_DEFAULTS } from "../data/costs.js";
import { ROADMAP_ITEMS } from "../data/pathway.js";
import { deriveBranch, startYearOfSchoolYear } from "./branch.js";

// The month a university year usually starts (September).
const UNIVERSITY_START_MONTH = 9;

// Keeps only sensible values; anything else falls back to the default.
export function cleanMoneySettings(value) {
  const v = value && typeof value === "object" ? value : {};
  const num = (x, min, max, fallback) =>
    typeof x === "number" && Number.isFinite(x) && x >= min && x <= max ? x : fallback;
  return {
    rise: num(v.rise, 0, 20, MONEY_DEFAULTS.rise),
    includeLiving: typeof v.includeLiving === "boolean" ? v.includeLiving : MONEY_DEFAULTS.includeLiving,
    sgdPerUsd: num(v.sgdPerUsd, 0.5, 5, MONEY_DEFAULTS.sgdPerUsd),
    usdPerGbp: num(v.usdPerGbp, 0.5, 5, MONEY_DEFAULTS.usdPerGbp),
  };
}

// Calendar year the student would start university, from the roadmap data,
// or null when the school year is not set. NS adds its years.
export function universityStartYear(student) {
  const lastStart = startYearOfSchoolYear(student, 13);
  if (lastStart === null) return null;
  const id = deriveBranch(student) === "ns" ? "ns-university" : "direct-university";
  const item = ROADMAP_ITEMS.find((i) => i.id === id);
  return lastStart + 1 + item.when.yearsLater;
}

function toUsd(amount, currency, s) {
  if (currency === "USD") return amount;
  if (currency === "GBP") return amount * s.usdPerGbp;
  return amount / s.sgdPerUsd;
}

function tuitionFor(option, residency) {
  if (!option.byResidency) return { ...option.tuition, label: null };
  if (residency && option.byResidency[residency]) return option.byResidency[residency];
  const local = option.byResidency.citizen_or_PR;
  const other = option.byResidency.other;
  return {
    low: local.low,
    high: other.high,
    status: "unverified",
    label: "Depends on residency. Set it in the profile for a closer figure.",
  };
}

// Sum of each study year's cost, grown by the rise from this year.
function grown(perYear, years, yearsAhead, rise) {
  let total = 0;
  for (let i = 0; i < years; i += 1) total += perYear * (1 + rise / 100) ** (yearsAhead + i);
  return total;
}

export function buildMoneyPlan(student, settings, today = new Date()) {
  const s = cleanMoneySettings(settings);
  const startYear = universityStartYear(student);
  const yearsAhead = startYear === null ? 0 : Math.max(0, startYear - today.getFullYear());
  const startDate = startYear === null ? null : new Date(startYear, UNIVERSITY_START_MONTH - 1, 1);
  const monthsLeft = startDate === null
    ? null
    : Math.max(1, (startDate.getFullYear() - today.getFullYear()) * 12 + startDate.getMonth() - today.getMonth());

  const options = COST_OPTIONS
    .filter((o) => student.targetRegions.includes(o.region))
    .map((o) => {
      const tuition = tuitionFor(o, student.residency);
      const perYear = {
        low: tuition.low + (s.includeLiving ? o.living.low : 0),
        high: tuition.high + (s.includeLiving ? o.living.high : 0),
      };
      const local = {
        low: grown(perYear.low, o.years, yearsAhead, s.rise),
        high: grown(perYear.high, o.years, yearsAhead, s.rise),
      };
      const usd = { low: toUsd(local.low, o.currency, s), high: toUsd(local.high, o.currency, s) };
      const sgd = { low: usd.low * s.sgdPerUsd, high: usd.high * s.sgdPerUsd };
      const unverified = tuition.status !== "verified" || (s.includeLiving && o.living.status !== "verified");
      return {
        ...o,
        tuition,
        perYear,
        local,
        usd,
        sgd,
        unverified,
        monthlySgd: monthsLeft === null ? null : { low: sgd.low / monthsLeft, high: sgd.high / monthsLeft },
      };
    });

  return { settings: s, startYear, yearsAhead, monthsLeft, options };
}

// Rounded for display: whole thousands above 10,000, otherwise whole hundreds.
export function roundMoney(amount) {
  const step = amount >= 10000 ? 1000 : 100;
  return Math.round(amount / step) * step;
}

export function moneyText(amount, currency) {
  const symbol = { SGD: "S$", USD: "US$", GBP: "£" }[currency];
  return `${symbol}${roundMoney(amount).toLocaleString("en-GB")}`;
}

export function rangeText(range, currency) {
  const low = moneyText(range.low, currency);
  const high = moneyText(range.high, currency);
  return low === high ? low : `${low} – ${high}`;
}
