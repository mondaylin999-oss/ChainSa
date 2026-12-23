import "server-only";
import { PARAMS } from "../params";
import { datasetParam, sanitizeExploreContext, type ExploreChatContext } from "../explore-context";
import type { Fact, Lang, ParamKey } from "../types";
import type { Region } from "../regions";
import { POWER_SOURCE, fetchPowerDaily } from "./nasa/power";

const MAX_VIEW_DAYS = 366;

function dayCount(start: string, end: string): number {
  return Math.floor((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
}

function values(series: { date: string; value: number | null }[], start: string, end: string) {
  return series.filter((point) => point.date >= start && point.date <= end && point.value !== null && Number.isFinite(point.value)) as { date: string; value: number }[];
}

/** Recheck the indicator and dates currently open in Explore. Client-supplied numbers are never used. */
export async function viewPeriodFacts(options: {
  context: ExploreChatContext | undefined;
  region: Region;
  lang: Lang;
  timeoutMs: number;
  powerBaseUrl?: string;
  fetchImpl?: typeof fetch;
}): Promise<{ facts: Fact[]; note: string }> {
  const context = sanitizeExploreContext(options.context);
  const param = datasetParam(context?.datasetId);
  if (!context?.start || !context.end || !param) return { facts: [], note: "" };
  if (dayCount(context.start, context.end) > MAX_VIEW_DAYS) {
    return {
      facts: [],
      note: options.lang === "my"
        ? "ရွေးထားသော ကာလသည် တစ်နှစ်ထက် ရှည်သဖြင့် ထိုရက်များ၏ တိုင်းတာချက်ကို ဤအဖြေတွင် ထပ်မံမစစ်ဆေးပါ။"
        : "The selected period is longer than one year, so this answer does not recheck those dates.",
    };
  }
  const codes = PARAMS[param].powerCodes;
  if (!codes.length) return { facts: [], note: "" };

  try {
    const result = await fetchPowerDaily(options.region.lat, options.region.lon, codes, context.start, context.end, options.timeoutMs, options.fetchImpl ?? fetch, options.powerBaseUrl);
    const fact = summarizeView(param, result.series[codes[0]] ?? [], context.start, context.end, result.units[codes[0]] || PARAMS[param].label);
    if (!fact) {
      return {
        facts: [],
        note: options.lang === "my"
          ? `ရွေးထားသော ရက်များ (${context.start} မှ ${context.end}) အတွက် NASA POWER တိုင်းတာချက် မရရှိပါ။`
          : `NASA POWER returned no readings for the selected dates (${context.start} to ${context.end}).`,
      };
    }
    const label = options.lang === "my" ? fact.labelMy : fact.label;
    const note = options.lang === "my"
      ? `ရွေးထားသော ရက်များအတွက် ${label} မှာ ${fact.value} ${fact.unit} ဖြစ်သည် (${context.start} မှ ${context.end})။`
      : `For the selected dates, ${label} is ${fact.value} ${fact.unit} (${context.start} to ${context.end}).`;
    return { facts: [fact], note };
  } catch {
    return {
      facts: [],
      note: options.lang === "my"
        ? "လက်ရှိ ကြည့်နေသော ရက်များ၏ NASA တိုင်းတာချက်ကို ထပ်မံစစ်ဆေး၍ မရပါ။"
        : "The NASA readings for the dates currently on screen could not be rechecked.",
    };
  }
}

function summarizeView(param: ParamKey, series: { date: string; value: number | null }[], start: string, end: string, unit: string): Fact | null {
  const points = values(series, start, end);
  if (!points.length) return null;
  const period = { start, end };
  if (param === "rainfall") {
    const total = points.reduce((sum, point) => sum + point.value, 0);
    return { id: "view_rain_total", param, label: "Rainfall total for the selected Explore dates", labelMy: "ရွေးထားသော ရက်များ၏ မိုးရေချိန် စုစုပေါင်း", value: Math.round(total * 10) / 10, unit: "mm", decimals: 1, period, source: POWER_SOURCE.id, kind: "observation" };
  }
  const mean = points.reduce((sum, point) => sum + point.value, 0) / points.length;
  const labels: Record<string, [string, string, number, string]> = {
    temperature: ["Average temperature for the selected Explore dates", "ရွေးထားသော ရက်များ၏ ပျမ်းမျှ အပူချိန်", 1, "°C"],
    wind: ["Average wind speed for the selected Explore dates", "ရွေးထားသော ရက်များ၏ ပျမ်းမျှ လေတိုက်နှုန်း", 1, "m/s"],
    soilWetness: ["Average root-zone soil wetness for the selected Explore dates", "ရွေးထားသော ရက်များ၏ ပျမ်းမျှ မြေဆီလွှာ စိုစွတ်မှု", 2, "fraction (0–1)"],
  };
  const chosen = labels[param];
  if (!chosen) return null;
  return { id: `view_${param}`, param, label: chosen[0], labelMy: chosen[1], value: Math.round(mean * 10 ** chosen[2]) / 10 ** chosen[2], unit: chosen[3] || unit, decimals: chosen[2], period, source: POWER_SOURCE.id, kind: "observation" };
}
