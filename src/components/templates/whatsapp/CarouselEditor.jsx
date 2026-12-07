import React from "react";
import { Plus, Trash2, Upload, Image as ImageIcon, Film } from "lucide-react";
import { LIMITS, newCard, newButton } from "./templateUtils";
import { ButtonList } from "./ButtonsEditor";

function CardMedia({ card, mediaType, onPatch }) {
  const accept = mediaType === "video" ? "video/mp4,video/3gpp" : "image/jpeg,image/png";
  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    onPatch({ mediaName: f.name, mediaUrl: mediaType === "image" ? URL.createObjectURL(f) : null });
  };
  return (
    <label className="flex h-[84px] w-[110px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-md border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-[#6C3AE8]">
      {card.mediaUrl ? (
        <img src={card.mediaUrl} alt="" className="h-full w-full object-cover" />
      ) : card.mediaName ? (
        <>
          {mediaType === "video" ? <Film size={16} /> : <ImageIcon size={16} />}
          <span className="max-w-[96px] truncate text-[10px]">{card.mediaName}</span>
        </>
      ) : (
        <>
          <Upload size={15} />
          <span className="text-[10px]">Upload {mediaType}</span>
        </>
      )}
      <input type="file" accept={accept} onChange={onFile} className="hidden" />
    </label>
  );
}

export default function CarouselEditor({ cards, mediaType, onChange, onMediaTypeChange, error }) {
  const patchCard = (id, p) => onChange(cards.map((c) => (c.id === id ? { ...c, ...p } : c)));
  // Meta requires every card to share one button layout, so button add/remove on card 1 is mirrored.
  const setFirstCardButtons = (buttons) => {
    onChange(cards.map((c, i) => {
      if (i === 0) return { ...c, buttons };
      const synced = buttons.map((b, j) => {
        const existing = c.buttons[j];
        return existing && existing.type === b.type ? existing : { ...newButton(b.type) };
      });
      return { ...c, buttons: synced };
    }));
  };
  const addCard = () => {
    const template = cards[0]?.buttons || [];
    onChange([...cards, { ...newCard(), buttons: template.map((b) => newButton(b.type)) }]);
  };

  return (
    <div className="space-y-3" data-testid="carousel-editor">
      <div className="flex items-center gap-2 text-[12px] text-slate-600">
        Card media
        {["image", "video"].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onMediaTypeChange(t)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${mediaType === t ? "border-[#6C3AE8] bg-violet-50 text-[#6C3AE8]" : "border-slate-200 text-slate-500"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {cards.map((card, idx) => (
        <div key={card.id} className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-700">Card {idx + 1}</span>
            {cards.length > 2 && (
              <button type="button" onClick={() => onChange(cards.filter((c) => c.id !== card.id))} aria-label={`Remove card ${idx + 1}`} className="text-slate-400 hover:text-red-500">
                <Trash2 size={13} />
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <CardMedia card={card} mediaType={mediaType} onPatch={(p) => patchCard(card.id, p)} />
            <div className="relative flex-1">
              <textarea
                value={card.body}
                onChange={(e) => patchCard(card.id, { body: e.target.value.slice(0, LIMITS.cardBody) })}
                placeholder="Card text, e.g. Rosemary Hair Oil — ₹399"
                rows={3}
                aria-label={`Card ${idx + 1} text`}
                className="block h-[84px] w-full resize-none rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] outline-none focus:border-[#6C3AE8]"
              />
              <span className="absolute bottom-1 right-2 text-[10px] text-slate-400">{card.body.length}/{LIMITS.cardBody}</span>
            </div>
          </div>
          <div className="mt-3">
            {idx === 0 ? (
              <ButtonList buttons={card.buttons} onChange={setFirstCardButtons} allowedTypes={["quick_reply", "url"]} maxTotal={LIMITS.maxCardButtons} compact />
            ) : card.buttons.length > 0 ? (
              <ButtonListLocked buttons={card.buttons} onChange={(b) => patchCard(card.id, { buttons: b })} />
            ) : null}
          </div>
        </div>
      ))}

      {error && <p className="text-[11px] text-red-500">{error}</p>}
      <button
        type="button"
        onClick={addCard}
        disabled={cards.length >= LIMITS.maxCards}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-2 text-[12px] font-medium text-slate-600 hover:border-[#6C3AE8] hover:text-[#6C3AE8] disabled:opacity-40"
      >
        <Plus size={13} /> Add card ({cards.length}/{LIMITS.maxCards})
      </button>
    </div>
  );
}

// Cards 2..n: same button types as card 1, only the text/URL is editable.
function ButtonListLocked({ buttons, onChange }) {
  const patch = (id, p) => onChange(buttons.map((b) => (b.id === id ? { ...b, ...p } : b)));
  return (
    <div className="space-y-2">
      {buttons.map((b) => (
        <div key={b.id} className="flex gap-2">
          <input value={b.label} onChange={(e) => patch(b.id, { label: e.target.value.slice(0, LIMITS.buttonLabel) })} placeholder={b.type === "url" ? "Website button text" : "Quick reply text"} aria-label="Button text"
            className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] outline-none focus:border-[#6C3AE8]" />
          {b.type === "url" && (
            <input value={b.url} onChange={(e) => patch(b.id, { url: e.target.value.trim() })} placeholder="https://…" aria-label="Website URL"
              className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] outline-none focus:border-[#6C3AE8]" />
          )}
        </div>
      ))}
      <p className="text-[10px] text-slate-400">Button types follow card 1 — Meta requires the same layout on every card.</p>
    </div>
  );
}
