import React, { useState } from "react";
import { MessageCircle, MessageSquare, Clock, RotateCw, Info, ExternalLink, Reply, Copy, ChevronLeft, ChevronRight, ChevronDown, Tag, CopyPlus, Wallet } from "lucide-react";
import { CATEGORY_META } from "./data";

// Structured "Message preview" for broadcasts that carry a send sequence (see data.js → sequence):
//   step tabs (Primary, Follow-up 1 …, with their send condition)
//   → group tabs inside a step (Primary · Category change · Template pausing), Primary preselected
//   → fallback stepper inside a group (Fallback 1 → 2, in order)
//   → one slot: preview, first send time, template analytics by category and the smart-retry split.

const num = (n) => (n == null ? "—" : Number(n).toLocaleString("en-IN"));
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : "—");
const rupees = (n) => `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const CHANNEL = {
  whatsapp: { label: "WhatsApp", Icon: MessageCircle, fg: "text-emerald-600" },
  sms: { label: "SMS", Icon: MessageSquare, fg: "text-amber-600" },
};

const STATUS = {
  active: { label: "Active", cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  paused: { label: "Paused", cls: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  disabled: { label: "Disabled", cls: "bg-rose-50 text-rose-700", dot: "bg-rose-500" },
};

const volumeOf = (slot) => Object.values(slot.byCategory || {}).reduce((s, v) => s + v.sent, 0);
const hasRun = (slot) => !!slot.firstSentAt && volumeOf(slot) > 0;

function StatusTag({ status }) {
  const s = STATUS[status] || STATUS.active;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.cls}`} data-testid="slot-status">
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function CategoryTag({ category }) {
  const c = CATEGORY_META[category];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.bg} ${c.fg}`}>{c.label}</span>;
}

function renderBody(text) {
  return text.split(/(\*[^*\n]+\*|{{[^}]+}}|\n)/g).map((part, i) => {
    if (part === "\n") return <br key={i} />;
    if (/^\*[^*]+\*$/.test(part)) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (/^{{[^}]+}}$/.test(part)) return <span key={i} className="rounded bg-indigo-50 px-1 font-mono text-[11.5px] text-indigo-600">{part}</span>;
    return part;
  });
}

function Bubble({ preview, channel }) {
  if (channel === "sms") {
    return (
      <div className="rounded-xl bg-slate-100 p-3" data-testid="slot-preview">
        <div className="mb-2 text-center text-[10.5px] font-semibold tracking-wide text-slate-400">SMS · STUDDM</div>
        <div className="max-w-[280px] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-[12.5px] leading-relaxed text-slate-800 shadow-sm">{renderBody(preview.body)}</div>
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-[#E9E3DC] p-3" data-testid="slot-preview">
      <div className="max-w-[300px] overflow-hidden rounded-xl rounded-tl-sm bg-white shadow-sm">
        {preview.header?.type === "image" && preview.header.url && (
          <img src={preview.header.url} alt="" data-testid="slot-preview-image" className="block h-[130px] w-full object-cover p-1 rounded-xl" />
        )}
        <div className="px-3 pb-1 pt-2 text-[12.5px] leading-relaxed text-slate-800">{renderBody(preview.body)}</div>
        {preview.footer && <div className="px-3 pb-1 text-[11px] text-slate-400">{preview.footer}</div>}
        <div className="px-3 pb-1.5 text-right text-[10px] text-slate-400">now</div>
        {(preview.buttons || []).map((b) => {
          const type = String(b.type).toLowerCase();
          const Icon = type === "url" ? ExternalLink : type === "copy_code" ? Copy : Reply;
          return (
            <div key={b.label || b.code} className="flex items-center justify-center gap-1.5 border-t border-slate-100 py-2 text-[12.5px] font-medium text-sky-600">
              <Icon className="h-3.5 w-3.5" />
              {b.label || "Copy offer code"}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Template analytics: one column per billed category (+ Total when more than one).
function CategoryTable({ byCategory }) {
  const cols = Object.entries(byCategory).map(([category, v]) => ({ key: category, tag: <CategoryTag category={category} />, ...v, spend: v.delivered * v.rate }));
  const showTotal = cols.length > 1;
  const total = showTotal && {
    key: "total",
    tag: <span className="inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-700">Total</span>,
    sent: cols.reduce((s, c) => s + c.sent, 0),
    delivered: cols.reduce((s, c) => s + c.delivered, 0),
    read: cols.some((c) => c.read != null) ? cols.reduce((s, c) => s + (c.read || 0), 0) : null,
    clicked: cols.reduce((s, c) => s + c.clicked, 0),
    rate: null,
    spend: cols.reduce((s, c) => s + c.spend, 0),
  };
  const all = showTotal ? [...cols, total] : cols;
  const rows = [
    ["Sent", (c) => num(c.sent)],
    ["Delivered", (c) => num(c.delivered), (c) => pct(c.delivered, c.sent)],
    ["Read", (c) => num(c.read), (c) => (c.read == null ? "" : pct(c.read, c.delivered))],
    ["Clicked", (c) => num(c.clicked), (c) => pct(c.clicked, c.read ?? c.delivered)],
    ["Rate", (c) => (c.rate == null ? "" : `₹${c.rate.toFixed(2)}`), (c) => (c.rate == null ? "" : "/ msg")],
    ["Spend", (c) => rupees(c.spend)],
  ];
  return (
    <table className="w-full text-[12px]" data-testid="slot-category-table">
      <thead>
        <tr>
          <th className="w-[84px]" />
          {all.map((c) => <th key={c.key} className="pb-1.5 text-right font-normal">{c.tag}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, val, sub]) => (
          <tr key={label} className="border-t border-slate-100">
            <td className={`py-1.5 text-slate-500 ${label === "Spend" ? "font-semibold text-slate-700" : ""}`}>{label}</td>
            {all.map((c) => (
              <td key={c.key} className={`py-1.5 text-right tabular-nums ${c.key === "total" ? "bg-violet-50/50" : ""}`} data-testid={`cat-${c.key}-${label.toLowerCase()}`}>
                <span className={`font-semibold ${label === "Spend" ? "text-slate-900" : "text-slate-800"}`}>{val(c)}</span>
                {sub && sub(c) && <span className="ml-1 text-[10px] text-slate-400">{sub(c)}</span>}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Smart-retry split: the summary counts only the retry attempts (what smart retry re-sent and recovered);
// expand for every attempt, with the first attempt shown as context.
function RetryTable({ attempts }) {
  const [open, setOpen] = useState(false);
  const retries = attempts.slice(1);
  const retried = retries.reduce((t, a) => t + a.sent, 0);
  const recovered = retries.reduce((t, a) => t + a.delivered, 0);
  const stats = [
    ["Retry rounds", retries.length, ""],
    ["Retried", num(retried), "msgs"],
    ["Delivered", num(recovered), pct(recovered, retried), "text-emerald-700"],
    ["Still failed", num(retried - recovered), "", "text-rose-600"],
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200" data-testid="slot-retry-table">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        data-testid="retry-summary-toggle"
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-slate-50"
      >
        <div className="grid flex-1 grid-cols-4 gap-2">
          {stats.map(([label, value, sub, cls = "text-slate-900"]) => (
            <div key={label} data-testid={`retry-total-${label.toLowerCase().replace(/ /g, "-")}`}>
              <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
              <div className={`text-[13px] font-semibold tabular-nums ${cls}`}>
                {value}
                {sub && <span className="ml-1 text-[10px] font-normal text-slate-400">{sub}</span>}
              </div>
            </div>
          ))}
        </div>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <table className="w-full border-t border-slate-100 bg-slate-50/60 text-[11.5px]" data-testid="retry-breakdown">
          <thead>
            <tr className="text-[10px] uppercase tracking-wide text-slate-400">
              <th className="px-3 pb-1 pt-2 text-left font-medium">Attempt</th>
              {["Sent", "Delivered", "Read", "Clicked", "Failed"].map((h) => <th key={h} className="pb-1 pt-2 pr-3 text-right font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {attempts.map((a, i) => (
              <tr key={a.label} className={`border-t border-slate-100 ${i === 0 ? "text-slate-400" : ""}`} data-testid={`retry-row-${a.label}`}>
                <td className={`px-3 py-1.5 ${i === 0 ? "" : "text-slate-700"}`}>
                  {a.label}
                  {i === 0 && <span className="ml-1 text-[10px]">(before retry)</span>}
                </td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{num(a.sent)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{num(a.delivered)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{num(a.read)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{num(a.clicked)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums text-rose-600">{num(a.sent - a.delivered)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function SubHead({ children }) {
  return <div className="mb-2 mt-4 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">{children}</div>;
}

function SlotCard({ slot, channel, smartRetry, testId }) {
  const ran = hasRun(slot);
  return (
    <div data-testid={testId}>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 min-w-0 truncate font-mono text-[12.5px] font-semibold text-slate-900" title={slot.name}>{slot.name}</span>
        <CategoryTag category={slot.category} />
        <StatusTag status={slot.status} />
        {slot.maxPrice != null && (
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700" data-testid="slot-max-price">
            <Tag className="h-3 w-3" /> Max ₹{slot.maxPrice.toFixed(2)}
          </span>
        )}
        {slot.autoDuplicate && (
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700" data-testid="slot-auto-duplicate">
            <CopyPlus className="h-3 w-3" /> Auto duplicate · opt-out added
          </span>
        )}
      </div>
      <div className="mb-3 flex items-center gap-1.5 text-[12px] text-slate-600" data-testid="slot-first-sent">
        <Clock className="h-3.5 w-3.5 text-slate-400" />
        First sent: {slot.firstSentAt ? <strong className="font-semibold text-slate-900">{slot.firstSentAt}</strong> : <span className="text-slate-400">— Not sent</span>}
      </div>
      {slot.stopped && (
        <div className="mb-3 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11.5px] text-rose-800" data-testid="slot-stopped">
          <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span>
            <strong>{slot.firstSentAt ? "Stopped" : "Didn't start"}</strong> at {slot.stopped.at.split(", ").pop()}: {slot.stopped.reason.toLowerCase()}.
            {slot.stopped.unsent != null && <> <strong>{num(slot.stopped.unsent)}</strong> messages not sent.</>}
          </span>
        </div>
      )}
      {slot.note && (
        <p className="mb-3 flex items-start gap-1.5 text-[11.5px] text-slate-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" /> {slot.note}
        </p>
      )}
      <Bubble preview={slot.preview} channel={channel} />

      {ran ? (
        <>
          <SubHead>Template analytics</SubHead>
          <CategoryTable byCategory={slot.byCategory} />
          {slot.maxPrice != null && (
            <p className="mt-2 text-[11px] text-slate-500" data-testid="slot-max-price-note">
              Max price ₹{slot.maxPrice.toFixed(2)} per message. Meta charged an average of ₹{Object.values(slot.byCategory)[0].rate.toFixed(2)}, only for delivered messages.
            </p>
          )}
          <SubHead>{smartRetry ? "Smart retry split" : "Delivery attempts"}</SubHead>
          {smartRetry ? <RetryTable attempts={slot.attempts} /> : <p className="text-[11.5px] text-slate-500">Smart retry is off for this step: each message was attempted once.</p>}
        </>
      ) : (
        <div className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-[12px] text-slate-500" data-testid="slot-not-run">
          {slot.stopped ? "Nothing sent: the step stopped before this template could run." : "No Utility or Marketing messages sent. This template didn't get a chance to run."}
        </div>
      )}
    </div>
  );
}

// Fallback 1 → Fallback 2 …, each chip shows the status and whether it ran.
function FallbackStepper({ slots, index, onIndex, groupId }) {
  return (
    <div className="mb-3 flex items-center gap-2" data-testid={`fallback-stepper-${groupId}`}>
      <button type="button" aria-label="Previous fallback" disabled={index === 0} onClick={() => onIndex(index - 1)} className="rounded p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
      <div className="flex flex-1 items-center gap-1.5">
        {slots.map((sl, i) => (
          <React.Fragment key={sl.name}>
            {i > 0 && <span className="h-px w-4 bg-slate-300" />}
            <button
              type="button"
              aria-current={i === index ? "step" : undefined}
              data-testid={`fallback-step-${groupId}-${i + 1}`}
              onClick={() => onIndex(i)}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${i === index ? "border-[#7C6CF0] bg-violet-50 text-[#5B4BD8]" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${hasRun(sl) ? STATUS[sl.status].dot : "bg-slate-300"}`} />
              Fallback {i + 1}
              {sl.stopped ? <span className="text-[10px] text-rose-600">· stopped</span> : !hasRun(sl) && <span className="text-[10px] text-slate-400">· not run</span>}
            </button>
          </React.Fragment>
        ))}
      </div>
      <button type="button" aria-label="Next fallback" disabled={index === slots.length - 1} onClick={() => onIndex(index + 1)} className="rounded p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}

function StepPanel({ step }) {
  const [groupId, setGroupId] = useState(step.groups[0].id);
  const [slotIndex, setSlotIndex] = useState(0);
  const group = step.groups.find((g) => g.id === groupId) || step.groups[0];
  const pickGroup = (id) => { setGroupId(id); setSlotIndex(0); };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[11.5px]" data-testid="step-condition">
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-slate-700"><Clock className="h-3.5 w-3.5" /> {step.condition}</span>
        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${step.smartRetry ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
          <RotateCw className="h-3.5 w-3.5" /> Smart retry {step.smartRetry ? "on" : "off"}
        </span>
        {step.stopped && (
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-rose-700" data-testid="step-stopped">
            <Wallet className="h-3.5 w-3.5" /> Stopped {step.stopped.at.split(", ").pop()} · low balance
          </span>
        )}
      </div>

      {step.groups.length > 1 && (
        <div className="mb-3 flex rounded-lg bg-slate-100 p-0.5" role="tablist" aria-label="Template type">
          {step.groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === group.id}
              data-testid={`preview-group-${g.id}`}
              onClick={() => pickGroup(g.id)}
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11.5px] font-medium ${g.id === group.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              {g.id === "primary" ? g.label : `${g.label} fallback`}
              {g.id !== "primary" && <span className={`rounded-full px-1.5 text-[10px] ${g.id === group.id ? "bg-[#7C6CF0] text-white" : "bg-slate-200 text-slate-600"}`}>{g.slots.length}</span>}
            </button>
          ))}
        </div>
      )}

      {group.slots.length > 1 && <FallbackStepper slots={group.slots} index={slotIndex} onIndex={setSlotIndex} groupId={group.id} />}
      <SlotCard
        key={`${group.id}-${slotIndex}`}
        slot={group.slots[slotIndex]}
        channel={step.channel}
        smartRetry={step.smartRetry}
        testId={`preview-slot-${group.id}-${slotIndex + 1}`}
      />
    </div>
  );
}

export default function MessagePreviewSequence({ sequence }) {
  const [stepId, setStepId] = useState(sequence[0].id);
  const step = sequence.find((s) => s.id === stepId) || sequence[0];
  return (
    <div data-testid="message-preview-sequence">
      <div className="mb-3 flex gap-1 border-b border-slate-200" role="tablist" aria-label="Channel step">
        {sequence.map((s) => {
          const C = CHANNEL[s.channel];
          const active = s.id === step.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`preview-step-${s.id}`}
              onClick={() => setStepId(s.id)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 px-2.5 py-2 text-[12.5px] font-medium ${active ? "border-[#7C6CF0] text-[#5B4BD8]" : "border-transparent text-slate-500 hover:text-slate-800"}`}
            >
              <C.Icon className={`h-3.5 w-3.5 ${C.fg}`} />
              {s.label}
              {s.stopped && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" title="Stopped: low balance" />}
            </button>
          );
        })}
      </div>
      <StepPanel key={step.id} step={step} />
    </div>
  );
}
