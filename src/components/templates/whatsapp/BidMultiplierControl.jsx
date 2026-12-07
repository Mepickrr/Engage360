import React, { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
import { formatMaxPrice, formatINR, estimatePerMessage, ENGAGE_MARKUP_PER_MESSAGE } from "./templateUtils";

// Send-time bid multiplier for templates that carry a max price (Marketing Messages API).
export const BID_MULTIPLIER = { min: 0.5, max: 3, step: 0.05, default: 1 };
const PRESETS = [0.75, 1, 1.25, 1.5, 2];

const clamp = (n) => Math.min(BID_MULTIPLIER.max, Math.max(BID_MULTIPLIER.min, n));
const fmtX = (n) => `${Number(n.toFixed(2))}×`;

export default function BidMultiplierControl({ maxPrice, value, onChange, className = "" }) {
  const multiplier = typeof value === "number" ? value : BID_MULTIPLIER.default;
  const [text, setText] = useState(String(multiplier));
  useEffect(() => { setText(String(multiplier)); }, [multiplier]);
  if (!maxPrice) return null;

  const base = Number(maxPrice.perMessage);
  const bid = base * multiplier; // max price sent to Meta
  const effective = bid + ENGAGE_MARKUP_PER_MESSAGE; // what the seller pays at most per delivered message
  const est = estimatePerMessage(bid, 7); // delivery depends only on the Meta bid, not the Engage fee
  const commit = (n) => { if (!Number.isNaN(n)) onChange(Number(clamp(n).toFixed(2))); };

  return (
    <div className={`rounded-lg border border-violet-200 bg-violet-50/40 p-3 ${className}`} data-testid="bid-multiplier">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-900">
          <TrendingUp size={13} className="text-violet-600" /> Bid multiplier
        </span>
        <span className="text-[11px] text-slate-500">Template max {formatMaxPrice(base)}</span>
      </div>
      <p className="mb-3 text-[11px] leading-snug text-slate-500">
        Adjust the template&apos;s max price for this send only, without editing the template. Applied at sending time.
      </p>

      <div className="mb-2 flex items-center gap-2">
        <input
          type="range"
          min={BID_MULTIPLIER.min}
          max={BID_MULTIPLIER.max}
          step={BID_MULTIPLIER.step}
          value={multiplier}
          onChange={(e) => commit(parseFloat(e.target.value))}
          aria-label="Bid multiplier"
          className="flex-1 accent-violet-600"
        />
        <div className="flex w-[68px] items-center rounded-md border border-slate-200 bg-white px-2 focus-within:border-violet-500">
          <input
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^\d.]/g, ""))}
            onBlur={() => { const n = parseFloat(text); if (Number.isNaN(n)) setText(String(multiplier)); else commit(n); }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            aria-label="Bid multiplier value"
            data-testid="bid-multiplier-input"
            className="w-full bg-transparent py-1 text-[12px] outline-none"
          />
          <span className="text-[12px] text-slate-400">×</span>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => commit(p)}
            aria-pressed={multiplier === p}
            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${multiplier === p ? "border-violet-600 bg-violet-600 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
          >
            {fmtX(p)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-md bg-white p-2 text-[11px]">
        <div>
          <div className="text-slate-500">Effective max price</div>
          <div className="text-[13px] font-bold text-slate-900" data-testid="bid-effective-price">{formatINR(effective)}<span className="text-[10px] font-normal text-slate-400"> / msg</span></div>
          <div className="text-[10px] text-slate-400" data-testid="bid-price-breakdown">
            {formatINR(base)} × {fmtX(multiplier)} + {formatINR(ENGAGE_MARKUP_PER_MESSAGE)} fee
          </div>
        </div>
        <div>
          <div className="text-slate-500">Est. delivery rate</div>
          <div className="text-[13px] font-bold text-slate-900">{est ? `${est.deliveryLow}–${est.deliveryHigh}%` : "—"}</div>
        </div>
      </div>
      <p className="mt-2 flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] leading-snug text-amber-800" data-testid="engage-markup-disclaimer">
        <span aria-hidden="true">ⓘ</span>
        Engage will charge {formatINR(ENGAGE_MARKUP_PER_MESSAGE)} additionally on each delivered message.
      </p>
      <p className="mt-1.5 text-[10px] text-slate-400">Range {fmtX(BID_MULTIPLIER.min)}–{fmtX(BID_MULTIPLIER.max)}. Estimates use the last 7 days of Marketing Messages API data.</p>
    </div>
  );
}
