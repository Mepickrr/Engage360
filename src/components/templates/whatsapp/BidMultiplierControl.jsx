import React, { useEffect, useState } from "react";
import { TrendingUp, ChevronDown } from "lucide-react";
import { formatINR, ENGAGE_MARKUP_PER_MESSAGE } from "./templateUtils";

// Send-time max price for templates that carry a max price (Marketing Messages API).
// Shared by flows v1/v2 (label "Journey"), the campaign builder and the broadcast builder.
// The seller types a ₹ max price; it is stored as a multiplier on the template max
// (value = price / template max) so saved drafts and summaries keep working.
export const BID_MULTIPLIER = { min: 0.5, max: 3, step: 0.05, default: 1 };

const round2 = (n) => Number(n.toFixed(2));

export default function BidMultiplierControl({ maxPrice, value, onChange, label = "Broadcast", className = "" }) {
  // Custom pricing is on once a value is stored; off means the template max is used as-is.
  const enabled = typeof value === "number";
  const base = maxPrice ? Number(maxPrice.perMessage) : 0;
  const price = round2(base * (enabled ? value : 1)); // max price sent to Meta
  const [text, setText] = useState(price.toFixed(2));
  const [open, setOpen] = useState(false);
  useEffect(() => { setText(price.toFixed(2)); }, [price]);
  if (!maxPrice) return null;

  const total = price + ENGAGE_MARKUP_PER_MESSAGE; // most the seller pays per delivered message
  const commitTyped = () => {
    const n = parseFloat(text);
    if (Number.isNaN(n) || n <= 0) setText(price.toFixed(2));
    else onChange(round2(n) / base);
  };
  const noun = label.toLowerCase();

  return (
    <div className={`rounded-lg border border-violet-200 bg-violet-50/40 p-3 ${className}`} data-testid="bid-multiplier">
      <p className="text-[11.5px] leading-snug text-slate-600" data-testid="max-price-header">
        Pay only for delivered messages, never more than your max price. Better-performing templates often cost less.
      </p>

      {/* ── Advanced configuration: custom max price for this campaign/journey ── */}
      <div className="mt-3 flex items-start justify-between gap-3 border-t border-violet-100 pt-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-900">
            <TrendingUp size={13} className="text-violet-600" /> Advanced configuration
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
            {enabled ? `Custom max price for this ${noun} only.` : `Using the template max price of ${formatINR(base)}.`}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Advanced configuration"
          data-testid="advanced-pricing-toggle"
          onClick={() => onChange(enabled ? undefined : BID_MULTIPLIER.default)}
          className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${enabled ? "bg-violet-600" : "bg-slate-300"}`}
        >
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${enabled ? "left-[18px]" : "left-0.5"}`} />
        </button>
      </div>

      {enabled && (
        <div className="mt-3" data-testid="bid-multiplier-controls">
          <label htmlFor="custom-max-price" className="mb-1 block text-[11.5px] font-medium text-slate-700">
            {label} max price per message
          </label>
          <div className="flex items-center rounded-md border border-slate-200 bg-white px-2.5 focus-within:border-violet-500">
            <span className="text-[13px] text-slate-500">₹</span>
            <input
              id="custom-max-price"
              inputMode="decimal"
              value={text}
              onChange={(e) => setText(e.target.value.replace(/[^\d.]/g, ""))}
              onBlur={commitTyped}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              data-testid="bid-multiplier-input"
              className="w-full bg-transparent py-2 pl-1.5 text-[13px] outline-none"
            />
          </div>
        </div>
      )}

      {/* ── Final price; click to see what it's made of ── */}
      <div className="mt-3 overflow-hidden rounded-md border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="final-price-breakdown"
          data-testid="bid-summary-toggle"
          className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left hover:bg-slate-50"
        >
          <div>
            <div className="text-[11.5px] font-medium text-slate-700">Final max price</div>
            <div className="text-[10px] text-slate-400">Includes Engage convenience fee</div>
          </div>
          <span className="flex items-center gap-1">
            <span className="text-[14px] font-bold text-slate-900" data-testid="bid-effective-price">{formatINR(total)}</span>
            <span className="text-[10px] text-slate-400">/ msg</span>
            <ChevronDown size={14} className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
        {open && (
          <div id="final-price-breakdown" data-testid="bid-breakdown" className="divide-y divide-slate-100 border-t border-slate-100 px-2.5 text-[11px]">
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-600">{enabled ? `Max price (set for this ${noun})` : "Max price (template)"}</span>
              <span className="text-slate-900" data-testid="bid-meta-price">{formatINR(price)}</span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-600">Engage convenience fee</span>
              <span className="text-slate-900" data-testid="engage-markup-fee">+ {formatINR(ENGAGE_MARKUP_PER_MESSAGE)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
