import "server-only";
import { addDays, fetchPowerDaily } from "@/features/earthlens-chat/server/nasa/power";
import { POWER_CONSISTENT_FROM, POWER_BREAK_PARAMETERS } from "@/features/earthlens-chat/server/nasa/power-homogeneity";
import type { Observation, ObservationContext } from "../client/data-service";

const FIRST_YEAR = 2009;
const MIN_PAST_YEARS = 15;
const OUTLOOK_DAYS = 30;
const DRY_SEASON_MEDIAN_MM = 10;
const HISTORY_TIMEOUT_MS = 60_000;

type DailyMap = Map<string, number>;

function sameDateInYear(date: string, year: number): string {
  const [, month, day] = date.split("-").map(Number);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const safeDay = month === 2 && day === 29 && !leap ? 28 : day;
  return `${year}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
}

function toDailyMap(points: { date: string; value: number | null }[]): DailyMap {
  const map: DailyMap = new Map();
  for (const point of points) if (point.value !== null && Number.isFinite(point.value)) map.set(point.date, point.value);
  return map;
}

function daysBetween(start: string, end: string): number {
  return Math.floor((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
}

function windowValues(map: DailyMap, start: string, end: string): { values: number[]; coverage: number } {
  const values: number[] = [];
  let days = 0;
  for (let date = start; date <= end; date = addDays(date, 1)) {
    days++;
    const value = map.get(date);
    if (value !== undefined) values.push(value);
  }
  return { values, coverage: days ? values.length / days : 0 };
}

function metricValue(values: number[], rainfall: boolean): number | undefined {
  if (!values.length) return undefined;
  return rainfall ? values.reduce((sum, value) => sum + value, 0) : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function percentileRank(value: number, sample: number[]): number | undefined {
  if (!sample.length) return undefined;
  let below = 0, equal = 0;
  for (const item of sample) {
    if (item < value) below++;
    else if (item === value) equal++;
  }
  return ((below + 0.5 * equal) / sample.length) * 100;
}

function quantile(sample: number[], q: number): number | undefined {
  if (!sample.length) return undefined;
  const sorted = [...sample].sort((a, b) => a - b);
  const position = (sorted.length - 1) * q;
  const low = Math.floor(position), high = Math.ceil(position);
  return sorted[low] + (sorted[high] - sorted[low]) * (position - low);
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function pastWindowValues(map: DailyMap, start: string, end: string, rainfall: boolean, beforeDate: string): number[] {
  const sample: number[] = [];
  const endYear = Number(end.slice(0, 4));
  for (let year = FIRST_YEAR; year <= endYear; year++) {
    const pastStart = sameDateInYear(start, year);
    const crossesYear = end.slice(5) < start.slice(5);
    const pastEnd = sameDateInYear(end, crossesYear ? year + 1 : year);
    if (pastEnd >= beforeDate || pastStart < POWER_CONSISTENT_FROM) continue;
    const window = windowValues(map, pastStart, pastEnd);
    if (window.coverage < 0.9) continue;
    const value = metricValue(window.values, rainfall);
    if (value !== undefined) sample.push(value);
  }
  return sample;
}

function unavailable(reason: string): ObservationContext {
  return {
    comparison: { available: false, reason },
    outlook: { available: false, reason, forecastAvailable: false },
  };
}

export async function buildPowerObservationContext(options: {
  parameter: string;
  unit: string;
  lat: number;
  lon: number;
  start: string;
  end: string;
  observations: Observation[];
  timeoutMs: number;
  powerBaseUrl: string;
}): Promise<ObservationContext> {
  const rainfall = options.parameter === "PRECTOTCORR";
  const digits = rainfall ? 1 : 2;
  const span = daysBetween(options.start, options.end);
  if (span > 366) return unavailable("The selected period is longer than one year, so a same-dates comparison with past years is not shown.");
  if (POWER_BREAK_PARAMETERS.has(options.parameter) && options.start < POWER_CONSISTENT_FROM) {
    return unavailable("NASA POWER values before 2009 are not comparable with later years at this location.");
  }

  const today = new Date().toISOString().slice(0, 10);
  let history;
  try {
    history = await fetchPowerDaily(options.lat, options.lon, [options.parameter], POWER_CONSISTENT_FROM, today, Math.max(options.timeoutMs, HISTORY_TIMEOUT_MS), fetch, options.powerBaseUrl);
  } catch {
    return unavailable("The past-year NASA POWER record could not be retrieved, so the comparison and historical pattern are unavailable.");
  }

  const map = toDailyMap(history.series[options.parameter] ?? []);
  const selected = windowValues(toDailyMap(options.observations), options.start, options.end);
  const selectedValue = selected.coverage >= 0.9 ? metricValue(selected.values, rainfall) : undefined;
  const past = selectedValue === undefined ? [] : pastWindowValues(map, options.start, options.end, rainfall, options.start);
  const typical = quantile(past, 0.5);
  const drySeason = rainfall && typical !== undefined && typical < DRY_SEASON_MEDIAN_MM;
  const percentile = selectedValue === undefined || drySeason ? undefined : percentileRank(selectedValue, past);

  const comparison = selectedValue === undefined
    ? { available: false, reason: "Too many days in the selected period are missing for a past-year comparison." }
    : past.length < MIN_PAST_YEARS
      ? { available: false, reason: "Fewer than 15 past years have complete readings for these dates.", value: round(selectedValue, digits), unit: options.unit, pastYears: past.length }
      : {
          available: true,
          metric: rainfall ? "period-total" as const : "period-mean" as const,
          value: round(selectedValue, digits),
          unit: rainfall ? "mm" : options.unit,
          percentile: percentile === undefined ? undefined : round(percentile, 0),
          typical: typical === undefined ? undefined : round(typical, digits),
          pastYears: past.length,
          baselineStart: POWER_CONSISTENT_FROM,
          baselineEnd: "2025-12-31",
          label: drySeason ? "dry-season" as const : percentile === undefined ? undefined : percentile < 20 ? "lower" as const : percentile > 80 ? "higher" as const : "near" as const,
        };

  const lastValid = [...options.observations].reverse().find(item => item.value !== null && Number.isFinite(item.value))?.date ?? options.end;
  const windowStart = addDays(lastValid, 1);
  const windowEnd = addDays(windowStart, OUTLOOK_DAYS - 1);
  const outlookPast = pastWindowValues(map, windowStart, windowEnd, rainfall, windowStart);
  const outlookTypical = quantile(outlookPast, 0.5);
  const outlookLow = quantile(outlookPast, 0.2);
  const outlookHigh = quantile(outlookPast, 0.8);
  const outlookDry = rainfall && outlookTypical !== undefined && outlookTypical < DRY_SEASON_MEDIAN_MM;
  const latestHistory = [...map.keys()].sort().at(-1);
  const observedWindow = latestHistory && windowEnd <= latestHistory ? windowValues(map, windowStart, windowEnd) : undefined;
  const observedValue = observedWindow && observedWindow.coverage >= 0.9 ? metricValue(observedWindow.values, rainfall) : undefined;

  const outlook = outlookPast.length < MIN_PAST_YEARS || outlookTypical === undefined || outlookLow === undefined || outlookHigh === undefined
    ? { available: false, reason: "A historical pattern for the next 30 days cannot be calculated from the available past years.", windowStart, windowEnd, forecastAvailable: false as const }
    : {
        available: true,
        windowStart,
        windowEnd,
        metric: rainfall ? "window-total" as const : "window-mean" as const,
        unit: rainfall ? "mm" : options.unit,
        typical: round(outlookTypical, digits),
        low: round(outlookLow, digits),
        high: round(outlookHigh, digits),
        pastYears: outlookPast.length,
        drySeason: outlookDry,
        observed: observedValue === undefined ? null : { value: round(observedValue, digits), start: windowStart, end: windowEnd },
        forecastAvailable: false as const,
      };

  return { comparison, outlook };
}
