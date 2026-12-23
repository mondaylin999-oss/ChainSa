import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ObservationBrief } from "@/features/explorer/components/ObservationBrief";
import { DATASETS } from "@/features/explorer/catalog";
import type { ObservationResponse } from "@/features/explorer/client/data-service";
import { answerFormat } from "@/features/earthlens-chat/config/answer-format";

const result: ObservationResponse = {
  dataset: DATASETS.find(dataset => dataset.id === "rainfall")!,
  region: { id: "yangon", name: "Yangon", nameMy: "ရန်ကုန်", lat: 16.8, lon: 96.1 },
  period: { start: "2025-01-01", end: "2025-01-31" },
  observations: [{ date: "2025-01-01", value: 0 }, { date: "2025-01-02", value: null }, { date: "2025-01-03", value: 4 }],
  summary: { count: 2, mean: 2, min: 0, max: 4, latest: 4 },
  source: { name: "NASA POWER", url: "https://power.larc.nasa.gov/" },
  geographicCoverage: "Regional reference point",
  observedAt: "2025-02-01T00:00:00Z",
  missingCount: 1,
  context: {
    comparison: { available: true, metric: "period-total", value: 4, unit: "mm", percentile: 12, typical: 18, pastYears: 16, baselineStart: "2009-01-01", baselineEnd: "2025-12-31", label: "lower" },
    outlook: { available: true, windowStart: "2025-01-04", windowEnd: "2025-02-02", metric: "window-total", unit: "mm", typical: 6, low: 1, high: 14, pastYears: 16, drySeason: true, observed: { value: 5, start: "2025-01-04", end: "2025-02-02" }, forecastAvailable: false },
  },
};

describe("observation brief", () => {
  it("shows the seven sections, with the graph after the brief and no forecast claim", () => {
    const markup = renderToStaticMarkup(createElement(ObservationBrief, { result, lang: "en", chart: createElement("div", null, "GRAPH"), details: createElement("p", null, "SOURCE DETAILS") }));
    for (const heading of ["1 · PLACE AND PERIOD", "2 · WHAT THE OBSERVATIONS SHOW", "3 · HOW UNUSUAL IT IS", "4 · WHAT TO WATCH NEXT", "5 · HOW TO PREPARE", "6 · THE GRAPH", "7 · SOURCE AND LIMITS"]) {
      expect(markup).toContain(heading);
    }
    expect(markup.indexOf("5 · HOW TO PREPARE")).toBeLessThan(markup.indexOf("6 · THE GRAPH"));
    expect(markup).toContain("GRAPH");
    expect(markup).toContain("SOURCE DETAILS");
    expect(markup).toContain("A reliable 30-day forecast cannot be calculated yet.");
    expect(markup).toContain("NOT a forecast");
    expect(markup).toContain("lower than usual");
    expect(markup).toContain(answerFormat.disclaimer.en);
    expect(markup).not.toContain("will rain");
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('aria-expanded="true"');
  });

  it("keeps each brief section closed until its arrow is used", () => {
    const markup = renderToStaticMarkup(createElement(ObservationBrief, { result, lang: "en", chart: createElement("div", null, "GRAPH"), details: createElement("p", null, "SOURCE DETAILS") }));
    expect(markup.match(/aria-expanded="false"/g)?.length).toBe(7);
    expect(markup).toContain("Click the arrow to open the full note.");
  });

  it("keeps the same seven sections in Myanmar", () => {
    const markup = renderToStaticMarkup(createElement(ObservationBrief, { result, lang: "my", chart: createElement("div", null, "GRAPH"), details: createElement("p", null, "SOURCE") }));
    expect(markup).toContain("၁ · နေရာနှင့် ကာလ");
    expect(markup).toContain("၆ · ဂရပ်");
    expect(markup).toContain("ခန့်မှန်းချက် မဟုတ်ပါ");
    expect(markup).toContain(answerFormat.disclaimer.my);
  });
});
