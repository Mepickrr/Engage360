import React, { useState } from "react";
import { Info, ChevronDown, Check } from "lucide-react";
import {
  PRICE_COUNTRIES, SUGGESTED_MAX_PRICE, ESTIMATE_WINDOWS, formatINR, estimatePerMessage, isOutsideSuggestedRange,
} from "./templateUtils";

function InfoTip({ text }) {
  return (
    <span className="group relative inline-flex">
      <Info size={13} className="cursor-help text-slate-400" />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 w-[220px] -translate-x-1/2 rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px] font-normal normal-case leading-snug tracking-normal text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
        {text}
      </span>
    </span>
  );
}

// Left panel: country + maximum price per message (₹).
export function MaxPriceInputs({ value, onChange, error }) {
  const outside = isOutsideSuggestedRange(value.amount);
  return (
    <div className="grid grid-cols-2 gap-4" data-testid="max-price-inputs">
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Country with most recipients <InfoTip text="Prices and estimates are based on the country where most of your recipients are." />
        </div>
        {/* Fixed to India for now — shown read-only, not selectable. */}
        <div
          data-testid="max-price-country"
          aria-readonly="true"
          className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] text-slate-700"
        >
          <span aria-hidden="true">🇮🇳</span>
          {PRICE_COUNTRIES.find((c) => c.id === value.country)?.label || "India"}
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Maximum price per message <InfoTip text="The most you're willing to pay to deliver one message. You're never charged more than this." />
        </div>
        <div className={`flex items-center rounded-lg border bg-white px-3 focus-within:border-[#6C3AE8] ${error ? "border-red-300" : "border-slate-200"}`}>
          <span className="text-[13px] text-slate-500">₹</span>
          <input
            inputMode="decimal"
            value={value.amount}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d.]/g, "");
              if (/^\d{0,4}(\.\d{0,2})?$/.test(v)) onChange({ ...value, amount: v });
            }}
            onBlur={() => { const n = parseFloat(value.amount); if (n > 0) onChange({ ...value, amount: n.toFixed(2) }); }}
            placeholder="0.00"
            aria-label="Maximum price per message"
            data-testid="max-price-amount"
            className="w-full bg-transparent py-2.5 pl-1.5 text-[13px] outline-none"
          />
        </div>
        <p className={`mt-1.5 text-[11px] ${error ? "text-red-500" : outside ? "text-amber-600" : "text-slate-400"}`} data-testid="max-price-hint">
          {error || `Suggested maximum price: ${formatINR(SUGGESTED_MAX_PRICE.min)}–${formatINR(SUGGESTED_MAX_PRICE.max)} per message`}
        </p>
        {!error && outside && (
          <p className="mt-0.5 text-[11px] text-slate-500" data-testid="max-price-outside-note">
            Outside the suggested range. You can still create this template, but estimates aren&apos;t available.
          </p>
        )}
      </div>
    </div>
  );
}

// Right panel: estimated cost + delivery per message for the entered max price.
// `caption` optionally says which price the estimate is for (e.g. template max × bid multiplier).
export function EstimatedResults({ amount, caption, className = "mb-4" }) {
  const [windowDays, setWindowDays] = useState(1);
  const [open, setOpen] = useState(false);
  const outside = isOutsideSuggestedRange(amount);
  const est = outside ? null : estimatePerMessage(amount, windowDays);
  const label = ESTIMATE_WINDOWS.find((w) => w.id === windowDays).label;

  return (
    <div className={`${className} rounded-xl border border-slate-200 bg-white p-4`} data-testid="estimated-results">
      <div className={`${caption ? "mb-0.5" : "mb-3"} text-[15px] font-bold text-slate-900`}>Estimated results</div>
      {caption && <div className="mb-3 text-[11.5px] text-slate-500" data-testid="estimate-caption">{caption}</div>}
      <div className="mb-3">
        <div className="text-[12px] text-slate-500">Estimated cost per message</div>
        <div className="text-[17px] font-bold text-slate-900" data-testid="estimate-cost">
          {est ? `${formatINR(est.costLow)}–${formatINR(est.costHigh)}` : "—"}
        </div>
      </div>
      <div className="mb-3">
        <div className="text-[12px] text-slate-500">Estimated delivery rate per message</div>
        <div className="text-[17px] font-bold text-slate-900" data-testid="estimate-delivery">
          {est ? `${est.deliveryLow}%–${est.deliveryHigh}%` : "—"}
        </div>
      </div>

      {!outside && (
      <div className="relative mb-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          data-testid="estimate-window"
          aria-haspopup="listbox"
          aria-expanded={open}
          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-[13px] text-slate-800 ${open ? "border-slate-300 bg-slate-100" : "border-slate-300 bg-white hover:bg-slate-50"}`}
        >
          Based on the {label.toLowerCase()}
          <ChevronDown size={15} className="text-slate-600" />
        </button>
        {open && (
          <ul role="listbox" className="absolute left-0 right-0 top-full z-20 mt-1 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {ESTIMATE_WINDOWS.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={w.id === windowDays}
                  onClick={() => { setWindowDays(w.id); setOpen(false); }}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] hover:bg-slate-100 ${w.id === windowDays ? "font-medium text-slate-900" : "text-slate-700"}`}
                >
                  {w.label}
                  {w.id === windowDays && <Check size={13} className="text-[#6C3AE8]" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500">
        Cost and delivery rate estimates are generated using historical data associated with the Marketing Messages API for WhatsApp and the parameters entered. Results may vary.
      </p>
    </div>
  );
}
