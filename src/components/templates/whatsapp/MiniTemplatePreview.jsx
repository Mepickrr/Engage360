import React from "react";
import { ExternalLink, Phone, Copy, Reply, Image as ImageIcon, Film, FileText } from "lucide-react";
import { resolvePreviewValue, formatMaxPrice, ENGAGE_MARKUP_PER_MESSAGE } from "./templateUtils";

// Compact WhatsApp bubble for gallery/browse cards. Accepts any of the template
// shapes used in the app (Templates page `preview`, flow node templates, catalog drafts).

const BTN_TYPE = { URL: "url", QUICK_REPLY: "quick_reply", PHONE_NUMBER: "phone", PHONE: "phone", COPY_CODE: "copy_code" };
const BTN_ICON = { url: ExternalLink, phone: Phone, copy_code: Copy, quick_reply: Reply };

// Normalises { $1: {attribute,fallback} } and flow-style { $1: "attr" | ["attr", ...] } maps.
function normaliseVariables(t) {
  if (t.variables && !Array.isArray(t.variables)) return t.variables;
  const vm = t.variableMap || {};
  return Object.fromEntries(Object.entries(vm).map(([k, v]) => [k, { attribute: Array.isArray(v) ? v.find(Boolean) : v }]));
}

function renderText(text, variables) {
  if (!text) return null;
  return text.split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|\{\{[^}]+\}\}|\n)/g).map((part, i) => {
    if (part === "\n") return <br key={i} />;
    if (/^\*[^*]+\*$/.test(part)) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (/^_[^_]+_$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    if (/^~[^~]+~$/.test(part)) return <s key={i}>{part.slice(1, -1)}</s>;
    const m = part.match(/^\{\{([^}]+)\}\}$/);
    if (m) {
      const value = resolvePreviewValue(m[1], variables);
      return value || <span key={i} className="rounded bg-indigo-50 px-0.5 text-indigo-600">{m[1].replace(/^\$/, "var ")}</span>;
    }
    return part;
  });
}

export function MaxPricePill({ maxPrice, className = "" }) {
  if (!maxPrice) return null;
  return (
    <span
      data-testid="mini-max-price"
      title="Maximum price per message"
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-violet-200 bg-violet-50 px-1.5 py-px text-[10px] font-semibold text-violet-800 ${className}`}
    >
      Max: {formatMaxPrice(maxPrice.perMessage)}
    </span>
  );
}

export default function MiniTemplatePreview({ template, bodyLines = 4, maxButtons = 2 }) {
  const t = template || {};
  const src = t.preview || t; // Templates-page entries keep content under `preview`
  const header = src.header || {};
  const variables = normaliseVariables(src.variables || src.variableMap ? src : t);
  const buttons = (src.buttons || []).map((b) => ({ ...b, type: BTN_TYPE[b.type] || b.type }));
  const MediaIcon = header.type === "video" ? Film : header.type === "document" ? FileText : ImageIcon;

  return (
    <div className="rounded-md bg-[#EFE7DE] p-2" data-testid="mini-template-preview">
      <div className="overflow-hidden rounded-md rounded-tl-none bg-white shadow-[0_1px_1px_rgba(0,0,0,0.1)]">
        {["image", "video", "document"].includes(header.type) && (
          <div className="p-1 pb-0">
            {header.type === "image" && header.url ? (
              <img src={header.url} alt="" data-testid="mini-header-image" className="h-[52px] w-full rounded bg-slate-200 object-cover" />
            ) : (
              <div className="flex h-[52px] items-center justify-center rounded bg-slate-200 text-slate-400">
                <MediaIcon size={16} />
              </div>
            )}
          </div>
        )}
        <div className="px-2 py-1.5">
          {header.type === "text" && header.text && (
            <div className="mb-0.5 truncate text-[11px] font-bold text-[#111B21]">{renderText(header.text, variables)}</div>
          )}
          <div
            className="overflow-hidden text-[10.5px] leading-[1.4] text-[#111B21]"
            style={{ display: "-webkit-box", WebkitLineClamp: bodyLines, WebkitBoxOrient: "vertical" }}
          >
            {renderText(src.body, variables) || <span className="italic text-slate-400">No content</span>}
          </div>
          {src.footer && <div className="mt-0.5 truncate text-[9.5px] text-[#8696A0]">{src.footer}</div>}
        </div>
        {buttons.slice(0, maxButtons).map((b, i) => {
          const Icon = BTN_ICON[b.type] || Reply;
          return (
            <div key={i} className="flex items-center justify-center gap-1 border-t border-slate-100 py-1 text-[10.5px] font-medium text-[#0a8fc4]">
              <Icon size={10} />
              <span className="truncate">{b.label || (b.type === "copy_code" ? "Copy offer code" : "Button")}</span>
            </div>
          );
        })}
        {buttons.length > maxButtons && (
          <div className="border-t border-slate-100 py-0.5 text-center text-[9.5px] text-slate-400">+{buttons.length - maxButtons} more</div>
        )}
      </div>
    </div>
  );
}

// Strip under a template preview: the max price in use (template or custom) and the final price incl. Engage fee.
export function MaxPriceSummary({ maxPrice, multiplier, compact = false, className = "" }) {
  if (!maxPrice) return null;
  const base = Number(maxPrice.perMessage);
  const m = typeof multiplier === "number" ? multiplier : 1;
  const effective = base * m + ENGAGE_MARKUP_PER_MESSAGE;
  return (
    <div
      data-testid="max-price-summary"
      className={`flex items-center justify-between gap-2 rounded-md border border-violet-200 bg-violet-50 ${compact ? "px-2 py-1 text-[9.5px]" : "px-2.5 py-1.5 text-[11px]"} text-violet-900 ${className}`}
    >
      <span className="whitespace-nowrap">
        <span className="text-violet-600">{m === 1 ? "Template max price" : "Custom max price"}</span>{" "}
        <strong>{formatMaxPrice(Number((base * m).toFixed(2)))}</strong>
        <span className="text-violet-500"> / msg</span>
      </span>
      <span className="whitespace-nowrap text-violet-700" title="Final max price per delivered message, including the Engage convenience fee">
        Final <strong>₹{effective.toFixed(2)}</strong>
      </span>
    </div>
  );
}
