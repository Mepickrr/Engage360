import React from "react";
import { ArrowLeft, Lock, Share2, ChevronRight } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { toast } from "sonner";
import BadgeIcon from "./BadgeIcon";
import { TRACKS, BADGES, COPY, SIGNALS_STAGE_USE_CASES } from "./growthMap.config";
import { track } from "./analytics";

const STATE_LABEL = {
  earned: "Earned", paused: "Earned · paused", in_progress: "In progress", locked: "Locked",
  hidden: "Hidden", track_locked: "Needs Fastrr Identify",
};

// ─── big grid ─────────────────────────────────────────────────────
const ROWS = [
  { id: "live", label: "Live journey" },
  { id: "identify", label: "🔍 Fastrr Identify" },
  { id: "signals", label: "⚡ Fastrr Signals" },
];

function BigGrid({ coverage, onUseTemplate }) {
  const ctaFor = (g, row) => (row === "identify" ? "t-visitor-identify" : row === "signals" ? "t-cart-signals" : g.ctaTemplateId);
  return (
    <div className="overflow-hidden rounded-lg border border-border" data-testid="growth-big-grid">
      <div className="grid bg-slate-50 text-[11px] font-semibold text-text-secondary" style={{ gridTemplateColumns: `120px repeat(${coverage.grid.length}, minmax(0,1fr))` }}>
        <span className="px-2.5 py-2" />
        {coverage.grid.map((g) => <span key={g.stage.id} className="border-l border-border px-2 py-2">{g.stage.label}</span>)}
      </div>
      {ROWS.map((row) => (
        <div key={row.id} className="grid border-t border-border" style={{ gridTemplateColumns: `120px repeat(${coverage.grid.length}, minmax(0,1fr))` }}>
          <span className="flex items-center px-2.5 py-2 text-[11px] font-medium text-text-primary">{row.label}</span>
          {coverage.grid.map((g) => {
            const cell = g[row.id];
            return (
              <div key={g.stage.id} className="min-w-0 border-l border-border px-2 py-1.5 text-[11px]">
                {cell.status === "na" && <span className="text-slate-300" title={COPY.notApplicable}>– <span className="text-[10px]">n/a</span></span>}
                {cell.status === "locked" && (
                  <button type="button" onClick={() => { track("identify_enable_clicked", { source: "big_grid" }); onUseTemplate("t-visitor-identify", { enableIdentify: true }); }} className="flex items-center gap-1 text-slate-400 hover:text-primary">
                    <Lock size={10} /> Enable
                  </button>
                )}
                {cell.status === "filled" && cell.journeys.map((j) => (
                  <div key={j.id} className={`truncate ${j.paused ? "text-slate-400" : "text-text-primary"}`} title={j.paused ? `${j.name} (paused)` : j.name}>
                    {j.paused ? "⏸ " : "✓ "}{j.name}
                  </div>
                ))}
                {cell.status === "empty" && (
                  <button type="button" onClick={() => { track("grid_cell_clicked", { stage: g.stage.id, row: row.id, surface: "drawer" }); onUseTemplate(ctaFor(g, row.id), { fromGridCell: `${g.stage.id}:${row.id}` }); }} className="font-medium text-primary hover:underline">
                    + Add
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── badge detail ─────────────────────────────────────────────────
function BadgeDetail({ b, gm, onBack, onUseTemplate }) {
  const journeys = gm.state.journeys.filter((j) => b.journeyIds.includes(j.id));
  const trackBadges = BADGES.filter((x) => x.track === b.badge.track);
  const next = b.earned ? gm.badges.find((x) => x.badge.track === b.badge.track && !x.earned && !x.badge.hidden && trackBadges.indexOf(x.badge) > trackBadges.indexOf(b.badge)) : null;
  const cta = b.badge.ctaTemplateIds[0];
  const hidden = b.state === "hidden";
  React.useEffect(() => { track("badge_viewed", { id: b.id, state: b.state }); }, [b.id, b.state]);

  return (
    <div data-testid="badge-detail">
      <button type="button" onClick={onBack} className="mb-4 flex items-center gap-1 text-[12px] font-medium text-text-secondary hover:text-text-primary">
        <ArrowLeft size={14} /> Back to Growth Map
      </button>
      <div className="flex items-start gap-4">
        <BadgeIcon badgeState={b} size={72} />
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">{TRACKS.find((t) => t.id === b.badge.track)?.label} · {STATE_LABEL[b.state]}</div>
          <h3 className="mt-0.5 text-[18px] font-bold text-text-primary">{hidden ? "Hidden badge" : b.badge.name}</h3>
          <p className="mt-1 text-[13px] text-text-secondary">{hidden ? COPY.hiddenHint : b.badge.valueLine}</p>
        </div>
      </div>

      {!hidden && (
        <div className="mt-5 space-y-4">
          {b.state === "paused" && <p className="rounded-md bg-slate-50 px-3 py-2 text-[12px] text-text-secondary">⏸ {COPY.pausedTooltip}</p>}
          <section>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">How to unlock</div>
            <p className="text-[13px] text-text-primary">{b.badge.shortDescription}.</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(b.progress.current / b.progress.total) * 100}%` }} />
              </div>
              <span className="text-[11px] font-medium text-text-secondary" data-testid="badge-progress">
                {new Intl.NumberFormat("en-IN").format(b.progress.current)}/{new Intl.NumberFormat("en-IN").format(b.progress.total)}
              </span>
            </div>
            {b.missing.length > 0 && (
              <ul className="mt-2 space-y-1">
                {b.missing.map((m) => <li key={m} className="text-[12px] text-text-secondary">○ {m}</li>)}
              </ul>
            )}
          </section>

          {b.earned && (
            <section>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">Journeys that earned this</div>
              {journeys.length ? journeys.map((j) => (
                <div key={j.id} className="text-[13px] text-text-primary">{j.status === "paused" ? "⏸" : "✓"} {j.name}</div>
              )) : <p className="text-[12px] text-text-muted">Earned earlier. The journey that earned it is no longer running.</p>}
            </section>
          )}

          {b.badge.reward && <p className="rounded-md bg-amber-50 px-3 py-2 text-[12px] text-amber-800">Reward: {b.badge.reward}</p>}

          <div className="flex flex-wrap gap-2">
            {!b.earned && cta && b.state !== "track_locked" && (
              <button type="button" onClick={() => { track("badge_cta_clicked", { id: b.id, templateId: cta }); onUseTemplate(cta, { fromBadgeId: b.id }); }} className="rounded-md bg-primary px-4 py-2 text-[12.5px] font-semibold text-white hover:opacity-90" data-testid="badge-detail-cta">
                Use the template
              </button>
            )}
            {b.state === "track_locked" && (
              <button type="button" onClick={() => { track("identify_enable_clicked", { source: "badge_detail" }); onUseTemplate("t-visitor-identify", { enableIdentify: true }); }} className="rounded-md bg-primary px-4 py-2 text-[12.5px] font-semibold text-white hover:opacity-90">
                {COPY.identifyLockedCta}
              </button>
            )}
            {b.earned && b.badge.capstone && (
              <button type="button" onClick={() => { track("share_clicked", { id: b.id }); toast.success("Link copied. Share it with your team."); }} className="flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-[12.5px] font-medium text-text-primary hover:bg-slate-50">
                <Share2 size={13} /> Share with team
              </button>
            )}
          </div>

          {next && (
            <button type="button" onClick={() => gm.openBadge(next.id)} className="flex w-full items-center gap-3 rounded-lg border border-dashed border-border p-3 text-left hover:border-slate-300">
              <BadgeIcon badgeState={next} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-text-muted">What's next</span>
                <span className="block text-[13px] font-semibold text-text-primary">{next.badge.name}</span>
                <span className="block truncate text-[11.5px] text-text-secondary">{next.badge.valueLine}</span>
              </span>
              <ChevronRight size={15} className="text-slate-400" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── badge tile ───────────────────────────────────────────────────
function BadgeTile({ b, onOpen }) {
  const hidden = b.state === "hidden";
  return (
    <button
      type="button"
      onClick={() => onOpen(b.id)}
      title={b.state === "paused" ? COPY.pausedTooltip : hidden ? COPY.hiddenHint : `${b.badge.shortDescription}`}
      data-testid={`badge-tile-${b.id}`}
      className="flex flex-col items-center gap-1 rounded-lg p-2 text-center hover:bg-slate-50"
    >
      <BadgeIcon badgeState={b} size={44} />
      <span className={`line-clamp-2 text-[11px] font-medium leading-tight ${b.earned ? "text-text-primary" : "text-text-muted"}`}>{hidden ? "?" : b.badge.name}</span>
      {b.state === "in_progress" && <span className="text-[10px] text-text-muted">{b.progress.current}/{b.progress.total}</span>}
    </button>
  );
}

// ─── drawer ───────────────────────────────────────────────────────
export default function GrowthMapDrawer({ open, onOpenChange, gm, selectedBadgeId, onSelectBadge, onUseTemplate }) {
  const { coverage, level, badges, state } = gm;
  const selected = badges.find((b) => b.id === selectedBadgeId);
  const visible = badges.filter((b) => !b.badge.hidden);
  const hiddenBadges = badges.filter((b) => b.badge.hidden);
  const flagship = badges.find((b) => b.id === "fx_stack");
  const flagshipTiers = badges.filter((b) => b.badge.track === "flagship");
  const identifyLocked = badges.some((b) => b.badge.track === "identify" && b.state === "track_locked");
  const applyAndClose = (id, ctx) => { onOpenChange(false); onUseTemplate(id, ctx); };
  const gmWithOpen = { ...gm, openBadge: onSelectBadge };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[720px]" data-testid="growth-map-drawer">
        <div className="space-y-6 p-6">
          {selected ? (
            <BadgeDetail b={selected} gm={gmWithOpen} onBack={() => onSelectBadge(null)} onUseTemplate={applyAndClose} />
          ) : (
            <>
              {/* 1. header */}
              <div>
                <SheetTitle className="text-[20px] font-bold text-text-primary">{state.storeName}'s Growth Map</SheetTitle>
                <SheetDescription className="mt-0.5 text-[13px] text-text-secondary">{COPY.stripFraming}</SheetDescription>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="rounded-full bg-primary-tint px-2.5 py-1 font-semibold text-primary">{coverage.stagesLive}/{coverage.stagesTotal} stages live</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-text-secondary">{coverage.journeysLive}/{coverage.journeysTotal} journeys</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-text-secondary">Level: {level.label}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-text-secondary">{badges.filter((b) => b.earned).length} badges earned</span>
                </div>
              </div>

              {/* 2. big grid */}
              <BigGrid coverage={coverage} onUseTemplate={applyAndClose} />

              {/* 3. flagship */}
              {flagship && (
                <section className="rounded-xl p-[1.5px]" style={{ background: "linear-gradient(120deg,#7C5CFC,#D97706)" }} data-testid="growth-flagship">
                  <div className="flex items-center gap-4 rounded-[10px] bg-white p-4">
                    <BadgeIcon badgeState={flagship} size={64} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">Flagship · Powered by the Shiprocket network</div>
                      <div className="text-[16px] font-bold text-text-primary">Full Fastrr Stack</div>
                      <p className="text-[12px] text-text-secondary">{flagship.badge.valueLine}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        {flagshipTiers.map((b) => <BadgeIcon key={b.id} badgeState={b} size={22} title={`${b.badge.name}: ${STATE_LABEL[b.state]}`} />)}
                      </div>
                    </div>
                    {!flagship.earned && (
                      <button type="button" onClick={() => applyAndClose(identifyLocked ? "t-visitor-identify" : "t-checkout-identify", { fromBadgeId: "fx_stack", enableIdentify: identifyLocked })} className="shrink-0 rounded-md bg-primary px-3 py-2 text-[12px] font-semibold text-white hover:opacity-90">
                        {identifyLocked ? COPY.identifyLockedCta : "Use template"}
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* 4. tracks */}
              {TRACKS.filter((t) => t.id !== "flagship").map((t) => {
                const list = visible.filter((b) => b.badge.track === t.id);
                if (!list.length) return null;
                const capstone = list.find((b) => b.badge.capstone);
                const locked = list.every((b) => b.state === "track_locked");
                return (
                  <section key={t.id} data-testid={`track-${t.id}`}>
                    <div className="mb-2 flex items-baseline justify-between">
                      <h4 className="text-[13px] font-semibold text-text-primary">{t.prefix ? `${t.prefix} ` : ""}{t.label}</h4>
                      <span className="text-[11px] text-text-muted">
                        {t.framing ? `${t.framing} · ` : ""}{list.filter((b) => b.earned).length}/{list.length} earned
                        {capstone && !capstone.earned && ` · ${capstone.badge.name} ${capstone.progress.current}/${capstone.progress.total}`}
                      </span>
                    </div>
                    <div className="relative">
                      <div className={`grid grid-cols-4 gap-1 sm:grid-cols-6 ${locked ? "pointer-events-none opacity-40 blur-[0.5px]" : ""}`}>
                        {list.map((b) => <BadgeTile key={b.id} b={b} onOpen={onSelectBadge} />)}
                      </div>
                      {locked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-lg bg-white/60 text-center" data-testid="identify-track-locked">
                          <p className="max-w-[360px] text-[12px] text-text-secondary">
                            {state.opportunities?.anonVisitors7d > 0
                              ? `${new Intl.NumberFormat("en-IN").format(state.opportunities.anonVisitors7d)} visitors browsed your store anonymously last week.`
                              : "Reach shoppers who never logged in."}
                          </p>
                          <button type="button" onClick={() => { track("identify_enable_clicked", { source: "drawer_track" }); applyAndClose("t-visitor-identify", { enableIdentify: true }); }} className="rounded-md bg-primary px-3 py-1.5 text-[12px] font-semibold text-white">
                            {COPY.identifyLockedCta}
                          </button>
                        </div>
                      )}
                    </div>
                    {t.id === "signals" && (
                      <details className="mt-1 text-[11.5px] text-text-secondary">
                        <summary className="cursor-pointer text-text-muted">Ideas by stage</summary>
                        <ul className="mt-1 space-y-0.5 pl-3">
                          {coverage.grid.map((g) => <li key={g.stage.id}><span className="font-medium">{g.stage.label}:</span> {SIGNALS_STAGE_USE_CASES[g.stage.id]}</li>)}
                        </ul>
                      </details>
                    )}
                  </section>
                );
              })}

              {/* 5. hidden */}
              <section data-testid="track-hidden">
                <h4 className="mb-2 text-[13px] font-semibold text-text-primary">Hidden badges</h4>
                <div className="grid grid-cols-4 gap-1 sm:grid-cols-6">
                  {hiddenBadges.map((b) => <BadgeTile key={b.id} b={b} onOpen={onSelectBadge} />)}
                </div>
              </section>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
