import { createElement, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChatPanel } from "@/features/explorer/components/ChatPanel";
import { answerChat } from "@/features/earthlens-chat/server/handler";
import { chatRequestSchema } from "@/features/earthlens-chat/server/validation";
import { namedParams } from "@/features/earthlens-chat/params";
import { baseConfig, mockFetch, powerFromUrl } from "./fixtures";

const TODAY = "2026-11-13";

describe("chat language and explore context", () => {
  it("renders the chat box in Myanmar", () => {
    const markup = renderToStaticMarkup(createElement(ChatPanel, {
      lang: "my",
      selectedRegionId: "yangon",
      explore: { view: "explore", topicId: "agriculture", datasetId: "rainfall", start: "2026-11-01", end: "2026-11-30", applied: true },
      inputRef: createRef<HTMLInputElement>(),
    }));
    expect(markup).toContain("ChainSa ကို မေးမြန်းရန်");
    expect(markup).toContain("ပို့ရန်");
    expect(markup).toContain("စိုက်ပျိုးရေး");
    expect(markup).toContain("မိုးရေချိန်");
    expect(markup).not.toContain("Ask ChainSa");
    expect(markup).not.toContain(">Send<");
  });

  it("accepts the current Explore selection on a chat request", () => {
    const parsed = chatRequestSchema.safeParse({
      message: "what does this show?",
      lang: "my",
      selectedRegionId: "yangon",
      explore: { view: "explore", topicId: "agriculture", datasetId: "rainfall", start: "2026-11-01", end: "2026-11-30", applied: true },
    });
    expect(parsed.success).toBe(true);
  });

  it("answers in Myanmar and uses the open rainfall selection when the question names no indicator", async () => {
    const { f } = mockFetch({ "https://power.larc.nasa.gov": (url) => Response.json(powerFromUrl(url)) });
    const response = await answerChat({
      message: "What does this show?",
      lang: "my",
      selectedRegionId: "yangon",
      explore: { view: "explore", topicId: "agriculture", datasetId: "rainfall", start: "2026-11-01", end: "2026-11-30", applied: true },
    }, { config: baseConfig(), fetchImpl: f, today: TODAY });
    expect(response.lang).toBe("my");
    expect(response.kind).toBe("environmental");
    expect(response.answer).toContain("လက်ရှိ စာမျက်နှာတွင် ကြည့်နေသည်မှာ");
    expect(response.answer).toContain("မိုးရေချိန်");
    expect(response.facts.some((fact) => fact.id === "view_rain_total")).toBe(true);
    expect(namedParams("What does this show?")).toEqual([]);
  });
});
