import React, { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ChevronLeft, Check, Ban, Type, Image as ImageIcon, Film, FileText, Upload, X, Info, GalleryHorizontal, IndianRupee } from "lucide-react";
import { toast } from "sonner";
import WhatsAppPhonePreview from "@/components/templates/whatsapp/WhatsAppPhonePreview";
import BodyEditor from "@/components/templates/whatsapp/BodyEditor";
import VariableMapping from "@/components/templates/whatsapp/VariableMapping";
import ButtonsEditor from "@/components/templates/whatsapp/ButtonsEditor";
import CarouselEditor from "@/components/templates/whatsapp/CarouselEditor";
import { MaxPriceInputs, EstimatedResults } from "@/components/templates/whatsapp/MaxPriceSection";
import {
  DEFAULT_DRAFT, PURPOSES, CATEGORIES, PRICING_OPTIONS, LANGUAGES, LIMITS,
  allTemplateVars, validateDraft, draftToListTemplate, listTemplateToDraft,
  loadDefaultMaxPrice, saveDefaultMaxPrice, formatINR,
} from "@/components/templates/whatsapp/templateUtils";

const MAX_PRICE_OPTION = PRICING_OPTIONS.find((o) => o.id === "max_price");

const HEADER_TYPES = [
  { id: "none", label: "None", icon: Ban },
  { id: "text", label: "Text", icon: Type },
  { id: "image", label: "Image", icon: ImageIcon, accept: "image/jpeg,image/png", hint: "JPG or PNG, up to 5 MB" },
  { id: "video", label: "Video", icon: Film, accept: "video/mp4,video/3gpp", hint: "MP4, up to 16 MB" },
  { id: "document", label: "Document", icon: FileText, accept: "application/pdf", hint: "PDF, up to 100 MB" },
];

function SectionLabel({ children, right }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{children}</span>
      {right && <span className="text-[11px] text-slate-400">{right}</span>}
    </div>
  );
}

function RadioCard({ selected, onClick, label, desc, testId, badge, disabled, disabledHint }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? disabledHint : undefined}
      data-testid={testId}
      aria-pressed={selected}
      className={`flex flex-1 items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-[#6C3AE8] bg-violet-50/40 ring-1 ring-[#6C3AE8]" : "border-slate-200 bg-white hover:border-slate-300"}`}
    >
      <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${selected ? "border-[#6C3AE8] bg-[#6C3AE8]" : "border-slate-300 bg-white"}`}>
        {selected && <Check size={11} strokeWidth={3} className="text-white" />}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-[13px] font-medium text-slate-900">
          {label}
          {badge && <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-semibold text-emerald-700">{badge}</span>}
        </span>
        <span className="block text-[11.5px] leading-snug text-slate-400">{desc}</span>
      </span>
    </button>
  );
}

// Prototype-style card: icon, title + one-line description, switch on the right
// (same switch as Fallbacks). Extra settings show inside the card while it's on.
function ToggleCard({ checked, onChange, icon: Icon, label, desc, badge, testId, disabled, disabledHint, children }) {
  return (
    <div
      data-testid={`${testId}-card`}
      className={`rounded-xl border bg-white px-5 py-4 transition-colors ${checked ? "border-[#6C3AE8]" : "border-slate-200"}`}
    >
      <div className="flex items-center justify-between gap-4" title={disabled ? disabledHint : undefined}>
        <div className={`flex min-w-0 items-start gap-3 ${disabled ? "opacity-50" : ""}`}>
          {Icon && <Icon size={20} strokeWidth={1.8} className="mt-0.5 shrink-0 text-slate-800" />}
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
              {label}
              {badge && <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-semibold text-emerald-700">{badge}</span>}
            </div>
            <p className="mt-0.5 text-[12.5px] leading-snug text-slate-600">{desc}</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={!!checked}
          aria-label={label}
          disabled={disabled}
          data-testid={testId}
          onClick={() => onChange(!checked)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${checked ? "bg-[#6C3AE8]" : "bg-slate-200"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>
      {checked && children && <div className="mt-4 border-t border-slate-200 pt-4">{children}</div>}
    </div>
  );
}

function HeaderEditor({ header, onChange }) {
  const active = HEADER_TYPES.find((h) => h.id === header.type);
  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    onChange({ ...header, mediaName: f.name, mediaUrl: header.type === "image" ? URL.createObjectURL(f) : null });
  };
  return (
    <div>
      <div className="grid grid-cols-5 gap-2.5">
        {HEADER_TYPES.map(({ id, label, icon: Icon }) => {
          const sel = header.type === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`header-${id}`}
              aria-pressed={sel}
              onClick={() => onChange({ type: id, text: header.text, mediaUrl: null, mediaName: null })}
              className={`flex flex-col items-center gap-1.5 rounded-lg border py-3.5 text-[12px] font-medium transition-colors ${sel ? "border-[#6C3AE8] bg-violet-50/40 text-slate-900 ring-1 ring-[#6C3AE8]" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
            >
              <Icon size={17} strokeWidth={1.75} />
              {label}
            </button>
          );
        })}
      </div>

      {header.type === "text" && (
        <div className="relative mt-3">
          <input
            value={header.text}
            onChange={(e) => onChange({ ...header, text: e.target.value.slice(0, LIMITS.headerText) })}
            placeholder="e.g. Your order is on its way 🚚"
            aria-label="Header text"
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-14 text-[13px] outline-none focus:border-[#6C3AE8]"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">{header.text.length}/{LIMITS.headerText}</span>
        </div>
      )}

      {active?.accept && (
        <div className="mt-3">
          {header.mediaName ? (
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
              {header.mediaUrl ? <img src={header.mediaUrl} alt="" className="h-10 w-10 rounded object-cover" /> : <active.icon size={18} className="text-slate-500" />}
              <span className="flex-1 truncate text-[12px] text-slate-700">{header.mediaName}</span>
              <button type="button" aria-label="Remove file" onClick={() => onChange({ ...header, mediaName: null, mediaUrl: null })} className="text-slate-400 hover:text-red-500"><X size={14} /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-3 py-4 text-[12px] text-slate-500 hover:border-[#6C3AE8] hover:text-[#6C3AE8]">
              <Upload size={15} />
              Upload a sample {header.type} <span className="text-slate-400">· {active.hint}</span>
              <input type="file" accept={active.accept} onChange={onFile} className="hidden" data-testid="header-media-input" />
            </label>
          )}
          <p className="mt-1.5 text-[11px] text-slate-400">Meta reviews this sample. You can send a different {header.type} with each broadcast or journey.</p>
        </div>
      )}
    </div>
  );
}

export default function WhatsAppTemplateCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  // Opened from /templates "Edit" or "Duplicate": { mode: "edit" | "duplicate", template }
  const source = location?.state?.template || null;
  const mode = source ? location.state.mode : "create";
  const [draft, setDraft] = useState(() => {
    if (!source) return DEFAULT_DRAFT;
    const d = listTemplateToDraft(source);
    return mode === "duplicate" ? { ...d, name: `${d.name}_copy`.slice(0, LIMITS.name) } : d;
  });
  const [submitting, setSubmitting] = useState(false);
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const patch = (p) => setDraft((d) => ({ ...d, ...p }));

  const vars = useMemo(() => allTemplateVars(draft), [draft]);
  const { missing, errors, valid } = useMemo(() => validateDraft(draft), [draft]);
  const isCarousel = draft.messageType === "carousel";
  const isMarketing = draft.category === "marketing";
  const isMaxPrice = isMarketing && draft.pricing === "max_price";
  const bodyLimit = isCarousel ? LIMITS.carouselBody : LIMITS.body;

  const footerMessage = valid
    ? "Ready to submit. Meta usually reviews templates within a few minutes to 24 hours."
    : missing.length
      ? `Complete the ${missing.slice(0, 3).join(", ")}${missing.length > 3 ? ` and ${missing.length - 3} more` : ""} to submit`
      : Object.values(errors)[0];

  const submit = () => {
    if (!valid) return;
    setSubmitting(true);
    setTimeout(() => {
      if (isMaxPrice && saveAsDefault && saveDefaultMaxPrice(draft.maxPrice.amount)) {
        toast.success(`${formatINR(parseFloat(draft.maxPrice.amount))} saved as your default max price for campaigns`);
      }
      if (mode === "edit") {
        toast.success(`Changes to “${draft.name}” submitted to Meta for approval`);
        navigate("/templates", { state: { updatedTemplate: draftToListTemplate(draft, { id: source.id, createdAt: source.createdAt, usedInFlows: source.usedInFlows }) } });
      } else {
        toast.success(`“${draft.name}” submitted to Meta for approval`);
        navigate("/templates", { state: { createdTemplate: draftToListTemplate(draft) } });
      }
    }, 800);
  };

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col" data-testid="page-wa-template-create">
      <button type="button" onClick={() => navigate("/templates")} className="mb-2 flex w-fit items-center gap-1 text-[12px] font-medium text-slate-700 hover:text-[#6C3AE8]">
        <ChevronLeft size={14} /> Back to Template Gallery
      </button>
      <h1 className="text-[26px] font-bold tracking-tight text-slate-900">
        {mode === "edit" ? "Edit WhatsApp template" : mode === "duplicate" ? "Duplicate WhatsApp template" : "Create a WhatsApp template"}
      </h1>
      <p className="mb-5 mt-0.5 text-[13px] text-slate-600">Get your message approved by Meta and use it across your WhatsApp broadcasts and journeys.</p>

      <div className="flex h-[calc(100vh-190px)] min-h-[560px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex min-h-0 flex-1">
          {/* form */}
          <div className="min-w-0 flex-1 space-y-6 overflow-y-auto px-7 py-6">
            <section>
              <SectionLabel>Template purpose</SectionLabel>
              <div className="flex gap-3">
                {PURPOSES.map((p) => (
                  <RadioCard key={p.id} testId={`purpose-${p.id}`} selected={draft.purpose === p.id} onClick={() => patch({ purpose: p.id })} label={p.label} desc={p.desc} />
                ))}
              </div>
            </section>

            <ToggleCard
              testId="type-carousel"
              icon={GalleryHorizontal}
              checked={isCarousel}
              onChange={(on) => patch({ messageType: on ? "carousel" : "standard", ...(on && !draft.category ? { category: "marketing" } : {}) })}
              label="Carousel Template"
              desc="Upgrade to a carousel to showcase multiple creatives in one message."
            />

            <section className="grid grid-cols-2 gap-4">
              <div>
                <SectionLabel>Template name</SectionLabel>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value.toLowerCase().replace(/\s+/g, "_").slice(0, LIMITS.name) })}
                  placeholder="e.g. cart_recovery_v1"
                  data-testid="template-name"
                  readOnly={mode === "edit"}
                  className={`w-full rounded-lg border px-3 py-2.5 text-[13px] outline-none focus:border-[#6C3AE8] read-only:bg-slate-50 read-only:text-slate-500 ${errors.name ? "border-red-300" : "border-slate-200"}`}
                />
                <p className={`mt-1.5 text-[11px] ${errors.name ? "text-red-500" : "text-slate-400"}`}>
                  {errors.name || (mode === "edit" ? "Template names can't be changed after submission to Meta." : "Lowercase, numbers and underscores. Meta uses this as the ID.")}
                </p>
              </div>
              <div>
                <SectionLabel>Language</SectionLabel>
                <select
                  value={draft.language}
                  onChange={(e) => patch({ language: e.target.value })}
                  data-testid="template-language"
                  className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] outline-none focus:border-[#6C3AE8]"
                >
                  {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </div>
            </section>

            <section>
              <SectionLabel>Category</SectionLabel>
              <div className="flex gap-3">
                {CATEGORIES.map((c) => (
                  <RadioCard
                    key={c.id}
                    testId={`category-${c.id}`}
                    selected={draft.category === c.id}
                    onClick={() => patch({
                      category: c.id,
                      // copy-code buttons are marketing-only
                      buttons: c.id === "utility" ? draft.buttons.filter((b) => b.type !== "copy_code") : draft.buttons,
                      // max price bidding is marketing-only
                      ...(c.id !== "marketing" ? { pricing: "default" } : {}),
                    })}
                    label={c.label}
                    desc={c.desc}
                  />
                ))}
              </div>
              {draft.category === "utility" && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Info size={12} /> Meta may re-categorise Utility templates that contain promotional content as Marketing.
                </p>
              )}
            </section>

            {isMarketing && (
              <section data-testid="pricing-section">
                <SectionLabel>Pricing</SectionLabel>
                <ToggleCard
                  testId="pricing-max_price"
                  checked={isMaxPrice}
                  onChange={(on) => {
                    // Turning it on pre-fills the seller's saved default, if any.
                    const saved = on && !draft.maxPrice.amount ? loadDefaultMaxPrice() : null;
                    patch({ pricing: on ? "max_price" : "default", ...(saved ? { maxPrice: { ...draft.maxPrice, amount: saved } } : {}) });
                  }}
                  icon={IndianRupee}
                  label={MAX_PRICE_OPTION.label}
                  desc={MAX_PRICE_OPTION.desc}
                  badge={MAX_PRICE_OPTION.badge}
                >
                  <MaxPriceInputs value={draft.maxPrice} onChange={(maxPrice) => patch({ maxPrice })} error={errors.maxPrice} />
                  <label className="mt-4 flex cursor-pointer items-start gap-2.5" data-testid="max-price-save-default">
                    <input
                      type="checkbox"
                      checked={saveAsDefault}
                      onChange={(e) => setSaveAsDefault(e.target.checked)}
                      data-testid="max-price-save-default-checkbox"
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#6C3AE8]"
                    />
                    <span>
                      <span className="block text-[12.5px] font-medium text-slate-800">Save as my default max price for campaigns</span>
                      <span className="block text-[11.5px] text-slate-500">
                        {parseFloat(draft.maxPrice.amount) > 0
                          ? `New campaigns will start with ${formatINR(parseFloat(draft.maxPrice.amount))} per message. You can change it any time.`
                          : "New campaigns will start with this price. You can change it any time."}
                      </span>
                    </span>
                  </label>
                </ToggleCard>
              </section>
            )}

            {!isCarousel && (
              <section>
                <SectionLabel right="Optional">Header</SectionLabel>
                <HeaderEditor header={draft.header} onChange={(header) => patch({ header })} />
              </section>
            )}

            <section>
              <SectionLabel right={`${draft.body.length}/${bodyLimit}`}>{isCarousel ? "Intro message" : "Message body"}</SectionLabel>
              <BodyEditor
                value={draft.body}
                onChange={(body) => patch({ body })}
                maxLength={bodyLimit}
                category={draft.category}
                allVars={vars}
                error={errors.body}
                placeholder={isCarousel ? "Hi {{$1}}, here are some picks we think you'll love 👇" : "Hi {{$1}}, your order {{$2}} is on its way..."}
              />
            </section>

            <section>
              <SectionLabel right="Attributes from the variable list · fallback is sent when the attribute is empty">Variables</SectionLabel>
              <VariableMapping vars={vars} variables={draft.variables} onChange={(variables) => patch({ variables })} />
            </section>

            {isCarousel ? (
              <section>
                <SectionLabel right={`${draft.cards.length} of ${LIMITS.maxCards}`}>Cards</SectionLabel>
                <CarouselEditor
                  cards={draft.cards}
                  mediaType={draft.cardMediaType}
                  onChange={(cards) => patch({ cards })}
                  onMediaTypeChange={(cardMediaType) => patch({ cardMediaType, cards: draft.cards.map((c) => ({ ...c, mediaUrl: null, mediaName: null })) })}
                  error={errors.cards}
                />
              </section>
            ) : (
              <>
                <section>
                  <SectionLabel right={`Optional · ${draft.footer.length}/${LIMITS.footer}`}>Footer</SectionLabel>
                  <input
                    value={draft.footer}
                    onChange={(e) => patch({ footer: e.target.value.slice(0, LIMITS.footer) })}
                    placeholder="e.g. Reply STOP to unsubscribe"
                    data-testid="template-footer"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[13px] outline-none focus:border-[#6C3AE8]"
                  />
                </section>
                <section>
                  <SectionLabel right="Optional">Buttons</SectionLabel>
                  <ButtonsEditor buttons={draft.buttons} onChange={(buttons) => patch({ buttons })} category={draft.category} />
                </section>
              </>
            )}
          </div>

          {/* live preview */}
          <aside className="flex w-[400px] shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-slate-50/50 px-5 py-6">
            {isMaxPrice && <EstimatedResults amount={draft.maxPrice.amount} />}
            <SectionLabel>Preview</SectionLabel>
            <div className={isMaxPrice ? "h-[380px] shrink-0" : "min-h-0 flex-1"}>
              <WhatsAppPhonePreview draft={draft} />
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-400">Variables show the attribute&apos;s sample value, or the fallback.</p>
          </aside>
        </div>

        {/* footer bar */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <span className={`text-[12px] ${valid ? "text-emerald-600" : "text-slate-600"}`} data-testid="submit-hint">{footerMessage}</span>
          <div className="flex shrink-0 gap-3">
            <button type="button" onClick={() => navigate("/templates")} className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={!valid || submitting}
              data-testid="submit-template"
              className="rounded-lg bg-[#6C3AE8] px-5 py-2 text-[13px] font-semibold text-white transition-opacity hover:bg-[#5B2FD0] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit for approval"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
