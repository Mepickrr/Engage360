import React from "react";
import { Wallet } from "lucide-react";
import { isUtilityTemplate } from "./FallbackLevels";
import { META_RATES } from "./PauseOnCategoryChangeCheck";

const inr = (n) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// WhatsApp steps that send a Utility template without "Pause if Meta changes the template category".
// If Meta re-categorises the template mid-send, the rest is billed at the Marketing rate, so the wallet
// has to cover the whole audience at that rate. Follow-ups reach at most the primary audience.
export function reserveSteps(sequence, audienceCount) {
  return sequence
    .filter((s) => s.channel === "whatsapp" && isUtilityTemplate(s.channel_config?.template) && !s.channel_config?.pauseOnCategoryChange?.enabled)
    .map((s) => ({
      id: s.id,
      label: s.is_primary ? "Primary" : `Follow-up ${sequenceIndex(sequence, s)}`,
      template: s.channel_config.template.name,
      upTo: !s.is_primary,
      amount: audienceCount * META_RATES.Marketing,
    }));
}

const sequenceIndex = (sequence, step) => sequence.filter((s) => !s.is_primary).findIndex((s) => s.id === step.id) + 1;

export default function CategoryChangeReserveNotice({ sequence, audienceCount, kind = "broadcast" }) {
  const steps = reserveSteps(sequence, audienceCount);
  if (!steps.length) return null;
  const total = steps.reduce((t, s) => t + s.amount, 0);

  return (
    <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] text-amber-900" data-testid="category-change-reserve-notice" role="status">
      <div className="flex items-start gap-2">
        <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">
            Keep {audienceCount > 0 ? <span data-testid="category-change-reserve-total">{steps.some((s) => s.upTo) ? "up to " : ""}{inr(total)}</span> : "enough balance"} reserved in your wallet
          </div>
          <p className="mt-0.5 leading-snug text-amber-800">
            This {kind} sends a Utility template without &quot;Pause if Meta changes the template category&quot;. If Meta re-categorises it as
            Marketing, the remaining messages are charged at ₹{META_RATES.Marketing.toFixed(2)} each, and the {kind} only keeps running while your wallet covers them.
          </p>
          {audienceCount > 0 ? (
            <ul className="mt-2 space-y-1" data-testid="category-change-reserve-steps">
              {steps.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="min-w-0 truncate">{s.label} · {s.template}</span>
                  <span className="shrink-0 text-amber-800">
                    {s.upTo ? "up to " : ""}{audienceCount.toLocaleString("en-IN")} × ₹{META_RATES.Marketing.toFixed(2)} = <strong className="text-amber-900">{inr(s.amount)}</strong>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-amber-800">Select an audience to see the amount.</p>
          )}
          <p className="mt-2 text-[11px] text-amber-700">To skip the reserve, turn on &quot;Pause if Meta changes the template category&quot; on the step.</p>
        </div>
      </div>
    </div>
  );
}
