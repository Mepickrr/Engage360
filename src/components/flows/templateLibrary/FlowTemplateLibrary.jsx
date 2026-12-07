import React, { useMemo, useState } from "react";
import {
  Search, Plus, Eye, Bookmark, BookmarkCheck, MessageCircle, Mail, MessageSquare,
  Smartphone, PhoneCall, Bell, Clock, Filter, GitBranch, LogOut, Zap, ChevronRight, Award,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { FLOW_TEMPLATES, TEMPLATE_TAGS, CHANNEL_FILTERS } from "./flowTemplates";
import { track } from "@/components/flows/growth/analytics";

export const CHANNEL_META = {
  whatsapp:   { Icon: MessageCircle, color: "#25D366", label: "WhatsApp" },
  email:      { Icon: Mail,          color: "#3B82F6", label: "Email" },
  sms:        { Icon: MessageSquare, color: "#F59E0B", label: "SMS" },
  rcs:        { Icon: Smartphone,    color: "#0EA5E9", label: "RCS" },
  ai_calling: { Icon: PhoneCall,     color: "#64748B", label: "AI calling" },
  push:       { Icon: Bell,          color: "#8B5CF6", label: "Push" },
};

function ChannelIcon({ type, size = 26 }) {
  const meta = CHANNEL_META[type];
  if (!meta) return null;
  const { Icon, color, label } = meta;
  return (
    <span className="flex items-center justify-center rounded-full" style={{ width: size, height: size, backgroundColor: `${color}18` }} title={label} aria-label={label}>
      <Icon style={{ color, width: size * 0.5, height: size * 0.5 }} />
    </span>
  );
}

function EarnsChips({ earns, max = 2 }) {
  if (!earns?.length) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1" data-testid="earns-chips">
      <span className="text-[10.5px] font-medium text-text-muted">Earns:</span>
      {earns.slice(0, max).map((b) => (
        <span key={b.id} className="inline-flex items-center gap-0.5 rounded-full bg-primary-tint px-1.5 py-0.5 text-[10.5px] font-medium text-primary">
          <Award size={10} /> {b.name}
        </span>
      ))}
      {earns.length > max && <span className="text-[10.5px] text-text-muted">+{earns.length - max}</span>}
    </div>
  );
}

const STEP_ICON = { trigger: Zap, wait: Clock, filter: Filter, branch: GitBranch, exit: LogOut };

// ─── preview modal ────────────────────────────────────────────────
function PreviewModal({ tpl, earns, saved, onToggleSave, onUse, onClose }) {
  if (!tpl) return null;
  const j = tpl.journey || {};
  const identify = (j.audienceSources || []).includes("identified");
  const signals = (j.signalsFilters || []).length > 0;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[560px] p-0" data-testid="template-preview-modal">
        <div className="border-b border-border p-5">
          <div className="flex items-start gap-3">
            <span className="text-2xl leading-none">{tpl.icon}</span>
            <div className="min-w-0">
              <DialogTitle className="text-[16px] font-semibold text-text-primary">{tpl.name}</DialogTitle>
              <DialogDescription className="mt-1 text-[12.5px] text-text-secondary">{tpl.desc}</DialogDescription>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {tpl.tag && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-text-secondary">{TEMPLATE_TAGS.find((x) => x.id === tpl.tag)?.label}</span>}
                {identify && <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">🔍 Fastrr Identify</span>}
                {signals && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">⚡ Fastrr Signals</span>}
                {tpl.channels.map((c) => <ChannelIcon key={c} type={c} size={22} />)}
              </div>
            </div>
          </div>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-5">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">Journey steps</div>
          <ol className="relative space-y-3 border-l border-dashed border-slate-200 pl-5" data-testid="preview-steps">
            {tpl.steps.map((s, i) => {
              const Icon = s.kind === "message" ? (CHANNEL_META[s.channel]?.Icon || MessageCircle) : STEP_ICON[s.kind] || Zap;
              const color = s.kind === "message" ? CHANNEL_META[s.channel]?.color : s.kind === "trigger" ? "#7C5CFC" : "#94A3B8";
              return (
                <li key={i} className="relative">
                  <span className="absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full border border-border bg-white">
                    <Icon style={{ color, width: 11, height: 11 }} />
                  </span>
                  <div className="text-[12.5px] text-text-primary">{s.label}</div>
                  {s.kind === "message" && <div className="text-[11px] text-text-muted">{CHANNEL_META[s.channel]?.label}</div>}
                </li>
              );
            })}
          </ol>

          {earns?.length > 0 && (
            <div className="mt-5 rounded-lg bg-primary-tint/60 p-3">
              <div className="mb-1.5 text-[11px] font-semibold text-primary">This journey will earn</div>
              <div className="flex flex-wrap gap-1.5">
                {earns.map((b) => (
                  <span key={b.id} className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11.5px] font-medium text-primary">
                    <Award size={11} /> {b.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border p-4">
          <button type="button" onClick={() => onToggleSave(tpl)} className="flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-[12.5px] font-medium text-text-primary hover:bg-slate-50" data-testid="preview-save">
            {saved ? <BookmarkCheck size={14} className="text-primary" /> : <Bookmark size={14} />} {saved ? "Saved" : "Save"}
          </button>
          <button type="button" onClick={() => onUse(tpl)} className="flex items-center gap-1 rounded-md bg-primary px-4 py-2 text-[12.5px] font-semibold text-white hover:opacity-90" data-testid="preview-use">
            Use template <ChevronRight size={14} />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── card ─────────────────────────────────────────────────────────
function TemplateCard({ tpl, earns, saved, onPreview, onToggleSave }) {
  return (
    <div
      className="group flex h-full cursor-pointer flex-col rounded-lg border border-border bg-white p-4 transition-shadow hover:shadow-sm"
      onClick={() => onPreview(tpl)}
      data-testid={`template-card-${tpl.id}`}
    >
      <div className="mb-2 flex items-start gap-2">
        <span className="text-xl leading-none">{tpl.icon}</span>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold leading-tight text-text-primary">{tpl.name}</div>
          <div className="mt-0.5 text-[11px] text-text-muted">{tpl.category}</div>
        </div>
      </div>
      <p className="mb-2 line-clamp-2 text-[12px] leading-relaxed text-text-secondary">{tpl.desc}</p>
      <div className="mb-3 min-h-[18px]"><EarnsChips earns={earns} /></div>
      <div className="mt-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">{tpl.channels.map((c) => <ChannelIcon key={c} type={c} />)}</div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPreview(tpl); }}
            className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[12px] font-medium text-text-primary hover:bg-slate-50"
            data-testid={`template-preview-${tpl.id}`}
          >
            <Eye size={13} /> Preview
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleSave(tpl); }}
            aria-pressed={saved}
            className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12px] font-medium ${saved ? "border-primary bg-primary-tint text-primary" : "border-primary text-primary hover:bg-primary-tint"}`}
            data-testid={`template-save-${tpl.id}`}
          >
            {saved ? <BookmarkCheck size={13} /> : <Bookmark size={13} />} {saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── library ──────────────────────────────────────────────────────
export default function FlowTemplateLibrary({ gm, onUseTemplate, onBlank }) {
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("all");
  const [channel, setChannel] = useState("all");
  const [sort, setSort] = useState("gaps");
  const [previewId, setPreviewId] = useState(null);
  const earnsOf = (id) => gm?.templateEarns?.[id] || [];
  const saved = gm?.saved || [];

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = FLOW_TEMPLATES.filter((tp) =>
      (tag === "all" || (tag === "saved" ? saved.includes(tp.id) : tp.tag === tag))
      && (channel === "all" || tp.channels.includes(channel))
      && (!q || tp.name.toLowerCase().includes(q) || tp.desc.toLowerCase().includes(q)));
    if (sort === "gaps") {
      const idx = new Map(FLOW_TEMPLATES.map((tp, i) => [tp.id, i]));
      out.sort((a, b) => earnsOf(b.id).length - earnsOf(a.id).length || idx.get(a.id) - idx.get(b.id));
    }
    return out;
  }, [search, tag, channel, sort, saved, gm?.templateEarns]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSave = (tpl) => {
    const now = gm.toggleSaved(tpl.id);
    track("template_saved", { templateId: tpl.id, saved: now });
    toast.success(now ? `Saved "${tpl.name}"` : `Removed "${tpl.name}" from saved`);
  };
  const preview = (tpl) => { setPreviewId(tpl.id); track("template_previewed", { templateId: tpl.id }); };
  const previewTpl = FLOW_TEMPLATES.find((tp) => tp.id === previewId);
  const chip = (id, label) => (
    <button
      key={id}
      type="button"
      onClick={() => setTag(id)}
      aria-pressed={tag === id}
      data-testid={`tag-chip-${id}`}
      className={`whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${tag === id ? "border-primary bg-primary text-white" : "border-border bg-white text-text-secondary hover:border-slate-300"}`}
    >
      {label}
    </button>
  );

  return (
    <div data-testid="flow-template-library">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold text-text-primary">Jumpstart using templates</h2>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by use case"
            className="w-[200px] rounded-md border border-border bg-white py-1.5 pl-8 pr-3 text-[12px] focus:border-primary/60 focus:outline-none"
          />
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {chip("all", "All")}
          {TEMPLATE_TAGS.map((x) => chip(x.id, x.label))}
          {chip("saved", `Saved (${saved.length})`)}
        </div>
        <div className="flex items-center gap-2">
          <select value={channel} onChange={(e) => setChannel(e.target.value)} aria-label="Channel" data-testid="channel-filter" className="rounded-md border border-border bg-white px-2 py-1.5 text-[12px] text-text-primary focus:border-primary/60 focus:outline-none">
            <option value="all">All channels</option>
            {CHANNEL_FILTERS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          {gm && (
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" data-testid="template-sort" className="rounded-md border border-border bg-white px-2 py-1.5 text-[12px] text-text-primary focus:border-primary/60 focus:outline-none">
              <option value="gaps">Sort: Fills your gaps</option>
              <option value="default">Sort: Default</option>
            </select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
        {tag === "all" && channel === "all" && !search.trim() && (
          <button
            type="button"
            onClick={onBlank}
            className="flex h-full min-h-[150px] w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-white p-4 text-text-muted transition-colors hover:border-primary/50 hover:bg-primary-tint/30 hover:text-primary"
            data-testid="template-blank"
          >
            <Plus className="mb-2 h-6 w-6" />
            <span className="text-[13px] font-medium">Create a blank canvas</span>
          </button>
        )}
        {list.map((tp) => (
          <TemplateCard key={tp.id} tpl={tp} earns={earnsOf(tp.id)} saved={saved.includes(tp.id)} onPreview={preview} onToggleSave={toggleSave} />
        ))}
      </div>
      {!list.length && (
        <p className="py-10 text-center text-[13px] text-text-muted" data-testid="template-empty">
          {tag === "saved" ? "No saved templates yet. Tap Save on any template to keep it here." : "No templates match these filters."}
        </p>
      )}

      <PreviewModal
        tpl={previewTpl}
        earns={previewTpl ? earnsOf(previewTpl.id) : []}
        saved={previewTpl ? saved.includes(previewTpl.id) : false}
        onToggleSave={toggleSave}
        onUse={(tpl) => { setPreviewId(null); onUseTemplate(tpl.id, { source: "preview" }); }}
        onClose={() => setPreviewId(null)}
      />
    </div>
  );
}
