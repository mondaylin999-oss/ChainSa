"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { ObservationResponse } from "../client/data-service";
import { indicatorName, spatialBasisName } from "../workspace-copy";
import { answerFormat } from "@/features/earthlens-chat/config/answer-format";

type BriefSectionId = "place" | "observed" | "unusual" | "next" | "prepare" | "graph" | "source";

const number = (value: number | null | undefined, lang: "en" | "my") =>
  value == null || !Number.isFinite(value) ? "—" : new Intl.NumberFormat(lang === "my" ? "my-MM" : "en", { maximumFractionDigits: 2 }).format(value);

export function ObservationBrief({ result, lang, chart, details }: { result: ObservationResponse; lang: "en" | "my"; chart: ReactNode; details: ReactNode }) {
  const t = (en: string, my: string) => lang === "my" ? my : en;
  const place = result.location ?? result.region;
  const placeName = lang === "my" ? place.nameMy || place.name : place.name;
  const indicator = indicatorName(result.dataset.id, result.dataset.label, lang);
  const valid = result.observations.filter(item => item.value !== null && Number.isFinite(item.value)).sort((a, b) => a.date.localeCompare(b.date));
  const latest = valid.at(-1);
  const rainfall = result.dataset.parameter === "PRECTOTCORR" || result.dataset.unit === "mm/day";
  const total = rainfall && valid.length ? valid.reduce((sum, item) => sum + item.value!, 0) : null;
  const comparison = result.context?.comparison;
  const outlook = result.context?.outlook;
  const cards = preparationCards(result, lang);
  const uid = useId();
  const resultKey = `${result.dataset.id}|${result.period.start}|${result.period.end}|${result.observedAt}`;
  const [open, setOpen] = useState<Partial<Record<BriefSectionId, boolean>>>({});
  useEffect(() => { setOpen({}); }, [resultKey]);
  const toggle = (id: BriefSectionId) => setOpen(current => ({ ...current, [id]: !current[id] }));

  return <div className="observation-brief" lang={lang}>
    <p className="observation-brief-hint">{t("Each section stays closed. Click the arrow to open the full note.", "အပိုင်းတစ်ခုချင်းစီကို ပိတ်ထားသည်။ အပြည့်အစုံဖတ်ရန် မြှားကို နှိပ်ပါ။")}</p>
    <BriefSection id="place" uid={uid} open={!!open.place} onToggle={() => toggle("place")} eyebrow={t("1 · PLACE AND PERIOD", "၁ · နေရာနှင့် ကာလ")} title={`${placeName} · ${indicator}`} headingId="brief-place" openLabel={t("Open section", "အပိုင်းကို ဖွင့်ရန်")} closeLabel={t("Close section", "အပိုင်းကို ပိတ်ရန်")}>
      <dl className="workspace-result-summary">
        <div><dt>{t("Selected location", "ရွေးထားသော တည်နေရာ")}</dt><dd>{placeName}<small>{result.location?.type === "township" ? t("Township", "မြို့နယ်") : t("Regional reference point", "ဒေသကိုယ်စားပြု တည်နေရာ")}</small></dd></div>
        <div><dt>{t("Indicator", "ညွှန်ကိန်း")}</dt><dd>{indicator}<small>{result.dataset.unit}</small></dd></div>
        <div><dt>{t("Requested dates", "တောင်းဆိုထားသော ကာလ")}</dt><dd>{result.period.start} — {result.period.end}</dd></div>
        <div><dt>{t("Actual observation dates", "အမှန်တကယ် တိုင်းတာထားသော ရက်များ")}</dt><dd>{valid.length ? `${valid[0].date} — ${latest!.date}` : t("No valid observations", "မှန်ကန်သော တိုင်းတာချက် မရှိပါ")}</dd></div>
        <div><dt>{t("Latest valid observation", "နောက်ဆုံး မှန်ကန်သော တိုင်းတာချက်")}</dt><dd>{number(latest?.value, lang)} {result.dataset.unit}<small>{latest?.date ?? "—"}</small></dd></div>
        <div><dt>{t("Valid / missing readings", "မှန်ကန် / ပျောက်နေသော တန်ဖိုးများ")}</dt><dd>{valid.length} / {result.missingCount}</dd></div>
      </dl>
    </BriefSection>

    <BriefSection id="observed" uid={uid} open={!!open.observed} onToggle={() => toggle("observed")} eyebrow={t("2 · WHAT THE OBSERVATIONS SHOW", "၂ · တိုင်းတာချက်များက ဖော်ပြသည့်အရာ")} title={t("Observed conditions", "တွေ့ရှိသော အခြေအနေ")} headingId="brief-observed" openLabel={t("Open section", "အပိုင်းကို ဖွင့်ရန်")} closeLabel={t("Close section", "အပိုင်းကို ပိတ်ရန်")}>
      {valid.length ? <p>{rainfall
        ? t(
            `${placeName} recorded ${number(total, lang)} mm of rainfall from ${valid[0].date} to ${latest!.date}. The daily average was ${number(result.summary.mean, lang)} mm/day, the lowest day was ${number(result.summary.min, lang)} mm/day, and the highest day was ${number(result.summary.max, lang)} mm/day.`,
            `${placeName} တွင် ${valid[0].date} မှ ${latest!.date} အထိ မိုးရေချိန် စုစုပေါင်း ${number(total, lang)} mm ရှိသည်။ နေ့စဉ်ပျမ်းမျှမှာ ${number(result.summary.mean, lang)} mm/day၊ အနိမ့်ဆုံးနေ့မှာ ${number(result.summary.min, lang)} mm/day၊ အမြင့်ဆုံးနေ့မှာ ${number(result.summary.max, lang)} mm/day ဖြစ်သည်။`,
          )
        : t(
            `${placeName} recorded an average of ${number(result.summary.mean, lang)} ${result.dataset.unit} from ${valid[0].date} to ${latest!.date}. The lowest reading was ${number(result.summary.min, lang)} ${result.dataset.unit}, and the highest was ${number(result.summary.max, lang)} ${result.dataset.unit}.`,
            `${placeName} တွင် ${valid[0].date} မှ ${latest!.date} အထိ ပျမ်းမျှ ${number(result.summary.mean, lang)} ${result.dataset.unit} ရှိသည်။ အနိမ့်ဆုံးမှာ ${number(result.summary.min, lang)} ${result.dataset.unit}၊ အမြင့်ဆုံးမှာ ${number(result.summary.max, lang)} ${result.dataset.unit} ဖြစ်သည်။`,
          )} {t("Missing readings are left out and are not treated as zero.", "ပျောက်နေသော တန်ဖိုးများကို မထည့်တွက်ဘဲ သုညအဖြစ် မသတ်မှတ်ပါ။")}</p>
        : <p>{t("NASA returned no valid observations for this selection and period.", "ဤရွေးချယ်မှုနှင့် ကာလအတွက် NASA မှ မှန်ကန်သော တိုင်းတာချက် မရရှိပါ။")}</p>}
      <p className="observation-brief-note">{t("These figures describe the past at the sampled location. They are not a forecast.", "ဤကိန်းဂဏန်းများသည် နမူနာယူထားသော နေရာ၏ အတိတ်အခြေအနေဖြစ်ပြီး ခန့်မှန်းချက် မဟုတ်ပါ။")}</p>
    </BriefSection>

    <BriefSection id="unusual" uid={uid} open={!!open.unusual} onToggle={() => toggle("unusual")} eyebrow={t("3 · HOW UNUSUAL IT IS", "၃ · မည်မျှ ပုံမှန်မဟုတ်သနည်း")} title={t("Compared with the same dates in past years", "ယခင်နှစ်များ၏ တူညီသော ရက်များနှင့် နှိုင်းယှဉ်ချက်")} headingId="brief-unusual" openLabel={t("Open section", "အပိုင်းကို ဖွင့်ရန်")} closeLabel={t("Close section", "အပိုင်းကို ပိတ်ရန်")}>
      {comparison?.available ? <p>{comparisonText(comparison, lang)}</p> : <p>{unavailableReason(comparison?.reason, lang) ?? t("A past-year comparison is not available for this indicator. The selected observations are shown on their own.", "ဤညွှန်ကိန်းအတွက် ယခင်နှစ်နှိုင်းယှဉ်ချက် မရရှိနိုင်ပါ။ ရွေးထားသော တိုင်းတာချက်များကိုသာ ပြထားသည်။")}</p>}
      {comparison?.available && comparison.typical !== undefined && <dl className="workspace-result-summary">
        <div><dt>{comparison.metric === "period-total" ? t("This period", "ဤကာလ") : t("This period average", "ဤကာလ ပျမ်းမျှ")}</dt><dd>{number(comparison.value, lang)} {comparison.unit}</dd></div>
        <div><dt>{t("Typical past value", "ယခင်နှစ် ပုံမှန်တန်ဖိုး")}</dt><dd>{number(comparison.typical, lang)} {comparison.unit}</dd></div>
        <div><dt>{t("Past years used", "အသုံးပြုသော ယခင်နှစ်များ")}</dt><dd>{comparison.pastYears ?? "—"}</dd></div>
        <div><dt>{t("Percentile among past years", "ယခင်နှစ်များနှင့် နှိုင်းယှဉ် ရာခိုင်နှုန်း")}</dt><dd>{comparison.percentile == null ? t("Not ranked", "အဆင့်မသတ်မှတ်ပါ") : `${number(comparison.percentile, lang)}`}</dd></div>
      </dl>}
    </BriefSection>

    <BriefSection id="next" uid={uid} open={!!open.next} onToggle={() => toggle("next")} eyebrow={t("4 · WHAT TO WATCH NEXT", "၄ · နောက်ထပ် စောင့်ကြည့်ရန်")} title={t("Next 30 days", "လာမည့် ရက် ၃၀")} headingId="brief-next" openLabel={t("Open section", "အပိုင်းကို ဖွင့်ရန်")} closeLabel={t("Close section", "အပိုင်းကို ပိတ်ရန်")}>
      <p>{t("A reliable 30-day forecast cannot be calculated yet.", "ယုံကြည်စိတ်ချရသော ရက် ၃၀ ခန့်မှန်းချက်ကို လောလောဆယ် တွက်ချက်၍ မရသေးပါ။")}</p>
      {outlook?.available ? <>
        <p><strong>{t("NOT a forecast", "ခန့်မှန်းချက် မဟုတ်ပါ")}</strong> — {outlookText(outlook, lang)}</p>
        {outlook.observed && <p>{t(
          `Those dates have already been observed: ${number(outlook.observed.value, lang)} ${outlook.unit} from ${outlook.observed.start} to ${outlook.observed.end}. This observed value is separate from the historical pattern.`,
          `ထိုရက်များကို တိုင်းတာပြီးဖြစ်သည် - ${outlook.observed.start} မှ ${outlook.observed.end} အထိ ${number(outlook.observed.value, lang)} ${outlook.unit}။ ဤတိုင်းတာတန်ဖိုးသည် ယခင်နှစ်ပုံစံနှင့် သီးခြားဖြစ်သည်။`,
        )}</p>}
      </> : <p>{unavailableReason(outlook?.reason, lang) ?? t("A historical pattern for the coming dates is not available for this indicator.", "ဤညွှန်ကိန်းအတွက် လာမည့်ရက်များ၏ ယခင်နှစ်ပုံစံ မရရှိနိုင်ပါ။")}</p>}
      <p className="observation-brief-note">{answerFormat.noModelNote[lang]}</p>
    </BriefSection>

    <BriefSection id="prepare" uid={uid} open={!!open.prepare} onToggle={() => toggle("prepare")} eyebrow={t("5 · HOW TO PREPARE", "၅ · မည်သို့ ပြင်ဆင်ရမည်နည်း")} title={t("Preparation notes", "ပြင်ဆင်ရန် မှတ်စုများ")} headingId="brief-prepare" openLabel={t("Open section", "အပိုင်းကို ဖွင့်ရန်")} closeLabel={t("Close section", "အပိုင်းကို ပိတ်ရန်")}>
      <p className="observation-brief-note">{answerFormat.decisionSupportStatus?.[lang]}</p>
      <div className="observation-brief-cards">{cards.map(card => <article key={card.id}><h4>{card.title}</h4><p>{card.text}</p><p><strong>{t("Reason", "အကြောင်းရင်း")}:</strong> {card.reason}</p><p><strong>{t("Uncertainty", "မသေချာမှု")}:</strong> {card.uncertainty}</p></article>)}</div>
    </BriefSection>

    <BriefSection id="graph" uid={uid} open={!!open.graph} onToggle={() => toggle("graph")} eyebrow={t("6 · THE GRAPH", "၆ · ဂရပ်")} title={t("Daily observations", "နေ့စဉ် တိုင်းတာချက်များ")} headingId="brief-graph" openLabel={t("Open section", "အပိုင်းကို ဖွင့်ရန်")} closeLabel={t("Close section", "အပိုင်းကို ပိတ်ရန်")}>
      <p>{t("Use the graph to check the daily readings behind the summary. Gaps are missing days, not zero.", "အကျဉ်းချုပ်၏ နောက်ကွယ်ရှိ နေ့စဉ်တန်ဖိုးများကို ဂရပ်ဖြင့် စစ်ပါ။ လစ်လပ်နေရာများသည် ဒေတာမရှိသော ရက်များဖြစ်ပြီး သုည မဟုတ်ပါ။")}</p>
      <div className="workspace-chart">{chart}</div>
    </BriefSection>

    <BriefSection id="source" uid={uid} open={!!open.source} onToggle={() => toggle("source")} eyebrow={t("7 · SOURCE AND LIMITS", "၇ · ရင်းမြစ်နှင့် ကန့်သတ်ချက်များ")} title={t("Source and limits", "ရင်းမြစ်နှင့် ကန့်သတ်ချက်များ")} headingId="brief-source" openLabel={t("Open section", "အပိုင်းကို ဖွင့်ရန်")} closeLabel={t("Close section", "အပိုင်းကို ပိတ်ရန်")}>
      <p>{spatialBasisName(result.spatialBasis?.kind ?? "unknown", lang)}. {t("A point or window sample is not an average for the whole township or region.", "နေရာအမှတ် သို့မဟုတ် နမူနာဝင်းသည် မြို့နယ် သို့မဟုတ် ဒေသတစ်ခုလုံး၏ ပျမ်းမျှ မဟုတ်ပါ။")}</p>
      {details}
      <p className="observation-brief-disclaimer">{answerFormat.disclaimer[lang]}</p>
    </BriefSection>
  </div>;
}

function BriefSection({ id, uid, open, onToggle, eyebrow, title, headingId, openLabel, closeLabel, children }: { id: BriefSectionId; uid: string; open: boolean; onToggle: () => void; eyebrow: string; title: string; headingId: string; openLabel: string; closeLabel: string; children: ReactNode }) {
  const panelId = `${uid}-${id}`;
  return <section className={`observation-brief-section${open ? " is-open" : ""}`} aria-labelledby={headingId}>
    <button type="button" className="observation-brief-toggle" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
      <span className="observation-brief-toggle-copy">
        <span className="workspace-eyebrow">{eyebrow}</span>
        <h3 id={headingId}>{title}</h3>
      </span>
      <span className="observation-brief-arrow" aria-hidden="true"><ChevronDown size={18} /></span>
      <span className="sr-only">{open ? closeLabel : openLabel}</span>
    </button>
    <div id={panelId} className="observation-brief-panel" role="region" aria-labelledby={headingId} inert={!open}>
      <div className="observation-brief-panel-inner">{children}</div>
    </div>
  </section>;
}

function comparisonText(comparison: NonNullable<ObservationResponse["context"]>["comparison"], lang: "en" | "my") {
  const t = (en: string, my: string) => lang === "my" ? my : en;
  if (comparison.label === "dry-season") return t(
    `This period is in a usually dry season at this location. The typical past total is ${number(comparison.typical, lang)} ${comparison.unit}, so a rainfall rank is not meaningful. The selected total is ${number(comparison.value, lang)} ${comparison.unit}.`,
    `ဤကာလသည် ဤနေရာတွင် ပုံမှန်အားဖြင့် ခြောက်သွေ့သော ရာသီဖြစ်သည်။ ယခင်နှစ် ပုံမှန်စုစုပေါင်းမှာ ${number(comparison.typical, lang)} ${comparison.unit} ဖြစ်၍ မိုးရေချိန်အဆင့်ကို အဓိပ္ပာယ်ရှိရှိ မသတ်မှတ်နိုင်ပါ။ ရွေးထားသော စုစုပေါင်းမှာ ${number(comparison.value, lang)} ${comparison.unit} ဖြစ်သည်။`,
  );
  const rank = comparison.label === "lower" ? t("lower than usual", "ပုံမှန်ထက် နိမ့်သည်") : comparison.label === "higher" ? t("higher than usual", "ပုံမှန်ထက် မြင့်သည်") : t("near the usual range", "ပုံမှန်အကွာအဝေးအတွင်း ရှိသည်");
  return t(
    `For the same calendar dates, this period is ${rank}. The value is ${number(comparison.value, lang)} ${comparison.unit}, the typical past value is ${number(comparison.typical, lang)} ${comparison.unit}, and the percentile is ${number(comparison.percentile, lang)} among ${comparison.pastYears} past years from 2009.`,
    `တူညီသော ပြက္ခဒိန်ရက်များအတွက် ဤကာလသည် ${rank}။ တန်ဖိုးမှာ ${number(comparison.value, lang)} ${comparison.unit}၊ ယခင်နှစ် ပုံမှန်တန်ဖိုးမှာ ${number(comparison.typical, lang)} ${comparison.unit} ဖြစ်ပြီး ၂၀၀၉ ခုနှစ်မှစသော ယခင်နှစ် ${comparison.pastYears} နှစ်အနက် ရာခိုင်နှုန်းမှာ ${number(comparison.percentile, lang)} ဖြစ်သည်။`,
  );
}

function outlookText(outlook: NonNullable<ObservationResponse["context"]>["outlook"], lang: "en" | "my") {
  const t = (en: string, my: string) => lang === "my" ? my : en;
  const measure = outlook.metric === "window-total" ? t("total", "စုစုပေါင်း") : t("average", "ပျမ်းမျှ");
  return t(
    `From ${outlook.windowStart} to ${outlook.windowEnd}, the same dates in ${outlook.pastYears} past years usually had a ${measure} of ${number(outlook.typical, lang)} ${outlook.unit}. Most past years fell between ${number(outlook.low, lang)} and ${number(outlook.high, lang)} ${outlook.unit}.${outlook.drySeason ? " Those dates were usually dry." : ""}`,
    `${outlook.windowStart} မှ ${outlook.windowEnd} အထိ တူညီသော ရက်များတွင် ယခင်နှစ် ${outlook.pastYears} နှစ်၏ ပုံမှန် ${measure} မှာ ${number(outlook.typical, lang)} ${outlook.unit} ဖြစ်သည်။ ယခင်နှစ်အများစုသည် ${number(outlook.low, lang)} နှင့် ${number(outlook.high, lang)} ${outlook.unit} ကြားတွင် ရှိခဲ့သည်။${outlook.drySeason ? " ထိုရက်များသည် ပုံမှန်အားဖြင့် ခြောက်သွေ့ခဲ့သည်။" : ""}`,
  );
}

function unavailableReason(reason: string | undefined, lang: "en" | "my") {
  if (!reason) return undefined;
  const t = (en: string, my: string) => lang === "my" ? my : en;
  const reasons: Record<string, [string, string]> = {
    "The selected period is longer than one year, so a same-dates comparison with past years is not shown.": ["The selected period is longer than one year, so a same-dates comparison with past years is not shown.", "ရွေးထားသော ကာလသည် တစ်နှစ်ထက် ရှည်သောကြောင့် ယခင်နှစ်များ၏ တူညီသော ရက်များနှင့် နှိုင်းယှဉ်ချက် မပြပါ။"],
    "NASA POWER values before 2009 are not comparable with later years at this location.": ["NASA POWER values before 2009 are not comparable with later years at this location.", "၂၀၀၉ မတိုင်မီ NASA POWER တန်ဖိုးများကို ဤနေရာ၏ နောက်နှစ်များနှင့် နှိုင်းယှဉ်၍ မရပါ။"],
    "The past-year NASA POWER record could not be retrieved, so the comparison and historical pattern are unavailable.": ["The past-year NASA POWER record could not be retrieved, so the comparison and historical pattern are unavailable.", "ယခင်နှစ် NASA POWER မှတ်တမ်းကို ရယူ၍ မရသဖြင့် နှိုင်းယှဉ်ချက်နှင့် ယခင်နှစ်ပုံစံ မရရှိနိုင်ပါ။"],
    "Too many days in the selected period are missing for a past-year comparison.": ["Too many days in the selected period are missing for a past-year comparison.", "ရွေးထားသော ကာလတွင် ပျောက်နေသော ရက်များ များလွန်းသဖြင့် ယခင်နှစ်နှိုင်းယှဉ်ချက် မရပါ။"],
    "Fewer than 15 past years have complete readings for these dates.": ["Fewer than 15 past years have complete readings for these dates.", "ဤရက်များအတွက် ပြည့်စုံသော တန်ဖိုးရှိသည့် ယခင်နှစ် ၁၅ နှစ် မပြည့်ပါ။"],
    "A historical pattern for the next 30 days cannot be calculated from the available past years.": ["A historical pattern for the next 30 days cannot be calculated from the available past years.", "ရရှိနိုင်သော ယခင်နှစ်များမှ လာမည့် ရက် ၃၀ ၏ ယခင်နှစ်ပုံစံကို တွက်ချက်၍ မရပါ။"],
  };
  const pair = reasons[reason];
  return pair ? t(pair[0], pair[1]) : t("A past-year comparison is not available for this selection.", "ဤရွေးချယ်မှုအတွက် ယခင်နှစ်နှိုင်းယှဉ်ချက် မရရှိနိုင်ပါ။");
}

function preparationCards(result: ObservationResponse, lang: "en" | "my") {
  const t = (en: string, my: string) => lang === "my" ? my : en;
  const comparison = result.context?.comparison;
  const outlook = result.context?.outlook;
  const rainfall = result.dataset.parameter === "PRECTOTCORR" || ["rainfall", "disaster-rainfall", "water-rainfall"].includes(result.dataset.id);
  const soil = result.dataset.id === "root-zone-wetness";
  const heat = result.dataset.id === "air-temperature";
  const cards: { id: string; title: string; text: string; reason: string; uncertainty: string }[] = [];
  const pointNote = t("Values come from the sampled location, not every field or street.", "တန်ဖိုးများသည် နမူနာယူထားသော နေရာမှ ဖြစ်ပြီး လယ်ကွင်း သို့မဟုတ် လမ်းတိုင်းကို မကိုယ်စားပြုပါ။");
  const noForecast = t("No validated forecast is available, so this uses the selected observations and past years only.", "အတည်ပြုထားသော ခန့်မှန်းချက် မရှိသဖြင့် ရွေးထားသော တိုင်းတာချက်များနှင့် ယခင်နှစ်များကိုသာ အသုံးပြုထားသည်။");

  if ((rainfall && (comparison?.label === "lower" || outlook?.drySeason)) || (soil && comparison?.label === "lower")) {
    cards.push({
      id: "water",
      title: t("Check water", "ရေကို စစ်ဆေးပါ"),
      text: t("Check available irrigation or household water, and ask local agriculture or water offices before changing planting or supply plans.", "ရရှိနိုင်သော ဆည်မြောင်းရေ သို့မဟုတ် အိမ်သုံးရေကို စစ်ဆေးပြီး စိုက်ပျိုးချိန် သို့မဟုတ် ရေပေးစီမံချက် မပြောင်းမီ ဒေသစိုက်ပျိုးရေး သို့မဟုတ် ရေရုံးများကို မေးပါ။"),
      reason: comparison?.label === "lower" ? t("The selected period is lower than the same dates in past years.", "ရွေးထားသော ကာလသည် ယခင်နှစ်များ၏ တူညီသော ရက်များထက် နိမ့်သည်။") : t("The coming dates were usually dry in past years. That pattern is not a forecast.", "လာမည့်ရက်များသည် ယခင်နှစ်များတွင် ပုံမှန်အားဖြင့် ခြောက်သွေ့ခဲ့သည်။ ထိုပုံစံသည် ခန့်မှန်းချက် မဟုတ်ပါ။"),
      uncertainty: `${pointNote} ${noForecast}`,
    });
  }
  if (rainfall && comparison?.label === "higher") {
    cards.push({
      id: "drainage",
      title: t("Check drainage", "ရေနုတ်မြောင်းကို စစ်ဆေးပါ"),
      text: t("Check field and compound drainage, keep stored goods dry, and follow river and flood notices from the Department of Meteorology and Hydrology.", "လယ်နှင့် ဝင်းခြံ ရေနုတ်မြောင်းများကို စစ်ဆေးပါ၊ သိုလှောင်ပစ္စည်းများကို ခြောက်သွေ့အောင် ထားပါ၊ မိုးလေဝသနှင့် ဇလဗေဒဦးစီးဌာန၏ မြစ်နှင့် ရေကြီးသတိပေးချက်များကို လိုက်နာပါ။"),
      reason: t("The selected rainfall is higher than the same dates in past years. Rainfall alone does not confirm flooding.", "ရွေးထားသော မိုးရေချိန်သည် ယခင်နှစ်များ၏ တူညီသော ရက်များထက် မြင့်သည်။ မိုးရေချိန်တစ်ခုတည်းက ရေကြီးကြောင်း မအတည်ပြုပါ။"),
      uncertainty: t("River levels and official flood warnings are not included in this brief.", "ဤအကျဉ်းချုပ်တွင် မြစ်ရေမျက်နှာပြင်နှင့် တရားဝင် ရေကြီးသတိပေးချက်များ မပါဝင်ပါ။"),
    });
  }
  if (heat && comparison?.label === "higher") {
    cards.push({
      id: "heat",
      title: t("Watch heat", "အပူကို စောင့်ကြည့်ပါ"),
      text: t("Plan shade, drinking water, and work or field timing around the warmer readings, and check local health advice.", "ပိုပူသော တန်ဖိုးများနှင့်အညီ အရိပ်၊ သောက်ရေနှင့် အလုပ် သို့မဟုတ် လယ်လုပ်ချိန်ကို စီစဉ်ပြီး ဒေသကျန်းမာရေးအကြံဉာဏ်ကို စစ်ပါ။"),
      reason: t("Air temperature in the selected period is higher than the same dates in past years.", "ရွေးထားသော ကာလ၏ လေထုအပူချိန်သည် ယခင်နှစ်များ၏ တူညီသော ရက်များထက် မြင့်သည်။"),
      uncertainty: pointNote,
    });
  }
  if (!cards.length) {
    cards.push({
      id: "monitor",
      title: t("Keep watching the readings", "တိုင်းတာချက်များကို ဆက်လက်စောင့်ကြည့်ပါ"),
      text: t("Use the graph to review the daily readings, and confirm important decisions with local offices and official notices.", "နေ့စဉ်တန်ဖိုးများကို ဂရပ်ဖြင့် ပြန်ကြည့်ပြီး အရေးကြီးသော ဆုံးဖြတ်ချက်များကို ဒေသရုံးများနှင့် တရားဝင်သတိပေးချက်များဖြင့် အတည်ပြုပါ။"),
      reason: t("The selected observations do not by themselves show a clear lower-than-usual or higher-than-usual signal.", "ရွေးထားသော တိုင်းတာချက်များက ပုံမှန်ထက် နိမ့်ခြင်း သို့မဟုတ် မြင့်ခြင်းကို တစ်ခုတည်းဖြင့် ရှင်းလင်းစွာ မပြပါ။"),
      uncertainty: `${pointNote} ${noForecast}`,
    });
  }
  cards.push({
    id: "limits",
    title: t("Confirm locally", "ဒေသတွင် အတည်ပြုပါ"),
    text: t("Treat these notes as general preparation, not an official warning, farm prescription, or forecast.", "ဤမှတ်စုများကို တရားဝင်သတိပေးချက်၊ လယ်ညွှန်ကြားချက် သို့မဟုတ် ခန့်မှန်းချက် မဟုတ်ဘဲ ယေဘုယျ ပြင်ဆင်မှုအဖြစ် သတ်မှတ်ပါ။"),
    reason: t("The brief is built from the selected NASA observations and, where available, the same dates in past years.", "ဤအကျဉ်းချုပ်ကို ရွေးထားသော NASA တိုင်းတာချက်များနှင့် ရရှိနိုင်ပါက ယခင်နှစ်များ၏ တူညီသော ရက်များမှ တည်ဆောက်ထားသည်။"),
    uncertainty: t("Local conditions can differ from the sampled point, and recent NASA days may still be unpublished.", "ဒေသအခြေအနေသည် နမူနာအမှတ်နှင့် ကွာနိုင်ပြီး NASA ၏ လတ်တလောရက်များ မထုတ်ပြန်ရသေးနိုင်ပါ။"),
  });
  return cards.slice(0, 3);
}
