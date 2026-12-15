import React, { useState } from "react";
import { SwipeArea } from "./builder/FallbackLevels";
import { MessageCircle, MessageSquare, Clock, RotateCw, Info, ExternalLink, Reply, Copy, ChevronLeft, ChevronRight, Tag, CopyPlus, Wallet } from "lucide-react";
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
// Template analytics, in the drawer's card style: one card per category (+ Total when it changed mid-run).
// Values sit on their own line with the % underneath, so every column lines up.
function Metric({ label, value, sub, testId, strong }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`mt-0.5 truncate tabular-nums ${strong ? "text-[14px] font-bold text-slate-900" : "text-[13px] font-semibold text-slate-900"}`} data-testid={testId}>
        {value}
      </div>
      <div className="h-[14px] truncate text-[10px] tabular-nums text-slate-400">{sub || ""}</div>
    </div>
  );
}

const METRIC_GROUPS = [
  ["Delivery", [
    ["sent", "Sent", (c) => num(c.sent)],
    ["delivered", "Delivered", (c) => num(c.delivered), (c) => `${pct(c.delivered, c.sent)} of sent`],
    ["read", "Read", (c) => (c.read == null ? "—" : num(c.read)), (c) => (c.read == null ? "Not tracked" : `${pct(c.read, c.delivered)} of delivered`)],
    ["clicked", "Clicked", (c) => num(c.clicked), (c) => `${pct(c.clicked, c.read ?? c.delivered)} of ${c.read == null ? "delivered" : "read"}`],
  ]],
  ["Spend", [
    ["rate", "Rate", (c) => (c.rate == null ? "—" : `₹${c.rate.toFixed(2)}`), (c) => (c.rate == null ? "" : "per message")],
    ["spend", "Spent", (c) => rupees(c.spend), (c) => c.share],
  ]],
  ["Return", [
    ["orders", "Orders", (c) => num(c.orders)],
    ["revenue", "Revenue", (c) => rupees(c.revenue), (c) => (c.spend ? `${(c.revenue / c.spend).toFixed(1)}× ROI` : "")],
  ]],
];
const METRICS = METRIC_GROUPS.flatMap(([, metrics]) => metrics);

function CategoryTable({ byCategory }) {
  const cols = Object.entries(byCategory).map(([category, v]) => ({ key: category, ...v, orders: v.orders || 0, revenue: v.revenue || 0, spend: v.delivered * v.rate }));
  const multi = cols.length > 1;
  const sumK = (k) => cols.reduce((t, c) => t + (c[k] || 0), 0);
  const totalSpend = sumK("spend");
  if (multi) cols.forEach((c) => { c.share = `${pct(c.spend, totalSpend)} of spend`; });
  const total = multi && {
    key: "total",
    sent: sumK("sent"),
    delivered: sumK("delivered"),
    read: cols.some((c) => c.read != null) ? sumK("read") : null,
    clicked: sumK("clicked"),
    rate: null,
    spend: totalSpend,
    orders: sumK("orders"),
    revenue: sumK("revenue"),
  };

  // One category: a single card with all metrics in one 4-column grid.
  if (!multi) {
    const c = cols[0];
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3" data-testid="slot-category-table">
        <CategoryTag category={c.key} />
        <div className="mt-3 grid grid-cols-4 gap-x-3 gap-y-2.5 border-t border-slate-100 pt-2.5">
          {METRICS.map(([k, label, val, sub]) => (
            <Metric key={k} label={label} value={val(c)} sub={sub && sub(c)} testId={`cat-${c.key}-${k}`} strong={k === "spend" || k === "revenue"} />
          ))}
        </div>
      </div>
    );
  }

  // Several categories: side-by-side cards, metrics stacked label-over-value, Total card tinted.
  const cards = [...cols, total];
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))` }} data-testid="slot-category-table">
      {cards.map((c) => {
        const isTotal = c.key === "total";
        return (
          <div key={c.key} className={`rounded-xl border px-3 pb-2 pt-3 ${isTotal ? "border-violet-100 bg-violet-50/70" : "border-slate-200 bg-white"}`}>
            {isTotal
              ? <span className="inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-700">Total</span>
              : <CategoryTag category={c.key} />}
            <div className={`mt-2.5 space-y-1.5 border-t pt-2 ${isTotal ? "border-violet-100" : "border-slate-100"}`}>
              {METRICS.map(([k, label, val, sub]) => (
                <Metric key={k} label={label} value={val(c)} sub={sub && sub(c)} testId={`cat-${c.key}-${k}`} strong={k === "spend" || k === "revenue"} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Smart-retry split: the summary counts only the retry attempts (what smart retry re-sent and recovered);
// expand for every attempt, with the first attempt shown as context.
function RetryTable({ attempts }) {
  // Only what smart retry re-sent (the first attempt is excluded); no per-attempt split.
  const retries = attempts.slice(1);
  const sum = (k) => retries.reduce((t, a) => t + (a[k] || 0), 0);
  const reattempted = sum("sent");
  const delivered = sum("delivered");
  const hasRead = retries.some((a) => a.read != null);
  const read = sum("read");
  const clicked = sum("clicked");
  const stats = [
    ["Re-attempted", num(reattempted), "", "text-slate-900"],
    ["Delivered", num(delivered), pct(delivered, reattempted), "text-emerald-700"],
    ["Read", hasRead ? num(read) : "—", hasRead ? pct(read, delivered) : "", "text-slate-900"],
    ["Clicked", num(clicked), pct(clicked, delivered), "text-slate-900"],
  ];
  // Uplift vs. the first attempt alone: extra deliveries, and the delivery rate before → after retry.
  const first = attempts[0] || { sent: 0, delivered: 0 };
  const totalSent = first.sent + reattempted;
  const uplift = first.delivered ? (delivered / first.delivered) * 100 : null;
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200" data-testid="slot-retry-table">
      {uplift != null && delivered > 0 && (
        <div className="truncate border-b border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11.5px] text-emerald-800" data-testid="retry-uplift">
          <span className="font-semibold tabular-nums" data-testid="retry-uplift-value">+{uplift.toFixed(1)}%</span> more delivered
          <span className="mx-1.5 text-emerald-300">·</span>
          <span className="tabular-nums" data-testid="retry-uplift-rate">
            Delivery rate {pct(first.delivered, totalSent)} → {pct(first.delivered + delivered, totalSent)}
          </span>
        </div>
      )}
      <div className="grid grid-cols-4 gap-2 px-3 py-2.5">
        {stats.map(([label, value, sub, cls]) => (
          <div key={label} data-testid={`retry-total-${label.toLowerCase()}`}>
            <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
            <div className={`text-[13px] font-semibold tabular-nums ${cls}`}>
              {value}
              {sub && <span className="ml-1 text-[10px] font-normal text-slate-400">{sub}</span>}
            </div>
          </div>
        ))}
      </div>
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
      <div className="mb-2 flex flex-wrap items-center gap-1.5" data-testid="slot-header">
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
          <SubHead>{smartRetry ? "Smart retry" : "Delivery attempts"}</SubHead>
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
const groupName = (g) => (g.id === "primary" ? g.label : `${g.label} fallback`);
const slideName = (sl) => (sl.group.id === "primary" ? sl.group.label : `${sl.group.label} · Fallback ${sl.i + 1}`);

// ‹ › walk every template of the step in one run: main → category change fallbacks → template paused fallbacks.
// The chips show the current type's templates; the label says where › goes next.
function SequenceStepper({ slides, index, onIndex }) {
  const current = slides[index];
  const inGroup = slides.filter((sl) => sl.group.id === current.group.id);
  const prev = slides[index - 1];
  const next = slides[index + 1];
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2" data-testid={`fallback-stepper-${current.group.id}`}>
        <button type="button" data-testid="sequence-prev" aria-label={prev ? `Previous: ${slideName(prev)}` : "Previous"} title={prev ? slideName(prev) : undefined} disabled={!prev} onClick={() => onIndex(index - 1)} className="rounded p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
        <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5">
          {current.group.id === "primary" ? (
            <span className="flex items-center gap-1.5 rounded-full border border-[#7C6CF0] bg-violet-50 px-2.5 py-1 text-[11.5px] font-medium text-[#5B4BD8]" data-testid="sequence-step-primary">
              <span className={`h-1.5 w-1.5 rounded-full ${hasRun(current.slot) ? STATUS[current.slot.status].dot : "bg-slate-300"}`} />
              {current.group.label}
            </span>
          ) : (
            inGroup.map((sl, k) => (
              <React.Fragment key={sl.slot.name + k}>
                {k > 0 && <span className="h-px w-4 bg-slate-300" />}
                <button
                  type="button"
                  aria-current={sl.flat === index ? "step" : undefined}
                  data-testid={`fallback-step-${sl.group.id}-${sl.i + 1}`}
                  onClick={() => onIndex(sl.flat)}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${sl.flat === index ? "border-[#7C6CF0] bg-violet-50 text-[#5B4BD8]" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${hasRun(sl.slot) ? STATUS[sl.slot.status].dot : "bg-slate-300"}`} />
                  Fallback {sl.i + 1}
                  {sl.slot.stopped ? <span className="text-[10px] text-rose-600">· stopped</span> : !hasRun(sl.slot) && <span className="text-[10px] text-slate-400">· not run</span>}
                </button>
              </React.Fragment>
            ))
          )}
        </div>
        <button type="button" data-testid="sequence-next" aria-label={next ? `Next: ${slideName(next)}` : "Next"} title={next ? slideName(next) : undefined} disabled={!next} onClick={() => onIndex(index + 1)} className="rounded p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="mt-1 text-center text-[11px] text-slate-400" data-testid="sequence-label">
        {current.group.id === "primary"
          ? current.group.label
          : `Fallback ${current.i + 1} · ${inGroup.indexOf(current) + 1} of ${inGroup.length}`}
      </div>
    </div>
  );
}

function StepPanel({ step }) {
  const slides = step.groups.flatMap((g) => g.slots.map((slot, i) => ({ group: g, slot, i })));
  slides.forEach((sl, k) => { sl.flat = k; });
  const [index, setIndex] = useState(0);
  const current = slides[Math.min(index, slides.length - 1)];
  const group = current.group;

  const header = (
    <>
      {step.groups.length > 1 && (
        <div className="mb-3 flex rounded-lg bg-slate-100 p-0.5" role="tablist" aria-label="Template type">
          {step.groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={g.id === group.id}
              data-testid={`preview-group-${g.id}`}
              onClick={() => setIndex(slides.find((sl) => sl.group.id === g.id).flat)}
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11.5px] font-medium ${g.id === group.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              {groupName(g)}
              {g.id !== "primary" && <span className={`rounded-full px-1.5 text-[10px] ${g.id === group.id ? "bg-[#7C6CF0] text-white" : "bg-slate-200 text-slate-600"}`}>{g.slots.length}</span>}
            </button>
          ))}
        </div>
      )}
      {slides.length > 1 && <SequenceStepper slides={slides} index={current.flat} onIndex={setIndex} />}
    </>
  );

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

      <SwipeArea count={slides.length} index={current.flat} onIndex={setIndex} header={header}>
        <SlotCard
          key={`${group.id}-${current.i}`}
          slot={current.slot}
          channel={step.channel}
          smartRetry={step.smartRetry}
          testId={`preview-slot-${group.id}-${current.i + 1}`}
        />
      </SwipeArea>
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
