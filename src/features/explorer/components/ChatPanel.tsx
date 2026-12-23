"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { ArrowUp, Bot, ExternalLink, LoaderCircle, Sparkles } from "lucide-react";
import { useEarthLensChat } from "../../earthlens-chat/client/useEarthLensChat";
import { StructuredAnswer } from "../../earthlens-chat/components/AnswerView";
import { exploreViewLabel, type ExploreChatContext } from "../../earthlens-chat/explore-context";
import { REGIONS } from "../../earthlens-chat/regions";

interface ChatPanelProps {
  lang: "en" | "my";
  selectedRegionId: string;
  explore?: ExploreChatContext;
  inputRef: RefObject<HTMLInputElement | null>;
}

export function ChatPanel({ lang, selectedRegionId, explore, inputRef }: ChatPanelProps) {
  const [provider] = useState<"checking" | "available" | "unavailable" | "error">("available");
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const t = (en: string, my: string) => lang === "my" ? my : en;
  const { messages, busy, send } = useEarthLensChat({
    lang,
    selectedRegionId,
    explore,
    rateLimitedText: t("Too many requests. Please wait a moment and try again.", "တောင်းဆိုမှုများလွန်းပါသည်။ ခဏစောင့်ပြီး ထပ်ကြိုးစားပါ။"),
  });
  const region = REGIONS.find((item) => item.id === selectedRegionId);
  const place = region ? (lang === "my" ? region.nameMy : region.name) : undefined;
  const viewLabel = exploreViewLabel(explore, lang, place);
  const questions = viewLabel
    ? [
        t("What does this current view show?", "လက်ရှိ ကြည့်နေသော အချက်က ဘာကို ပြသနည်း။"),
        t("Is this unusual compared with past years?", "ဤအချက်သည် ယခင်နှစ်များနှင့် နှိုင်းယှဉ်လျှင် ပုံမှန်မဟုတ်ပါသလား။"),
        t("What should I watch next for this selection?", "ဤရွေးချယ်မှုအတွက် နောက်ထပ် ဘာကို စောင့်ကြည့်ရမည်နည်း။"),
      ]
    : [
        t("What data is available for my township?", "ကျွန်ုပ်၏ မြို့နယ်အတွက် မည်သည့် အချက်အလက် ရရှိနိုင်သနည်း။"),
        t("How has rainfall changed in my selected township?", "ရွေးထားသော မြို့နယ်တွင် မိုးရေချိန် မည်သို့ ပြောင်းလဲခဲ့သနည်း။"),
        t("Which indicators help explain vegetation changes?", "အပင်ပြောင်းလဲမှုကို ရှင်းပြရန် မည်သည့် ညွှန်ကိန်းများက အထောက်အကူ ဖြစ်သနည်း။"),
      ];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (provider !== "available" || busy || !input.trim()) return;
    const message = input;
    setInput("");
    void send(message);
  }

  const enabled = provider === "available";
  return (
    <section id="ask-ai" className="chat-panel panel" aria-labelledby="chat-title" lang={lang}>
      <div className="chat-panel-heading">
        <div className="section-icon"><Bot size={21} aria-hidden="true" /></div>
        <div>
          <p className="eyebrow">{t("Evidence-grounded assistance", "အထောက်အထားအခြေပြု အကူအညီ")}</p>
          <h2 id="chat-title">{t("Ask ChainSa", "ChainSa ကို မေးမြန်းရန်")}</h2>
        </div>
        <span className={`service-pill ${enabled ? "service-ready" : "service-muted"}`}>
          <span className="status-dot" />
          {t(provider === "checking" ? "Checking AI" : provider === "available" ? "Evidence ready" : provider === "error" ? "Status unavailable" : "AI unavailable", provider === "checking" ? "ဉာဏ်ရည်တုကို စစ်ဆေးနေသည်" : provider === "available" ? "အထောက်အထား အဆင်သင့်" : provider === "error" ? "အခြေအနေ မရရှိနိုင်" : "ဉာဏ်ရည်တု မရရှိနိုင်")}
        </span>
      </div>

      {provider === "unavailable" && (
        <div className="inline-notice" role="status">
          {t("AI assistance is currently unavailable. You can still explore connected observations, charts and data sources.", "လက်ရှိတွင် ဉာဏ်ရည်တုအကူအညီ မရရှိနိုင်ပါ။ တိုင်းတာချက်များ၊ ဂရပ်များနှင့် ရင်းမြစ်များကို ဆက်လက်လေ့လာနိုင်သည်။")}
        </div>
      )}
      {provider === "error" && (
        <div className="inline-notice notice-error" role="alert">
          {t("Could not check AI provider configuration. Refresh the page to try again; no provider credentials are exposed in this check.", "ဉာဏ်ရည်တုဝန်ဆောင်မှု အခြေအနေကို စစ်ဆေးမရပါ။ စာမျက်နှာကို ပြန်ဖွင့်ပြီး စမ်းကြည့်ပါ။")}
        </div>
      )}

      <div className="conversation" aria-live="polite" aria-relevant="additions text">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="assistant-intro">
              <span className="assistant-avatar"><Sparkles size={16} aria-hidden="true" /></span>
              <p>{viewLabel
                ? t(`Ask about the current view: ${viewLabel}. Answers use retrieved evidence and include its dates, sources and limitations.`, `လက်ရှိ ကြည့်နေသော အချက်အကြောင်း မေးနိုင်သည် - ${viewLabel}။ အဖြေများသည် ရယူထားသော အထောက်အထားကို သုံးပြီး ရက်စွဲ၊ ရင်းမြစ်နှင့် ကန့်သတ်ချက်များ ပါဝင်သည်။`)
                : t("Ask a question in English or Myanmar. Answers use retrieved evidence and include its dates, sources and limitations.", "အင်္ဂလိပ် သို့မဟုတ် မြန်မာဘာသာဖြင့် မေးနိုင်သည်။ အဖြေများသည် ရယူထားသော အထောက်အထားကို သုံးပြီး ရက်စွဲ၊ ရင်းမြစ်နှင့် ကန့်သတ်ချက်များ ပါဝင်သည်။")}</p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => {
            const response = message.response;
            return (
              <article key={`${index}-${message.role}`} className={`message message-${message.role}${message.error ? " message-error" : ""}`}>
                {response && (response.kind === "environmental" || response.kind === "needs_region") ? <div className="structured-answer-host"><StructuredAnswer r={response} lang={lang}/></div> : <p className="message-content">{message.content}</p>}
                {response && (
                  <div className="message-evidence">
                    <p>
                      {(lang === "my" ? response.region?.nameMy : response.region?.name) ?? t("General question", "အထွေထွေမေးခွန်း")} · {response.period ? `${response.period.start} — ${response.period.end}` : t("No observation period", "တိုင်းတာမှုကာလ မရှိပါ")}
                      {response.generator === "template" ? ` · ${t("Evidence-based template", "အထောက်အထားအခြေပြု အဖြေ")}` : response.model ? ` · ${response.model}` : ` · ${t("AI-assisted", "ဉာဏ်ရည်တုအကူအညီဖြင့်")}`}
                    </p>
                    {response.sources.map((source) => (
                      <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                        {source.name}<ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ))}
                    {response.limitations.length > 0 && <p>{response.limitations.join(" ")}</p>}
                  </div>
                )}
              </article>
            );
          })
        )}
        {busy && (
          <div className="loading-message" role="status">
            <LoaderCircle className="spin" size={16} aria-hidden="true" /> {t("Checking NASA evidence and preparing an answer…", "NASA အထောက်အထားများကို စစ်ဆေးပြီး အဖြေပြင်ဆင်နေသည်…")}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="suggested-questions">{questions.map(question=><button key={question} type="button" disabled={!enabled||busy} onClick={()=>void send(question)}>{question}</button>)}</div>
      <form className="chat-compose" onSubmit={submit}>
        <label className="sr-only" htmlFor="earthlens-chat-input">{t("Message ChainSa", "ChainSa ထံ စာပို့ရန်")}</label>
        <input
          id="earthlens-chat-input"
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={viewLabel ? t("Ask about the category and indicator on this page…", "ဤစာမျက်နှာရှိ အမျိုးအစားနှင့် ညွှန်ကိန်းအကြောင်း မေးပါ…") : t("Ask about a township, rainfall, agriculture, water, or environmental change…", "မြို့နယ်၊ မိုးရေချိန်၊ စိုက်ပျိုးရေး၊ ရေ သို့မဟုတ် ပတ်ဝန်းကျင်ပြောင်းလဲမှုအကြောင်း မေးပါ…")}
          maxLength={1000}
          disabled={!enabled || busy}
          lang={lang}
        />
        <button type="submit" disabled={!enabled || busy || !input.trim()} aria-label={t("Send message", "စာပို့ရန်")}>
          {busy ? <LoaderCircle className="spin" size={18} /> : <ArrowUp size={19} />}
          <span>{t("Send", "ပို့ရန်")}</span>
        </button>
      </form>
      <p className="chat-context">
        {viewLabel
          ? t(`Context: ${viewLabel} · Uses retrieved NASA evidence when available`, `အကြောင်းအရာ — ${viewLabel} · ရရှိနိုင်ပါက NASA အထောက်အထားများကို အသုံးပြုသည်`)
          : lang === "my" ? `အကြောင်းအရာ — ${region ? region.nameMy + " ကိုယ်စားပြု တည်နေရာ" : "မြန်မာနိုင်ငံ"} · ရရှိနိုင်ပါက NASA အထောက်အထားများကို အသုံးပြုသည်` : `Context: ${region ? region.name + " regional reference point" : "Myanmar"} · Uses retrieved NASA evidence when available`}
      </p>
    </section>
  );
}
