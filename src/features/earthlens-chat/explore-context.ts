import { DATASETS, type TopicId } from "../explorer/catalog";
import { categoryName, indicatorName } from "../explorer/workspace-copy";
import type { Lang, ParamKey } from "./types";

export type ExploreChatView = "home" | "explore" | "history" | "saved";

/** What the visitor is looking at. Identifiers only — observation numbers are rechecked on the server. */
export interface ExploreChatContext {
  view: ExploreChatView;
  topicId?: string;
  datasetId?: string;
  start?: string;
  end?: string;
  townshipName?: string;
  applied?: boolean;
}

const DATASET_PARAM: Record<string, ParamKey> = {
  rainfall: "rainfall",
  "disaster-rainfall": "rainfall",
  "water-rainfall": "rainfall",
  "extreme-rainfall-frequency": "rainfall",
  "air-temperature": "temperature",
  "hot-day-frequency": "temperature",
  "root-zone-wetness": "soilWetness",
  "drought-indicators": "soilWetness",
  "wind-speed": "wind",
  "fire-detections": "fires",
  "agriculture-vegetation-index": "vegetation",
  "vegetation-index": "vegetation",
};

const TOPIC_IDS = new Set<string>(["agriculture", "disaster-intelligence", "environmental-change", "infrastructure-urban-change", "water", "energy"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function datasetParam(datasetId: string | undefined): ParamKey | undefined {
  return datasetId ? DATASET_PARAM[datasetId] : undefined;
}

export function topicFocus(topicId: string | undefined): ("drought" | "flood" | "agriculture")[] {
  if (topicId === "agriculture") return ["agriculture"];
  if (topicId === "disaster-intelligence") return ["drought", "flood"];
  if (topicId === "water") return ["flood"];
  return [];
}

export function sanitizeExploreContext(input: ExploreChatContext | undefined): ExploreChatContext | undefined {
  if (!input) return undefined;
  const dataset = input.datasetId ? DATASETS.find((item) => item.id === input.datasetId) : undefined;
  const topicId = input.topicId && TOPIC_IDS.has(input.topicId) ? input.topicId : dataset?.topicId;
  const start = input.start && ISO_DATE.test(input.start) ? input.start : undefined;
  const end = input.end && ISO_DATE.test(input.end) ? input.end : undefined;
  const townshipName = input.townshipName?.trim().slice(0, 80) || undefined;
  return {
    view: input.view,
    topicId,
    datasetId: dataset?.id,
    start: start && end && start <= end ? start : undefined,
    end: start && end && start <= end ? end : undefined,
    townshipName,
    applied: Boolean(input.applied),
  };
}

export function exploreViewLabel(context: ExploreChatContext | undefined, lang: Lang, place?: string): string {
  const clean = sanitizeExploreContext(context);
  if (!clean || clean.view !== "explore") return "";
  const dataset = clean.datasetId ? DATASETS.find((item) => item.id === clean.datasetId) : undefined;
  const topic = clean.topicId ? categoryName(clean.topicId, lang) : "";
  const indicator = dataset ? indicatorName(dataset.id, dataset.label, lang) : "";
  const dates = clean.start && clean.end ? `${clean.start} — ${clean.end}` : "";
  const where = [place, clean.townshipName].filter(Boolean).join(" · ");
  const parts = [topic, indicator, where, dates].filter(Boolean);
  if (!parts.length) return "";
  const state = clean.applied
    ? lang === "my" ? "ဖွင့်ထားသော ရလဒ်" : "open result"
    : lang === "my" ? "ရွေးထားသော အချက်" : "current selection";
  return `${parts.join(" · ")} · ${state}`;
}

export function exploreViewNote(context: ExploreChatContext | undefined, lang: Lang, place?: string): string {
  const label = exploreViewLabel(context, lang, place);
  if (!label) return "";
  return lang === "my"
    ? `လက်ရှိ စာမျက်နှာတွင် ကြည့်နေသည်မှာ ${label} ဖြစ်သည်။`
    : `The page currently shows ${label}.`;
}

export function isTopicId(value: string | undefined): value is TopicId {
  return Boolean(value && TOPIC_IDS.has(value));
}
