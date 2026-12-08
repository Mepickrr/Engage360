import React, { useEffect, useState } from "react";
import { TrendingUp, ChevronDown } from "lucide-react";
import { formatMaxPrice, formatINR, ENGAGE_MARKUP_PER_MESSAGE } from "./templateUtils";

// Send-time bid multiplier for templates that carry a max price (Marketing Messages API).
// Shared by flows v1/v2 (label "Journey"), the campaign builder and the broadcast builder.
export const BID_MULTIPLIER = { min: 0.5, max: 3, step: 0.05, default: 1 };
const PRESETS = [0.75, 1, 1.25, 1.5, 2];

// The slider covers 0.5×–3×; a typed value can be any positive number.
const clamp = (n) => Math.min(BID_MULTIPLIER.max, Math.max(BID_MULTIPLIER.min, n));
const round2 = (n) => Number(n.toFixed(2));
const fmtX = (n) => `${round2(n)}×`;

function Row({ title, hint, value, strong = false }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <div className={`text-[11.5px] ${strong ? "font-semibold" : "font-medium"} text-slate-900`}>{title}</div>
        <div className="text-[10px] leading-snug text-slate-500">{hint}</div>
      </div>
      <div className={`shrink-0 text-[11.5px] text-slate-900 ${strong ? "font-semibold" : ""}`}>{value}</div>
    </div>
  );
}

export default function BidMultiplierControl({ maxPrice, value, onChange, label = "Broadcast", className = "" }) {
  // Advanced pricing is on once a multiplier is stored; off means the template max is used as-is (1×).
  const enabled = typeof value === "number";
  const multiplier = enabled ? value : BID_MULTIPLIER.default;
  const [text, setText] = useState(String(multiplier));
  const [open, setOpen] = useState(false);
  useEffect(() => { setText(String(multiplier)); }, [multiplier]);
  if (!maxPrice) return null;

  const base = Number(maxPrice.perMessage);
  const bid = base * multiplier; // max price sent to Meta
  const fee = ENGAGE_MARKUP_PER_MESSAGE;
  const total = bid + fee; // most the seller pays per delivered message
  const commit = (n) => { if (!Number.isNaN(n)) onChange(round2(clamp(n))); };
  const commitTyped = (n) => {
    const v = Number.isNaN(n) ? NaN : round2(n);
    if (Number.isNaN(v) || v <= 0) setText(String(multiplier));
    else onChange(v);
  };

  return (
    <div className={`rounded-lg border border-violet-200 bg-violet-50/40 p-3 ${className}`} data-testid="bid-multiplier">
      {/* ── Advanced pricing toggle; the multiplier is only editable when it's on ── */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-900">
            <TrendingUp size={13} className="text-violet-600" /> Advanced pricing
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
            Set a bid multiplier on the template max ({formatMaxPrice(base)}) for this {label.toLowerCase()} only.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Advanced pricing"
          data-testid="advanced-pricing-toggle"
          onClick={() => onChange(enabled ? undefined : BID_MULTIPLIER.default)}
          className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${enabled ? "bg-violet-600" : "bg-slate-300"}`}
        >
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${enabled ? "left-[18px]" : "left-0.5"}`} />
        </button>
      </div>

      {enabled && (
        <div className="mt-3 rounded-md border border-violet-100 bg-white p-2.5" data-testid="bid-multiplier-controls">
          <div className="mb-2 text-[11.5px] font-medium text-slate-700">{label} bid multiplier</div>
          <div className="mb-2 flex items-center gap-2">
            <input
              type="range"
              min={BID_MULTIPLIER.min}
              max={BID_MULTIPLIER.max}
              step={BID_MULTIPLIER.step}
              value={clamp(multiplier)}
              onChange={(e) => commit(parseFloat(e.target.value))}
              aria-label="Bid multiplier"
              className="flex-1 accent-violet-600"
            />
            <div className="flex w-[68px] items-center rounded-md border border-slate-200 bg-white px-2 focus-within:border-violet-500">
              <input
                inputMode="decimal"
                value={text}
                onChange={(e) => setText(e.target.value.replace(/[^\d.]/g, ""))}
                onBlur={() => commitTyped(parseFloat(text))}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                aria-label="Bid multiplier value"
                data-testid="bid-multiplier-input"
                className="w-full bg-transparent py-1 text-[12px] outline-none"
              />
              <span className="text-[12px] text-slate-400">×</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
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
        </div>
      )}

      {/* ── Price summary; click to expand the full breakdown ── */}
      <div className="mt-3 overflow-hidden rounded-md border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="bid-breakdown"
          data-testid="bid-summary-toggle"
          className="w-full px-2.5 py-2 text-left hover:bg-slate-50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-slate-700">Total max price</span>
            <span className="flex items-center gap-1">
              <span className="text-[14px] font-bold text-slate-900" data-testid="bid-effective-price">{formatINR(total)}</span>
              <span className="text-[10px] text-slate-400">/ msg</span>
              <ChevronDown size={14} className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
            <span>Meta max {formatINR(bid)}</span>
            <span>+ Engage fee {formatINR(fee)}</span>
          </div>
        </button>

        {open && (
          <div id="bid-breakdown" data-testid="bid-breakdown" className="border-t border-slate-100">
            <div className="divide-y divide-slate-100 px-2.5">
              <Row title="Template max price" hint="Set on the template" value={formatINR(base)} />
              <Row title={`${label} multiplier`} hint={`For this ${label.toLowerCase()} only`} value={fmtX(multiplier)} />
              <Row
                title="Set max price"
                hint={<span data-testid="bid-price-breakdown">{formatINR(base)} × {fmtX(multiplier)} · most Meta can charge</span>}
                value={<span data-testid="bid-meta-price">{formatINR(bid)}</span>}
                strong
              />
              <Row title="Engage fee" hint="Fixed · delivered messages only" value={<span data-testid="engage-markup-fee">+ {formatINR(fee)}</span>} />
            </div>
            <div className="mx-2.5 flex items-center justify-between border-t-[3px] border-double border-slate-700 py-2">
              <span className="text-[12px] font-semibold text-slate-900">Total max price</span>
              <span className="text-[16px] font-bold text-slate-900">{formatINR(total)}</span>
            </div>
            <p className="border-t border-slate-100 bg-slate-50 px-2.5 py-2 text-[10px] leading-snug text-slate-600">
              <strong className="text-slate-800">When a max price is set, Meta will charge that max price or lower for delivery.</strong>{" "}
              Set it the same as, lower than, or higher than the published rate to match this {label.toLowerCase()}&apos;s objective.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
