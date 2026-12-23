/** Past-year context attached to an Explore observation response. Nothing here is a forecast. */

export type ComparisonLabel = "lower" | "near" | "higher" | "dry-season";

export interface ObservationComparison {
  available: boolean;
  reason?: string;
  metric?: "period-total" | "period-mean";
  value?: number;
  unit?: string;
  percentile?: number;
  typical?: number;
  pastYears?: number;
  baselineStart?: string;
  baselineEnd?: string;
  label?: ComparisonLabel;
}

export interface ObservationOutlook {
  available: boolean;
  reason?: string;
  windowStart?: string;
  windowEnd?: string;
  metric?: "window-total" | "window-mean";
  unit?: string;
  typical?: number;
  low?: number;
  high?: number;
  pastYears?: number;
  drySeason?: boolean;
  observed?: { value: number; start: string; end: string } | null;
  forecastAvailable: false;
}

export interface ObservationContext {
  comparison: ObservationComparison;
  outlook: ObservationOutlook;
}
