import type { AnalyticsEvent } from "./events.ts";
export const measurementId = process.env.GA4_MEASUREMENT_ID ?? "";
export const analyticsEnabled =
  process.env.NODE_ENV === "production" &&
  process.env.ANALYTICS_ENABLED === "true" &&
  /^G-[A-Z0-9]{4,}$/.test(measurementId);
type Sink = (event: AnalyticsEvent) => void;
let sink: Sink | undefined;
const queue: AnalyticsEvent[] = [];
export function installTracking(next: Sink) {
  sink = next;
  for (const event of queue.splice(0)) track(event);
  return () => {
    if (sink === next) sink = undefined;
  };
}
export function track(event: AnalyticsEvent) {
  if (!analyticsEnabled) return;
  try {
    if (sink) sink(event);
    else {
      queue.push(event);
      if (queue.length > 30) queue.shift();
    }
  } catch {}
}
