import React, { useState } from "react";
import { Plus, Trash2, ExternalLink, Phone, Copy, Reply, ChevronDown } from "lucide-react";
import { BUTTON_TYPES, LIMITS, newButton } from "./templateUtils";

const ICONS = { url: ExternalLink, phone: Phone, copy_code: Copy, quick_reply: Reply };

const inputCls = "w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] outline-none focus:border-[#6C3AE8]";

function typeLimitReached(type, buttons, maxTotal) {
  if (buttons.length >= maxTotal) return "Button limit reached";
  const count = buttons.filter((b) => b.type === type).length;
  if (type === "url" && count >= LIMITS.maxUrl) return `Max ${LIMITS.maxUrl}`;
  if (type === "phone" && count >= LIMITS.maxPhone) return `Max ${LIMITS.maxPhone}`;
  if (type === "copy_code" && count >= LIMITS.maxCopyCode) return `Max ${LIMITS.maxCopyCode}`;
  return null;
}

function ButtonFields({ btn, onPatch }) {
  if (btn.type === "url") {
    return (
      <div className="flex gap-2">
        <select value={btn.urlType} onChange={(e) => onPatch({ urlType: e.target.value })} aria-label="URL type" className={`${inputCls} w-[100px] shrink-0`}>
          <option value="static">Static</option>
          <option value="dynamic">Dynamic</option>
        </select>
        <div className="relative flex-1">
          <input value={btn.url} onChange={(e) => onPatch({ url: e.target.value.trim() })} placeholder="https://yourstore.com/offers" aria-label="Website URL" className={`${inputCls} ${btn.urlType === "dynamic" ? "pr-14" : ""}`} />
          {btn.urlType === "dynamic" && (
            <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-violet-50 px-1 font-mono text-[10px] text-[#6C3AE8]">{"{{1}}"}</span>
          )}
        </div>
      </div>
    );
  }
  if (btn.type === "phone") {
    return (
      <div className="flex gap-2">
        <select value={btn.countryCode} onChange={(e) => onPatch({ countryCode: e.target.value })} aria-label="Country code" className={`${inputCls} w-[100px] shrink-0`}>
          {["+91", "+1", "+44", "+971", "+65"].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input value={btn.phone} onChange={(e) => onPatch({ phone: e.target.value.replace(/\D/g, "").slice(0, 15) })} placeholder="9876543210" aria-label="Phone number" className={inputCls} />
      </div>
    );
  }
  if (btn.type === "copy_code") {
    return (
      <input value={btn.code} onChange={(e) => onPatch({ code: e.target.value.toUpperCase().replace(/\s/g, "").slice(0, 15) })} placeholder="Offer code, e.g. SAVE20" aria-label="Offer code" className={`${inputCls} font-mono`} />
    );
  }
  return null;
}

export function ButtonList({ buttons, onChange, allowedTypes, maxTotal, compact }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const patch = (id, p) => onChange(buttons.map((b) => (b.id === id ? { ...b, ...p } : b)));
  const remove = (id) => onChange(buttons.filter((b) => b.id !== id));
  const add = (type) => { onChange([...buttons, newButton(type)]); setMenuOpen(false); };
  const types = BUTTON_TYPES.filter((t) => allowedTypes.includes(t.id));

  return (
    <div className="space-y-2">
      {buttons.map((btn) => {
        const Icon = ICONS[btn.type];
        const meta = BUTTON_TYPES.find((t) => t.id === btn.type);
        return (
          <div key={btn.id} className={`rounded-lg border border-slate-200 bg-white ${compact ? "p-2" : "p-3"}`} data-testid={`button-row-${btn.type}`}>
            <div className="mb-2 flex items-center gap-2">
              <span className="flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                <Icon size={11} /> {meta.label}
              </span>
              <button type="button" onClick={() => remove(btn.id)} aria-label="Remove button" className="ml-auto text-slate-400 hover:text-red-500"><Trash2 size={13} /></button>
            </div>
            <div className="space-y-2">
              <div className="relative">
                <input
                  value={btn.label}
                  onChange={(e) => patch(btn.id, { label: e.target.value.slice(0, LIMITS.buttonLabel) })}
                  placeholder="Button text"
                  aria-label="Button text"
                  disabled={btn.type === "copy_code"}
                  className={`${inputCls} pr-12 disabled:bg-slate-50 disabled:text-slate-500`}
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">{btn.label.length}/{LIMITS.buttonLabel}</span>
              </div>
              <ButtonFields btn={btn} onPatch={(p) => patch(btn.id, p)} />
            </div>
          </div>
        );
      })}

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          disabled={buttons.length >= maxTotal}
          data-testid="add-button-btn"
          className="flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:border-[#6C3AE8] hover:text-[#6C3AE8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={13} /> Add button <ChevronDown size={12} />
        </button>
        {menuOpen && (
          <div className="absolute left-0 top-full z-20 mt-1 w-[260px] rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {types.map((t) => {
              const Icon = ICONS[t.id];
              const blocked = typeLimitReached(t.id, buttons, maxTotal);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!!blocked}
                  onClick={() => add(t.id)}
                  className="flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon size={14} className="mt-0.5 text-slate-500" />
                  <span className="flex-1">
                    <span className="block text-[12px] font-medium text-slate-800">{t.label}</span>
                    <span className="block text-[11px] text-slate-400">{t.hint}</span>
                  </span>
                  {blocked && <span className="text-[10px] text-slate-400">{blocked}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ButtonsEditor({ buttons, onChange, category }) {
  const allowed = category === "utility" ? ["quick_reply", "url", "phone"] : ["quick_reply", "url", "phone", "copy_code"];
  return (
    <div>
      <ButtonList buttons={buttons} onChange={onChange} allowedTypes={allowed} maxTotal={LIMITS.maxButtons} />
      <p className="mt-2 text-[11px] text-slate-400">
        Up to {LIMITS.maxButtons} buttons · max {LIMITS.maxUrl} website, {LIMITS.maxPhone} phone and {LIMITS.maxCopyCode} copy-code button.
        {category === "utility" && " Copy-code buttons are only available for Marketing templates."}
      </p>
    </div>
  );
}
