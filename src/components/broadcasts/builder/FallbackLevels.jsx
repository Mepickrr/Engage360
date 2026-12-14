import React, { useRef, useState } from "react";
import { Plus, X, ChevronLeft, ChevronRight } from "lucide-react";
import { WABA_NUMBERS } from "@/components/flows/builder/nodes/WhatsAppNode/data/mockTemplates";
import { SMS_SENDER_IDS, MOCK_SMS_TEMPLATES } from "@/components/flows/builder/nodes/SMSNode/data/mockData";
import { RCS_NUMBERS, MOCK_RCS_TEMPLATES } from "@/components/flows/builder/nodes/RCSNode/data/mockData";
import TemplatePreview from "@/components/flows/builder/nodes/WhatsAppNode/TemplatePreview";
import UnifiedTemplateModal from "@/components/flows/builder/nodes/WhatsAppNode/UnifiedTemplateModal";
import TemplateSetupView from "@/components/flows/builder/nodes/WhatsAppNode/TemplateSetupView";
import { renderWhatsAppCardPreview } from "@/components/flows/builder/nodes/WhatsAppNode/WhatsAppRightPanel";

// Multi-level fallbacks for a WhatsApp send (primary or follow-up), stored on channel_config.fallbacks:
//   { categoryChange: { enabled, levels: [Level] },
//     templatePaused: { enabled, mode: "duplicate" | "select", levels: [Level] } }
// Level: { id, channel, senderId, mode: "duplicate" | "select", template, variableMap, personalization, bidMultiplier, utm }
// mode "duplicate" (WhatsApp only): send a copy of the primary template with an opt-out line instead of picking one.
export const MAX_FALLBACK_LEVELS = 4;
export const OPT_OUT_LINE = "Reply STOP to opt out";

const CHANNELS = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "sms", label: "SMS" },
  { id: "rcs", label: "RCS" },
];

const SENDERS = {
  whatsapp: WABA_NUMBERS.map((n) => ({ id: n.id, label: `${n.nickname} · ····${n.number.slice(-4)}`, disabled: n.status === "inactive" })),
  sms: SMS_SENDER_IDS.map((s) => ({ id: s.id, label: s.senderId, disabled: s.status === "inactive" })),
  rcs: RCS_NUMBERS.map((n) => ({ id: n.id, label: `${n.nickname} · ····${n.number.replace(/\s/g, "").slice(-4)}`, disabled: n.status === "inactive" })),
};
const SENDER_LABEL = { whatsapp: "Phone number", sms: "Sender ID", rcs: "Phone number" };
const TEXT_TEMPLATES = { sms: MOCK_SMS_TEMPLATES, rcs: MOCK_RCS_TEMPLATES };

const TRIGGERS = {
  categoryChange: { short: "Category change" },
  templatePaused: { short: "Template paused" },
};

let seq = 0;
const newLevel = (mode = "select") => ({ id: `fb_${Date.now()}_${seq++}`, channel: "whatsapp", senderId: "", mode, template: null, variableMap: {}, utm: { enabled: false } });
// Levels saved before per-level modes: the old trigger-wide "duplicate" choice applies to them.
// Category-change levels never duplicate (their trigger carries no mode); paused levels default to the old trigger-wide choice.
const levelMode = (level, trigger, triggerKey) => (triggerKey === "categoryChange" ? "select" : level.mode || (trigger?.mode === "duplicate" ? "duplicate" : "select"));
export const isLevelReady = (level, trigger, triggerKey) => (level.channel === "whatsapp" && levelMode(level, trigger, triggerKey) === "duplicate") || !!level.template;

// "Fallback on template category change" only applies to Utility templates (Meta re-categorising them as Marketing).
export const isUtilityTemplate = (t) => /utility/i.test(t?.category || "") || /utility/i.test(t?.type || "");
const DUPLICATE_TITLE = "Automatically duplicate existing content with opt-out message";
const DUPLICATE_HINT = `We copy the paused template, add "${OPT_OUT_LINE}", and send the copy once Meta approves it.`;

const inputCls = "w-full border border-border rounded-md px-3 py-2 text-sm bg-white";
const labelCls = "block text-[12px] font-medium text-text-secondary mb-1";
const linkBtn = "text-[12px] font-semibold text-primary hover:underline";

function Toggle({ checked, onChange, testId, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? "bg-primary" : "bg-slate-300"}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

// ── One fallback level: channel, sender, template, UTM ──
function LevelEditor({ level, mode, triggerKey, index, onChange, onOpenPicker, testId }) {
  const set = (p) => onChange({ ...level, ...p });
  const utm = level.utm || {};
  const setUtm = (p) => set({ utm: { ...utm, ...p } });
  const isWA = level.channel === "whatsapp";
  // Auto-duplicate with opt-out only applies to a paused template; category-change fallbacks always pick a template.
  const canDuplicate = isWA && triggerKey === "templatePaused";
  const selectBlock = level.template ? (
    <span className="flex items-center gap-3 rounded-md border border-border bg-white px-3 py-2 text-[13px]" data-testid={`${testId}-template`}>
      <span className="flex-1 min-w-0 truncate">{level.template.name}</span>
      <button type="button" onClick={() => onOpenPicker("setup")} className={linkBtn}>Edit</button>
      <button type="button" onClick={() => onOpenPicker("browse")} className={linkBtn}>Change</button>
    </span>
  ) : (
    <button
      type="button"
      data-testid={`${testId}-select-template`}
      onClick={() => onOpenPicker("browse")}
      className="w-full rounded-md border-[1.5px] border-dashed border-border bg-white px-3 py-2.5 text-[12px] font-medium text-text-secondary hover:border-primary hover:text-primary"
    >
      + Select template
    </button>
  );

  return (
    <div className="space-y-4 p-3" data-testid={testId}>
      <p className="text-[11px] text-text-muted">
        {index === 0 ? "Sent in place of the primary template." : `Sent if Fallback ${index} can't be delivered either.`}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Channel</label>
          <select
            aria-label={`Fallback ${index + 1} channel`}
            value={level.channel}
            onChange={(e) => set({ channel: e.target.value, senderId: "", mode: "select", template: null, variableMap: {}, personalization: null, bidMultiplier: undefined })}
            className={inputCls}
          >
            {CHANNELS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>{SENDER_LABEL[level.channel]}</label>
          <select aria-label={`Fallback ${index + 1} sender`} value={level.senderId || ""} onChange={(e) => set({ senderId: e.target.value })} className={inputCls}>
            <option value="" disabled>Select</option>
            {SENDERS[level.channel].map((s) => <option key={s.id} value={s.id} disabled={s.disabled}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className={labelCls}>Template</label>
        {isWA && !canDuplicate ? (
          <div className="block">{selectBlock}</div>
        ) : isWA ? (
          <div className="space-y-2" role="radiogroup" aria-label={`Fallback ${index + 1} template source`}>
            {[["duplicate", DUPLICATE_TITLE, DUPLICATE_HINT], ["select", "Select template", "Pick a template from the gallery and map its variables."]].map(([m, title, hint]) => (
              <label key={m} className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 ${mode === m ? "border-primary bg-primary/5" : "border-border bg-white"}`}>
                <input
                  type="radio"
                  name={`${testId}-${level.id}-mode`}
                  data-testid={`${testId}-mode-${m}`}
                  checked={mode === m}
                  onChange={() => set({ mode: m })}
                  className="mt-0.5 accent-primary"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-medium text-text-primary">{title}</span>
                  <span className="block text-[11px] text-text-muted">{hint}</span>
                  {m === "select" && mode === "select" && <span className="mt-2 block">{selectBlock}</span>}
                </span>
              </label>
            ))}
          </div>
        ) : (
          <select
            aria-label={`Fallback ${index + 1} template`}
            value={level.template?.id || ""}
            onChange={(e) => set({ template: TEXT_TEMPLATES[level.channel].find((t) => t.id === e.target.value) || null })}
            className={inputCls}
          >
            <option value="" disabled>Select a template</option>
            {TEXT_TEMPLATES[level.channel].map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
      </div>

      <div className="rounded-md border border-border bg-white p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-medium text-text-primary">UTM tracking parameters</div>
            <p className="text-[11px] text-text-muted">Track clicks from this fallback separately.</p>
          </div>
          <Toggle checked={utm.enabled} onChange={(v) => setUtm({ enabled: v })} testId={`${testId}-utm-toggle`} label={`Fallback ${index + 1} UTM tracking`} />
        </div>
        {utm.enabled && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[["source", "Campaign source"], ["medium", "Campaign medium"], ["campaign", "Campaign name"]].map(([k, l]) => (
              <div key={k}>
                <label className="block text-[11px] text-text-muted mb-1">{l}</label>
                <input aria-label={`Fallback ${index + 1} ${l}`} value={utm[k] || ""} onChange={(e) => setUtm({ [k]: e.target.value })} placeholder={l} className={inputCls} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tabs: Fallback 1 … Fallback 4, one level per tab ──
function LevelTabs({ triggerKey, trigger, levels, defaultMode, onChange, onOpenPicker }) {
  const [active, setActive] = useState(0);
  const idx = Math.min(active, levels.length - 1);
  const add = () => { onChange([...levels, newLevel(defaultMode)]); setActive(levels.length); };
  const remove = (i) => { onChange(levels.filter((_, j) => j !== i)); setActive(Math.max(0, i <= idx ? idx - 1 : idx)); };
  const tid = `fallback-${triggerKey}`;

  return (
    <div className="mt-3 rounded-md border border-border bg-slate-50" data-testid={`${tid}-levels`}>
      <div className="flex items-center gap-1 border-b border-border px-2" role="tablist">
        {levels.map((l, i) => (
          <div key={l.id} className={`group flex items-center border-b-2 ${i === idx ? "border-primary" : "border-transparent"}`}>
            <button
              type="button"
              role="tab"
              aria-selected={i === idx}
              data-testid={`${tid}-tab-${i + 1}`}
              onClick={() => setActive(i)}
              className={`px-2.5 py-2 text-[12.5px] font-medium ${i === idx ? "text-primary" : "text-text-secondary hover:text-text-primary"}`}
            >
              Fallback {i + 1}
              {isLevelReady(l, trigger, triggerKey) ? "" : <span className="ml-1 text-amber-500" title="No template selected">•</span>}
            </button>
            {levels.length > 1 && (
              <button type="button" aria-label={`Remove fallback ${i + 1}`} onClick={() => remove(i)} className="mr-1 rounded p-0.5 text-text-muted opacity-0 hover:bg-slate-200 group-hover:opacity-100">
                <X size={12} />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          data-testid={`${tid}-add`}
          onClick={add}
          disabled={levels.length >= MAX_FALLBACK_LEVELS}
          title={levels.length >= MAX_FALLBACK_LEVELS ? `Up to ${MAX_FALLBACK_LEVELS} fallbacks` : "Add fallback"}
          aria-label="Add fallback"
          className="ml-1 rounded p-1 text-text-secondary hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={14} />
        </button>
        <span className="ml-auto text-[11px] text-text-muted">{levels.length}/{MAX_FALLBACK_LEVELS}</span>
      </div>
      <LevelEditor
        key={levels[idx].id}
        level={levels[idx]}
        mode={levelMode(levels[idx], trigger, triggerKey)}
        triggerKey={triggerKey}
        index={idx}
        testId={`${tid}-level`}
        onChange={(next) => onChange(levels.map((l, j) => (j === idx ? next : l)))}
        onOpenPicker={(mode) => onOpenPicker(idx, mode)}
      />
    </div>
  );
}

const DEFAULT_MODE = { categoryChange: "select", templatePaused: "duplicate" };

export default function FallbackLevels({ cc, patch, pricingLabel = "Broadcast" }) {
  const fallbacks = cc.fallbacks || {};
  const [picker, setPicker] = useState(null); // { trigger, index, mode }

  const setTrigger = (key, p) => patch({ fallbacks: { ...fallbacks, [key]: { ...fallbacks[key], ...p } } });
  const toggle = (key, enabled) => {
    const cur = fallbacks[key] || {};
    setTrigger(key, { enabled, levels: cur.levels?.length ? cur.levels : [newLevel(DEFAULT_MODE[key])] });
  };

  const pickerLevel = picker && fallbacks[picker.trigger]?.levels?.[picker.index];
  const saveTemplate = (tpl) => {
    const { variableMap, personalization, bidMultiplier, ...templateFields } = tpl;
    const levels = fallbacks[picker.trigger].levels.map((l, i) => (i === picker.index
      ? { ...l, template: templateFields, variableMap: variableMap || {}, personalization: personalization || null, bidMultiplier: templateFields.maxPrice ? bidMultiplier : undefined }
      : l));
    setTrigger(picker.trigger, { levels });
    setPicker(null);
  };
  const savedTemplate = pickerLevel?.template ? { ...pickerLevel.template, variableMap: pickerLevel.variableMap || {} } : null;

  const cat = fallbacks.categoryChange || {};
  const paused = fallbacks.templatePaused || {};

  return (
    <div data-testid="fallback-levels" className="space-y-4">
      <div>
        <div className="text-[13px] font-medium text-text-primary">Fallbacks</div>
        <p className="text-[11px] text-text-muted mt-0.5">Add up to {MAX_FALLBACK_LEVELS} backup messages, tried in order, if the primary template can't be sent.</p>
      </div>

      {/* 1) Category change: Utility templates only */}
      {isUtilityTemplate(cc.template) && (
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-medium text-text-primary">Fallback on template category change</div>
            <p className="text-[11px] text-text-muted">If Meta changes this template&apos;s category, send a fallback instead.</p>
          </div>
          <Toggle checked={cat.enabled} onChange={(v) => toggle("categoryChange", v)} testId="fallback-category-change-toggle" label="Fallback on template category change" />
        </div>
        {cat.enabled && (
          <LevelTabs triggerKey="categoryChange" trigger={cat} defaultMode={DEFAULT_MODE.categoryChange} levels={cat.levels || []} onChange={(levels) => setTrigger("categoryChange", { levels })} onOpenPicker={(index, mode) => setPicker({ trigger: "categoryChange", index, mode })} />
        )}
      </div>
      )}

      {/* 2) Template pausing */}
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-medium text-text-primary">Fallback on template pausing</div>
            <p className="text-[11px] text-text-muted">If Meta pauses this template, keep the send going.</p>
          </div>
          <Toggle checked={paused.enabled} onChange={(v) => toggle("templatePaused", v)} testId="fallback-template-paused-toggle" label="Fallback on template pausing" />
        </div>
        {paused.enabled && (
          <LevelTabs triggerKey="templatePaused" trigger={paused} defaultMode={DEFAULT_MODE.templatePaused} levels={paused.levels || []} onChange={(levels) => setTrigger("templatePaused", { levels })} onOpenPicker={(index, mode) => setPicker({ trigger: "templatePaused", index, mode })} />
        )}
      </div>

      {picker && (
        <UnifiedTemplateModal
          open
          styleId="standard"
          styleLabel="Template"
          initialTemplate={null}
          onSave={saveTemplate}
          onClose={() => setPicker(null)}
          renderCardPreview={renderWhatsAppCardPreview}
          renderSetup={(props) => (
            <TemplateSetupView
              {...props}
              pricingLabel={pricingLabel}
              saved={picker.mode === "setup" ? { ...(pickerLevel?.personalization || {}), bidMultiplier: pickerLevel?.bidMultiplier } : null}
            />
          )}
          initialSetupTemplate={picker.mode === "setup" ? savedTemplate : null}
        />
      )}
    </div>
  );
}

// ── Preview slides: primary first, then every fallback that has a template ──
export function buildPreviewSlides(cc) {
  const slides = [];
  if (cc.template) slides.push({ key: "primary", group: "primary", label: "Primary", channel: "whatsapp", template: cc.template, variableMap: cc.variableMap || cc.template.variableMap || {} });
  const fb = cc.fallbacks || {};
  ["categoryChange", "templatePaused"].forEach((key) => {
    const t = fb[key];
    if (!t?.enabled) return;
    if (key === "categoryChange" && !isUtilityTemplate(cc.template)) return;
    (t.levels || []).forEach((l, i) => {
      const label = `${TRIGGERS[key].short} · Fallback ${i + 1}`;
      if (l.channel === "whatsapp" && levelMode(l, t, key) === "duplicate") {
        if (!cc.template) return;
        const footer = [cc.template.footer, OPT_OUT_LINE].filter(Boolean).join(" · ");
        slides.push({ key: `${key}-${l.id}`, group: key, level: i + 1, auto: true, label: `${label} · Auto duplicate`, channel: "whatsapp", template: { ...cc.template, footer }, variableMap: cc.variableMap || {} });
      } else if (l.template) {
        slides.push({ key: `${key}-${l.id}`, group: key, level: i + 1, label, channel: l.channel, template: l.template, variableMap: l.variableMap || {} });
      }
    });
  });
  return slides;
}

function TextBubble({ template, channel }) {
  return (
    <div className="rounded-lg bg-slate-100 p-3" data-testid="text-template-preview">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-text-muted">{channel.toUpperCase()}</div>
      <div className="whitespace-pre-wrap rounded-md bg-white p-2.5 text-[12px] text-text-primary shadow-sm">{template.body || template.text || template.name}</div>
    </div>
  );
}

export function SlidePreview({ slide }) {
  return slide.channel === "whatsapp"
    ? <TemplatePreview template={slide.template} variableMap={slide.variableMap} />
    : <TextBubble template={slide.template} channel={slide.channel} />;
}

const GROUP_LABEL = { primary: "Primary", categoryChange: "Category change", templatePaused: "Template paused" };

// Two-level navigation: type tabs (Primary / Category change / Template paused) reach any type in one click;
// inside a fallback type, a stepper walks its fallbacks in order (‹ ›, numbered chips or swipe).
export function PreviewCarousel({ slides, index, onIndex }) {
  const touchX = useRef(null);
  if (slides.length < 2) return null;
  const current = slides[index] || slides[0];
  const groups = ["primary", "categoryChange", "templatePaused"]
    .map((g) => ({ id: g, items: slides.map((sl, i) => ({ ...sl, i })).filter((sl) => sl.group === g) }))
    .filter((g) => g.items.length);
  const inGroup = groups.find((g) => g.id === current.group)?.items || [];
  const pos = inGroup.findIndex((sl) => sl.i === index);
  const step = (d) => { const next = inGroup[pos + d]; if (next) onIndex(next.i); };

  return (
    <div className="mb-3" data-testid="preview-carousel">
      <div className="flex rounded-lg bg-slate-100 p-0.5" role="tablist" aria-label="Preview type">
        {groups.map((g) => {
          const active = g.id === current.group;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`preview-group-${g.id}`}
              onClick={() => onIndex(g.items[0].i)}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors ${active ? "bg-white text-text-primary shadow-sm" : "text-text-secondary hover:text-text-primary"}`}
            >
              <span className="truncate">{GROUP_LABEL[g.id]}</span>
              {g.id !== "primary" && (
                <span className={`shrink-0 rounded-full px-1.5 text-[10px] ${active ? "bg-primary text-white" : "bg-slate-200 text-text-secondary"}`}>{g.items.length}</span>
              )}
            </button>
          );
        })}
      </div>

      {current.group !== "primary" && (
        <div
          className="mt-2 flex items-center gap-2"
          data-testid="preview-stepper"
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          <button type="button" aria-label="Previous fallback" data-testid="preview-prev" disabled={pos <= 0} onClick={() => step(-1)} className="rounded p-0.5 text-text-secondary hover:bg-slate-100 disabled:opacity-30"><ChevronLeft size={16} /></button>
          <div className="flex flex-1 items-center justify-center gap-1">
            {inGroup.map((sl, k) => (
              <React.Fragment key={sl.key}>
                {k > 0 && <span className="h-px w-3 bg-slate-300" />}
                <button
                  type="button"
                  aria-label={`Show ${sl.label}`}
                  aria-current={sl.i === index ? "step" : undefined}
                  data-testid={`preview-step-${sl.level}`}
                  onClick={() => onIndex(sl.i)}
                  className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${sl.i === index ? "bg-primary text-white" : "bg-slate-100 text-text-secondary hover:bg-slate-200"}`}
                >
                  {sl.level}
                </button>
              </React.Fragment>
            ))}
          </div>
          <button type="button" aria-label="Next fallback" data-testid="preview-next" disabled={pos >= inGroup.length - 1} onClick={() => step(1)} className="rounded p-0.5 text-text-secondary hover:bg-slate-100 disabled:opacity-30"><ChevronRight size={16} /></button>
        </div>
      )}
      {current.group !== "primary" && (
        <div className="mt-1 text-center text-[11px] text-text-muted" data-testid="preview-slide-label">
          Fallback {current.level}{current.auto ? " · Auto duplicate" : ""} · {pos + 1} of {inGroup.length}
        </div>
      )}
    </div>
  );
}
