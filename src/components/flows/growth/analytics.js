// Growth Map analytics (§11). Replace the body of `track` with the real
// analytics client; events are also kept on window for QA in the browser.
export function track(event, props = {}) {
  try {
    if (typeof window !== "undefined") {
      window.__growthMapEvents = window.__growthMapEvents || [];
      window.__growthMapEvents.push({ event, props, at: Date.now() });
      window.dispatchEvent(new CustomEvent("growth-map-event", { detail: { event, props } }));
    }
  } catch {
    /* analytics must never break the page */
  }
}
