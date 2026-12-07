import React, { useRef, useState } from "react";
import { Plus, Bold, Italic, Strikethrough, Smile, Sparkles, X, Loader2, RefreshCcw } from "lucide-react";
import { AI_TONES, generateAiSuggestion, nextVarIndex, extractVars } from "./templateUtils";

const EMOJIS = ["😊", "🎉", "🛒", "🛍", "🎁", "🔥", "✨", "⏰", "✅", "📦", "🚚", "💳", "❤️", "👋", "🙏", "💯", "⭐", "👉"];

// Inserts/wraps text at the textarea cursor and restores the cursor afterwards.
function useCursorEdit(ref, value, onChange) {
  return (fn) => {
    const el = ref.current;
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const { text, cursor } = fn(value.slice(0, start), value.slice(start, end), value.slice(end));
    onChange(text);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(cursor, cursor);
    });
  };
}

function ToolbarButton({ onClick, title, children, active }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-200/70 ${active ? "bg-slate-200/70" : ""}`}
    >
      {children}
    </button>
  );
}

function AiAssistPanel({ body, category, onApply, onClose }) {
  const [tone, setTone] = useState("friendly");
  const [brief, setBrief] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const run = () => {
    setLoading(true);
    setResult(null);
    setTimeout(() => {
      setResult(generateAiSuggestion({ tone, body, category, brief }));
      setLoading(false);
    }, 700);
  };

  return (
    <div className="border-t border-violet-100 bg-violet-50/50 p-3" data-testid="ai-assist-panel">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6C3AE8]">
          <Sparkles size={13} /> AI assist
        </div>
        <button type="button" onClick={onClose} aria-label="Close AI assist" className="text-slate-400 hover:text-slate-600"><X size={14} /></button>
      </div>
      <input
        value={brief}
        onChange={(e) => setBrief(e.target.value)}
        placeholder={body ? "Optional: what should change? e.g. mention free shipping" : "What is this message about? e.g. 20% off on summer collection"}
        className="mb-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] outline-none focus:border-[#6C3AE8]"
      />
      <div className="mb-2 flex flex-wrap gap-1.5">
        {AI_TONES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTone(t.id)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${tone === t.id ? "border-[#6C3AE8] bg-[#6C3AE8] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          onClick={run}
          disabled={loading}
          className="ml-auto flex items-center gap-1 rounded-md bg-[#6C3AE8] px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-60"
        >
          {loading ? <Loader2 size={12} className="animate-spin" /> : result ? <RefreshCcw size={12} /> : <Sparkles size={12} />}
          {result ? "Regenerate" : "Generate"}
        </button>
      </div>
      {result && (
        <div className="rounded-md border border-violet-200 bg-white p-2.5">
          <div className="whitespace-pre-wrap text-[12px] leading-relaxed text-slate-700">{result}</div>
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setResult(null)} className="text-[11px] font-medium text-slate-500">Discard</button>
            <button type="button" onClick={() => { onApply(result); onClose(); }} className="rounded-md bg-[#6C3AE8] px-2.5 py-1 text-[11px] font-semibold text-white">
              Use this
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BodyEditor({
  value, onChange, maxLength, placeholder, category, rows = 6, error, allVars = [], showAi = true, testId = "body-editor",
}) {
  const ref = useRef(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const edit = useCursorEdit(ref, value, (t) => onChange(t.slice(0, maxLength)));

  const wrap = (mark) => edit((before, sel, after) => {
    const inner = sel || "text";
    return { text: `${before}${mark}${inner}${mark}${after}`, cursor: before.length + inner.length + 2 };
  });
  const insert = (s) => edit((before, sel, after) => ({ text: `${before}${s}${after}`, cursor: before.length + s.length }));
  const addVariable = () => {
    const vars = allVars.length ? allVars : extractVars(value);
    insert(`{{$${nextVarIndex(vars)}}}`);
  };

  return (
    <div>
      <div className={`overflow-hidden rounded-lg border bg-white ${error ? "border-red-300" : "border-slate-200 focus-within:border-[#6C3AE8]"}`}>
        <textarea
          ref={ref}
          data-testid={testId}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
          placeholder={placeholder}
          rows={rows}
          className="block w-full resize-y px-3 py-2.5 text-[13px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400"
        />
        <div className="relative flex items-center gap-1 border-t border-slate-100 bg-slate-50 px-2 py-1.5">
          <button
            type="button"
            onClick={addVariable}
            data-testid="add-variable-btn"
            className="mr-1 flex items-center gap-1 rounded-md border border-dashed border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#6C3AE8] hover:text-[#6C3AE8]"
          >
            <Plus size={12} /> Add variable
          </button>
          <span className="mx-1 h-4 w-px bg-slate-200" />
          <ToolbarButton title="Bold" onClick={() => wrap("*")}><Bold size={14} /></ToolbarButton>
          <ToolbarButton title="Italic" onClick={() => wrap("_")}><Italic size={14} /></ToolbarButton>
          <ToolbarButton title="Strikethrough" onClick={() => wrap("~")}><Strikethrough size={14} /></ToolbarButton>
          <ToolbarButton title="Emoji" onClick={() => setEmojiOpen((o) => !o)} active={emojiOpen}><Smile size={14} /></ToolbarButton>
          {showAi && (
            <button
              type="button"
              onClick={() => setAiOpen((o) => !o)}
              data-testid="ai-assist-btn"
              className={`ml-auto flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${aiOpen ? "bg-[#6C3AE8] text-white" : "bg-violet-50 text-[#6C3AE8] hover:bg-violet-100"}`}
            >
              <Sparkles size={12} /> AI assist
            </button>
          )}
          {emojiOpen && (
            <div className="absolute bottom-full left-28 z-20 mb-1 grid w-[216px] grid-cols-6 gap-0.5 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
              {EMOJIS.map((em) => (
                <button key={em} type="button" onClick={() => { insert(em); setEmojiOpen(false); }} className="rounded p-1 text-[16px] hover:bg-slate-100">{em}</button>
              ))}
            </div>
          )}
        </div>
        {aiOpen && (
          <AiAssistPanel body={value} category={category} onApply={(t) => onChange(t.slice(0, maxLength))} onClose={() => setAiOpen(false)} />
        )}
      </div>
      {error && <p className="mt-1 text-[11px] text-red-500">{error}</p>}
    </div>
  );
}
