import React, { useMemo, useState } from "react";
import { ChevronLeft, X, Image as ImageIcon, ExternalLink, Phone, Copy, Reply, Link2, Check } from "lucide-react";
import { SYSTEM_VARIABLES } from "./data/mockTemplates";
import BidMultiplierControl from "@/components/templates/whatsapp/BidMultiplierControl";
import { EstimatedResults } from "@/components/templates/whatsapp/MaxPriceSection";
import { formatINR } from "@/components/templates/whatsapp/templateUtils";

// Step shown after a seller picks a WhatsApp template in the journey builder (flows v1 + v2):
//   1. Personalise: header media, variable → attribute mapping (+ fallback), URL button links.
//   2. Max pricing (only for max-price templates): template max or custom max price (Advanced configuration) + estimates.

const CUSTOM = "__custom";
const APPROVED = "__approved";
const ATTRIBUTES = Object.values(SYSTEM_VARIABLES).flat();
const ATTR_LABEL = Object.fromEntries(ATTRIBUTES.map((a) => [a.key, a.label]));
const URL_ATTRIBUTES = ATTRIBUTES.filter((a) => /url/i.test(a.key) && !/image/i.test(a.key));
const IMAGE_ATTRIBUTES = ATTRIBUTES.filter((a) => /image/i.test(a.key));
const MEDIA_HEADERS = ["image", "video", "document"];
const BTN_ICON = { URL: ExternalLink, PHONE_NUMBER: Phone, PHONE: Phone, COPY_CODE: Copy, QUICK_REPLY: Reply };

const extractVars = (text) => [...new Set([...(text || "").matchAll(/\{\{([^}]+)\}\}/g)].map((m) => m[1]))];
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The template's predefined mapping, read the same way the gallery card preview reads it:
// Templates-page { $1: { attribute, fallback } } (top level or under `preview`), or flow-style variableMap { $1: "attr" | ["attr"] }.
function predefinedMapping(template) {
  const src = template.preview && !Array.isArray(template.preview.variables) && template.preview.variables ? template.preview : template;
  const objectMap = src.variables && !Array.isArray(src.variables) ? src.variables : {};
  const vm = template.variableMap || {};
  return (v) => {
    const o = objectMap[v];
    const raw = vm[v];
    const attribute = (Array.isArray(raw) ? raw.find(Boolean) : raw) || (typeof o === "string" ? o : o?.attribute) || "";
    return { attribute, fallback: (o && typeof o === "object" && o.fallback) || "" };
  };
}

// Initial mapping: what the node already saved, else the template's predefined mapping (as shown in its preview),
// else the variable itself if it names an attribute. A predefined attribute outside the list is kept as a custom value.
function initialVariables(template, saved) {
  const predefined = predefinedMapping(template);
  return Object.fromEntries(extractVars(template.body).map((v) => {
    if (saved?.variables?.[v]) return [v, saved.variables[v]];
    const { attribute, fallback } = predefined(v);
    const attr = attribute || (ATTR_LABEL[v] ? v : "");
    if (attr && !ATTR_LABEL[attr]) return [v, { attribute: CUSTOM, custom: attr, fallback }];
    return [v, { attribute: attr, custom: "", fallback }];
  }));
}

const isMapped = (m) => (m.attribute === CUSTOM ? !!m.custom.trim() : !!m.attribute);
const varDisplay = (m) => (m.attribute === CUSTOM ? m.custom.trim() : ATTR_LABEL[m.attribute] || "");

function SectionTitle({ title, hint }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{title}</span>
      {hint && <span className="text-right text-[11px] text-slate-400">{hint}</span>}
    </div>
  );
}

const inputCls = "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 outline-none focus:border-violet-500";

function Preview({ template, variables, header, buttonLinks }) {
  const h = template.header || {};
  const body = (template.body || "").split(/(\*[^*\n]+\*|\{\{[^}]+\}\}|\n)/g).map((part, i) => {
    if (part === "\n") return <br key={i} />;
    if (/^\*[^*]+\*$/.test(part)) return <strong key={i}>{part.slice(1, -1)}</strong>;
    const m = part.match(/^\{\{([^}]+)\}\}$/);
    if (m) {
      const label = variables[m[1]] && varDisplay(variables[m[1]]);
      return (
        <span key={i} className={`rounded px-1 ${label ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-500"}`}>
          {`{{${label || m[1]}}}`}
        </span>
      );
    }
    return part;
  });

  return (
    <div className="rounded-xl bg-[#EAE4DC] p-4" data-testid="setup-preview">
      <div className="mb-3 text-center text-[10.5px] font-medium uppercase tracking-wide text-slate-500">Today</div>
      <div className="max-w-[300px] overflow-hidden rounded-lg bg-white shadow-sm">
        {MEDIA_HEADERS.includes(h.type) && (
          <div className="p-1">
            {header.source === "template" && h.type === "image" && h.url ? (
              <img src={h.url} alt="" data-testid="setup-preview-header-image" className="h-[140px] w-full rounded-md object-cover" />
            ) : header.source === "upload" && header.previewUrl ? (
              <img src={header.previewUrl} alt="" className="h-[140px] w-full rounded-md object-cover" />
            ) : (
              <div className="flex h-[120px] w-full flex-col items-center justify-center gap-1 rounded-md bg-slate-200 text-[11px] text-slate-500">
                <ImageIcon size={18} />
                {header.source === "placeholder" && header.attribute ? `{{${ATTR_LABEL[header.attribute]}}}` : header.fileName || `${h.type} header`}
              </div>
            )}
          </div>
        )}
        {h.type === "text" && h.text && <div className="px-3 pt-2.5 text-[13px] font-semibold text-slate-900">{h.text}</div>}
        <div className="px-3 py-2 text-[12.5px] leading-relaxed text-slate-900">{body}</div>
        {template.footer && <div className="px-3 pb-1 text-[11px] text-slate-400">{template.footer}</div>}
        <div className="px-3 pb-1.5 text-right text-[10px] text-slate-400">now</div>
        {(template.buttons || []).map((b, i) => {
          const Icon = BTN_ICON[b.type] || Reply;
          const link = buttonLinks[i];
          return (
            <div key={i} className="flex items-center justify-center gap-1.5 border-t border-slate-100 py-2 text-[12.5px] font-medium text-sky-600" title={b.type === "URL" && link && link.value !== APPROVED ? `→ ${link.value === CUSTOM ? link.custom : ATTR_LABEL[link.value]}` : undefined}>
              <Icon size={13} /> {b.label || b.code || `Button ${i + 1}`}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function TemplateSetupView({ template, saved, initialStep = "personalise", pricingLabel = "Journey", onBack, onClose, onConfirm }) {
  const isMaxPrice = !!template.maxPrice;
  const h = template.header || {};
  const needsMedia = MEDIA_HEADERS.includes(h.type);
  const urlButtons = (template.buttons || []).map((b, i) => [b, i]).filter(([b]) => b.type === "URL");

  const [step, setStep] = useState(isMaxPrice ? initialStep : "personalise");
  const [variables, setVariables] = useState(() => initialVariables(template, saved));
  // A template that ships its own header image keeps it by default ("template"); upload/placeholder replace it.
  const [header, setHeader] = useState(() => saved?.header || { source: h.url ? "template" : "upload", fileName: "", previewUrl: null, attribute: "" });
  const [buttonLinks, setButtonLinks] = useState(() => saved?.buttonLinks || Object.fromEntries(urlButtons.map(([, i]) => [i, { value: APPROVED, custom: "" }])));
  const [bidMultiplier, setBidMultiplier] = useState(saved?.bidMultiplier);

  const varKeys = Object.keys(variables);
  const unmapped = varKeys.filter((v) => !isMapped(variables[v]));
  const headerReady = !needsMedia || (header.source === "template" ? !!h.url : header.source === "upload" ? !!header.fileName : !!header.attribute);
  const linksReady = urlButtons.every(([, i]) => buttonLinks[i]?.value !== CUSTOM || /^https?:\/\/\S+\.\S+/.test(buttonLinks[i].custom));
  const ready = headerReady && unmapped.length === 0 && linksReady;

  const counts = [needsMedia && "header image", varKeys.length && plural(varKeys.length, "variable"), urlButtons.length && plural(urlButtons.length, "button link")].filter(Boolean);
  const status = !headerReady ? "Add the header image to continue"
    : unmapped.length ? `Map ${unmapped.map((v) => `{{${v}}}`).join(", ")} to continue`
    : !linksReady ? "Enter a valid custom URL to continue"
    : counts.length ? `Ready · ${counts.join(" · ")}` : "Ready · nothing to personalise";

  const setVar = (v, p) => setVariables((s) => ({ ...s, [v]: { ...s[v], ...p } }));
  const setLink = (i, p) => setButtonLinks((s) => ({ ...s, [i]: { ...s[i], ...p } }));

  const confirm = () => onConfirm({
    ...template,
    variableMap: Object.fromEntries(varKeys.filter((v) => variables[v].attribute !== CUSTOM).map((v) => [v, [variables[v].attribute]])),
    personalization: { variables, header: needsMedia ? header : null, buttonLinks },
    bidMultiplier: isMaxPrice ? bidMultiplier : undefined,
  });

  const subtitle = counts.length
    ? `Set the ${counts.join(", ")} this step sends. Quick replies, call buttons and coupon codes stay as approved.`
    : "This template has nothing to personalise. Quick replies, call buttons and coupon codes stay as approved.";

  const base = isMaxPrice ? Number(template.maxPrice.perMessage) : 0;
  const m = typeof bidMultiplier === "number" ? bidMultiplier : 1;

  return (
    <div className="flex max-h-[90vh] w-full flex-col" data-testid="template-setup">
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-slate-100 px-6 py-4">
        <button
          type="button"
          onClick={step === "pricing" ? () => setStep("personalise") : onBack}
          aria-label="Back"
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          <ChevronLeft size={16} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[16px] font-semibold text-slate-900">{template.name}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">{pricingLabel}s</span>
            {template.category && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">{template.category}</span>}
            {isMaxPrice && <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700">Max price</span>}
          </div>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            {step === "pricing" ? `Choose how much this ${pricingLabel.toLowerCase()} can pay Meta per delivered message.` : subtitle}
          </p>
          {isMaxPrice && (
            <ol className="mt-2.5 flex items-center gap-2 text-[11.5px]" data-testid="setup-steps">
              {[["personalise", "Personalise"], ["pricing", "Max pricing"]].map(([id, label], i) => {
                const active = step === id;
                const done = id === "personalise" && step === "pricing";
                return (
                  <React.Fragment key={id}>
                    {i > 0 && <span className="h-px w-6 bg-slate-300" aria-hidden="true" />}
                    <li className={`flex items-center gap-1.5 ${active ? "font-semibold text-violet-700" : done ? "text-slate-700" : "text-slate-400"}`}>
                      <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[9.5px] text-white ${active ? "bg-violet-600" : done ? "bg-emerald-500" : "bg-slate-300"}`}>
                        {done ? <Check size={10} /> : i + 1}
                      </span>
                      {label}
                    </li>
                  </React.Fragment>
                );
              })}
            </ol>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
          <X size={18} />
        </button>
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {step === "personalise" ? (
            <>
              {needsMedia && (
                <section data-testid="setup-header">
                  <SectionTitle title={`Header ${h.type}`} hint={h.type === "image" ? "Required · JPG or PNG, up to 5.0 MB" : "Required"} />
                  <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex gap-5 text-[13px] text-slate-800">
                      {[...(h.url ? [["template", `Use template ${h.type}`]] : []), ["upload", `Upload ${h.type}`], ["placeholder", "Choose from placeholder"]].map(([id, label]) => (
                        <label key={id} className="flex cursor-pointer items-center gap-2">
                          <input type="radio" name="header-source" checked={header.source === id} onChange={() => setHeader((s) => ({ ...s, source: id }))} className="accent-violet-600" />
                          {label}
                        </label>
                      ))}
                    </div>
                    {header.source === "template" ? (
                      <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-white px-2 py-2" data-testid="setup-header-template">
                        {h.type === "image" && <img src={h.url} alt="" className="h-10 w-16 rounded object-cover" />}
                        <span className="flex-1 truncate text-[13px] text-slate-800">Approved {h.type} from the template</span>
                      </div>
                    ) : header.source === "upload" ? (
                      header.fileName ? (
                        <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-white px-3 py-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-violet-50 text-violet-600"><ImageIcon size={15} /></span>
                          <span className="flex-1 truncate text-[13px] text-slate-800">{header.fileName}</span>
                          <button type="button" aria-label="Remove file" onClick={() => setHeader((s) => ({ ...s, fileName: "", previewUrl: null }))} className="text-slate-400 hover:text-slate-600"><X size={15} /></button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 bg-white py-4 text-[13px] text-slate-600 hover:border-violet-400">
                          <ImageIcon size={15} /> Choose a file
                          <input
                            type="file"
                            accept={h.type === "image" ? "image/png,image/jpeg" : undefined}
                            data-testid="setup-header-file"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) setHeader((s) => ({ ...s, fileName: f.name, previewUrl: h.type === "image" && window.URL?.createObjectURL ? URL.createObjectURL(f) : null }));
                            }}
                          />
                        </label>
                      )
                    ) : (
                      <select value={header.attribute} onChange={(e) => setHeader((s) => ({ ...s, attribute: e.target.value }))} className={inputCls} aria-label="Header placeholder">
                        <option value="">Select an attribute…</option>
                        {IMAGE_ATTRIBUTES.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
                      </select>
                    )}
                  </div>
                </section>
              )}

              {varKeys.length > 0 && (
                <section data-testid="setup-variables">
                  <SectionTitle title="Variables" hint="Attributes from the variable list · fallback is sent when the attribute is empty" />
                  <div className="space-y-3">
                    {varKeys.map((v) => {
                      const m = variables[v];
                      return (
                        <div key={v} className="overflow-hidden rounded-lg border border-slate-200" data-testid={`setup-var-${v}`}>
                          <div className="flex items-center justify-between bg-slate-50 px-3.5 py-2">
                            <span className="rounded bg-violet-50 px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-violet-700">{`{{${v}}}`}</span>
                            <span className="text-[12px] text-slate-600">{varDisplay(m) || <span className="text-amber-600">Not mapped</span>}</span>
                          </div>
                          <div className="grid grid-cols-[84px_1fr] items-center gap-x-3 gap-y-2.5 px-3.5 py-3">
                            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">Attribute</span>
                            <div className="flex gap-2">
                              <select
                                value={m.attribute}
                                onChange={(e) => setVar(v, { attribute: e.target.value })}
                                aria-label={`Attribute for ${v}`}
                                className={`${inputCls} ${m.attribute === CUSTOM ? "w-[180px] shrink-0" : ""}`}
                              >
                                <option value="">Select an attribute…</option>
                                {Object.entries(SYSTEM_VARIABLES).map(([group, list]) => (
                                  <optgroup key={group} label={group}>
                                    {list.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
                                  </optgroup>
                                ))}
                                <option value={CUSTOM}>Custom value…</option>
                              </select>
                              {m.attribute === CUSTOM && (
                                <input value={m.custom} onChange={(e) => setVar(v, { custom: e.target.value })} placeholder="Type a value" aria-label={`Custom value for ${v}`} className={inputCls} />
                              )}
                            </div>
                            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">Fallback</span>
                            <input value={m.fallback} onChange={(e) => setVar(v, { fallback: e.target.value })} placeholder="Sent when the attribute is empty" aria-label={`Fallback for ${v}`} className={inputCls} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {urlButtons.length > 0 && (
                <section data-testid="setup-button-links">
                  <SectionTitle title="Button links" hint="Where each URL button sends the customer" />
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {urlButtons.map(([b, i]) => (
                      <div key={i} className="flex items-center gap-3 px-3.5 py-3">
                        <span className="flex w-[150px] shrink-0 items-center gap-2 text-[13px] font-medium text-slate-800">
                          <Link2 size={14} className="text-violet-600" /> {b.label}
                        </span>
                        <div className="flex flex-1 gap-2">
                          <select value={buttonLinks[i]?.value || APPROVED} onChange={(e) => setLink(i, { value: e.target.value })} aria-label={`Link for ${b.label}`} className={inputCls}>
                            <option value={APPROVED}>Approved link{b.url ? ` · ${b.url}` : ""}</option>
                            {URL_ATTRIBUTES.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
                            <option value={CUSTOM}>Custom URL…</option>
                          </select>
                          {buttonLinks[i]?.value === CUSTOM && (
                            <input value={buttonLinks[i].custom} onChange={(e) => setLink(i, { custom: e.target.value })} placeholder="https://" aria-label={`Custom URL for ${b.label}`} className={inputCls} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {!needsMedia && varKeys.length === 0 && urlButtons.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-[13px] text-slate-500">
                  Nothing to personalise. This template is sent exactly as approved.
                </p>
              )}
            </>
          ) : (
            <section data-testid="setup-pricing">
              <SectionTitle title="Max pricing" hint={`Template max ${formatINR(base)} per message`} />
              <BidMultiplierControl maxPrice={template.maxPrice} value={bidMultiplier} onChange={setBidMultiplier} label={pricingLabel} />
            </section>
          )}
        </div>

        <div className="w-[380px] shrink-0 space-y-4 overflow-y-auto border-l border-slate-100 bg-white px-6 py-5">
          <SectionTitle title="Preview" />
          <Preview template={template} variables={variables} header={header} buttonLinks={buttonLinks} />
          {step === "pricing" && (
            <EstimatedResults
              amount={base * m}
              caption={m === 1 ? `For the template max of ${formatINR(base)} per message` : `For a custom max of ${formatINR(base * m)} per message`}
              className=""
            />
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-3.5">
        <span className={`text-[12.5px] ${ready ? "text-slate-600" : "text-amber-700"}`} data-testid="setup-status">
          {step === "pricing"
            ? (typeof bidMultiplier === "number" ? `Custom max price ${formatINR(base * m)} per message` : `Using the template max of ${formatINR(base)}`)
            : status}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={step === "pricing" ? () => setStep("personalise") : onBack}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
          >
            Back
          </button>
          {isMaxPrice && step === "personalise" ? (
            <button type="button" disabled={!ready} onClick={() => setStep("pricing")} data-testid="setup-next" className="rounded-md bg-violet-600 px-5 py-2 text-[13px] font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">
              Next
            </button>
          ) : (
            <button type="button" disabled={!ready} onClick={confirm} data-testid="setup-confirm" className="rounded-md bg-violet-600 px-5 py-2 text-[13px] font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">
              Confirm
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
