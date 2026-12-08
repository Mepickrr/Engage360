import { useEffect, useState } from "react";

// Max pricing enrolment state, shared by every list page that shows the banner
// (broadcasts, campaigns, flows, flows v2). Prototype only: kept in localStorage.
//   null       → not activated: show the nudge banner
//   "pending"  → activation requested, waiting for the seller to accept Meta's email
const STATUS_KEY = "engage_max_pricing_status_v1";
const DISMISS_KEY = "engage_max_pricing_banner_dismissed_v1";
const EVENT = "max-pricing-status";

const read = (key) => {
  try { return window.localStorage.getItem(key); } catch { return null; }
};
const write = (key, value) => {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch { /* storage unavailable: state just won't persist */ }
  window.dispatchEvent(new Event(EVENT));
};

export function useMaxPricingStatus() {
  const [status, setStatusState] = useState(() => read(STATUS_KEY));
  const [dismissed, setDismissedState] = useState(() => read(DISMISS_KEY) === "1");

  useEffect(() => {
    const sync = () => {
      setStatusState(read(STATUS_KEY));
      setDismissedState(read(DISMISS_KEY) === "1");
    };
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  return {
    status,
    dismissed,
    setStatus: (s) => write(STATUS_KEY, s),
    dismiss: () => write(DISMISS_KEY, "1"),
  };
}
