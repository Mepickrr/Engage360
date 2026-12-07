import React from "react";
import {
  ExternalLink, Phone, Copy, Reply, Image as ImageIcon, Film, FileText, CheckCheck,
} from "lucide-react";
import { resolvePreviewValue } from "./templateUtils";

const BUTTON_ICONS = { url: ExternalLink, phone: Phone, copy_code: Copy, quick_reply: Reply };

// Renders WhatsApp-style *bold*, _italic_, ~strike~ and {{$n}} variables (swapped for sample values).
function renderRichText(text, variables) {
  if (!text) return null;
  const parts = text.split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|\{\{[^}]+\}\}|\n)/g);
  return parts.map((part, i) => {
    if (part === "\n") return <br key={i} />;
    if (/^\*[^*]+\*$/.test(part)) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (/^_[^_]+_$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    if (/^~[^~]+~$/.test(part)) return <s key={i}>{part.slice(1, -1)}</s>;
    const m = part.match(/^\{\{([^}]+)\}\}$/);
    if (m) {
      const value = resolvePreviewValue(m[1], variables);
      return value
        ? <span key={i} className="font-medium text-[#0F172A]">{value}</span>
        : <span key={i} className="rounded bg-violet-50 px-1 font-mono text-[11px] text-[#6C3AE8]">{part}</span>;
    }
    return part;
  });
}

function MediaHeader({ header, compact }) {
  const h = compact ? "h-[70px]" : "h-[140px]";
  if (header.type === "image") {
    return header.mediaUrl
      ? <img src={header.mediaUrl} alt="" className={`${h} w-full rounded-md object-cover`} />
      : <div className={`${h} flex w-full items-center justify-center rounded-md bg-slate-200 text-slate-400`}><ImageIcon size={compact ? 18 : 28} /></div>;
  }
  if (header.type === "video") {
    return (
      <div className={`${h} relative flex w-full items-center justify-center rounded-md bg-slate-700 text-white/80`}>
        <Film size={compact ? 18 : 28} />
        {header.mediaName && <span className="absolute bottom-1 left-2 text-[10px]">{header.mediaName}</span>}
      </div>
    );
  }
  if (header.type === "document") {
    return (
      <div className="flex items-center gap-2 rounded-md bg-slate-100 px-3 py-2.5">
        <FileText size={20} className="text-red-500" />
        <span className="truncate text-[12px] text-slate-700">{header.mediaName || "document.pdf"}</span>
      </div>
    );
  }
  return null;
}

function ButtonRow({ btn }) {
  const Icon = BUTTON_ICONS[btn.type] || Reply;
  const label = btn.type === "copy_code" ? (btn.label || "Copy offer code") : btn.label;
  return (
    <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 py-2 text-[13px] font-medium text-[#0a8fc4]">
      <Icon size={13} />
      <span className="truncate">{label || "Button"}</span>
    </div>
  );
}

function StandardBubble({ draft }) {
  const { header, body, footer, buttons, variables } = draft;
  const hasContent = body || header.type !== "none" || footer || buttons.length;
  return (
    <div className="max-w-[88%] overflow-hidden rounded-lg rounded-tl-none bg-white shadow-[0_1px_1px_rgba(0,0,0,0.12)]">
      <div className="p-1.5 pb-0">
        {header.type !== "none" && header.type !== "text" && <MediaHeader header={header} />}
      </div>
      <div className="px-2.5 pb-1.5 pt-1">
        {header.type === "text" && header.text && (
          <div className="mb-1 text-[13.5px] font-bold text-[#111B21]">{renderRichText(header.text, variables)}</div>
        )}
        <div className="whitespace-pre-wrap break-words text-[13px] leading-[1.45] text-[#111B21]">
          {body ? renderRichText(body, variables) : !hasContent ? <span className="text-transparent">.</span> : null}
        </div>
        {footer && <div className="mt-1 text-[11.5px] text-[#8696A0]">{footer}</div>}
        <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-[#8696A0]">
          now <CheckCheck size={12} className="text-[#53BDEB]" />
        </div>
      </div>
      {buttons.map((btn) => <ButtonRow key={btn.id} btn={btn} />)}
    </div>
  );
}

function CarouselBubbles({ draft }) {
  const { body, cards, variables, cardMediaType } = draft;
  return (
    <>
      <div className="mb-2 max-w-[88%] rounded-lg rounded-tl-none bg-white px-2.5 py-1.5 shadow-[0_1px_1px_rgba(0,0,0,0.12)]">
        <div className="whitespace-pre-wrap break-words text-[13px] leading-[1.45] text-[#111B21]">
          {body ? renderRichText(body, variables) : <span className="italic text-slate-400">Intro message…</span>}
        </div>
        <div className="mt-0.5 text-right text-[10px] text-[#8696A0]">now</div>
      </div>
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
        {cards.map((card) => (
          <div key={card.id} className="w-[170px] shrink-0 overflow-hidden rounded-lg bg-white shadow-[0_1px_1px_rgba(0,0,0,0.12)]">
            <div className="p-1.5 pb-0">
              <MediaHeader header={{ type: cardMediaType, mediaUrl: card.mediaUrl, mediaName: card.mediaName }} compact />
            </div>
            <div className="min-h-[36px] px-2 py-1.5 text-[12px] leading-snug text-[#111B21]">
              {card.body ? renderRichText(card.body, variables) : <span className="italic text-slate-400">Card text…</span>}
            </div>
            {card.buttons.map((btn) => <ButtonRow key={btn.id} btn={btn} />)}
          </div>
        ))}
      </div>
    </>
  );
}

export default function WhatsAppPhonePreview({ draft, businessName = "Your Store" }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm" data-testid="wa-phone-preview">
      <div className="flex items-center gap-2.5 bg-[#008069] px-3 py-2.5 text-white">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-[13px] font-bold">
          {businessName.charAt(0)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold">{businessName}</div>
          <div className="text-[10px] text-white/75">Business account</div>
        </div>
      </div>
      <div
        className="flex-1 overflow-y-auto px-3 py-3"
        style={{ background: "#EFE7DE", backgroundImage: "radial-gradient(rgba(0,0,0,0.035) 1px, transparent 1px)", backgroundSize: "14px 14px" }}
      >
        <div className="mb-3 text-center">
          <span className="rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">Today</span>
        </div>
        {draft.messageType === "carousel" ? <CarouselBubbles draft={draft} /> : <StandardBubble draft={draft} />}
      </div>
    </div>
  );
}
