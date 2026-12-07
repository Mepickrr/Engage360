import React, { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, ChevronRight, Lock, Sparkles } from "lucide-react";
import BadgeIcon from "./BadgeIcon";
import { BADGES, COPY, TRACKS } from "./growthMap.config";
import { closestToUnlock } from "./growthMapEngine";
import { track } from "./analytics";

// Unique 4-letter column labels (Consider/Convert both start with "Con").
const STAGE_ABBR = { discover: "Disc", consider: "Cons", convert: "Conv", fulfil: "Fulf", retain: "Ret" };

const ROWS = [
  { id: "live", label: "Live journey", short: "Live" },
  { id: "identify", label: "🔍 Fastrr Identify", short: "🔍" },
  { id: "signals", label: "⚡ Fastrr Signals", short: "⚡" },
];
const ROW_COLOR = { live: TRACKS[0].color, identify: TRACKS[1].color, signals: TRACKS[2].color };
const badgeName = (id) => BADGES.find((b) => b.id === id)?.name || id;

function CoverageRing({ value, total, size = 44 }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" stroke="#EDE9FE" strokeWidth="5" />
      <circle cx="22" cy="22" r={r} fill="none" stroke="#7C5CFC" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={`${c * (total ? value / total : 0)} ${c}`} transform="rotate(-90 22 22)" />
    </svg>
  );
}

function cellTitle(row, cell, stage) {
  if (cell.status === "na") return `${stage.label} · ${COPY.notApplicable}`;
  if (cell.status === "locked") return `${stage.label} · ${COPY.identifyLockedCta} to use this`;
  if (cell.status === "filled") return `${stage.label} · ${row.label}: ${cell.journeys.map((j) => j.name + (j.paused ? " (paused)" : "")).join(", ")}`;
  return `${stage.label} · No ${row.id === "live" ? "live journey" : row.label} yet. Click for a template.`;
}

export function MiniGrid({ coverage, onCellClick }) {
  return (
    <div className="inline-grid gap-[3px]" style={{ gridTemplateColumns: `22px repeat(${coverage.grid.length}, 22px)` }} data-testid="growth-mini-grid">
      <span />
      {coverage.grid.map((g) => (
        <span key={g.stage.id} className="text-center text-[8.5px] font-medium text-slate-400" title={g.stage.label}>
          {STAGE_ABBR[g.stage.id] || g.stage.label.slice(0, 4)}
        </span>
      ))}
      {ROWS.map((row) => (
        <React.Fragment key={row.id}>
          <span className="flex items-center text-[9px] font-medium text-slate-500" title={row.label}>{row.short}</span>
          {coverage.grid.map((g) => {
            const cell = g[row.id];
            const color = ROW_COLOR[row.id];
            const paused = cell.status === "filled" && cell.journeys.every((j) => j.paused);
            if (cell.status === "na") {
              return <span key={g.stage.id} title={cellTitle(row, cell, g.stage)} className="flex h-[18px] items-center justify-center text-[10px] text-slate-300">–</span>;
            }
            return (
              <button
                key={g.stage.id}
                type="button"
                title={cellTitle(row, cell, g.stage)}
                aria-label={cellTitle(row, cell, g.stage)}
                data-testid={`grid-cell-${g.stage.id}-${row.id}`}
                data-status={cell.status}
                onClick={() => onCellClick(g, row.id, cell)}
                className={`flex h-[18px] items-center justify-center rounded-[4px] transition-transform hover:scale-110 ${cell.status === "filled" ? "" : "border border-dashed border-slate-300 bg-white hover:border-slate-400"}`}
                style={cell.status === "filled" ? { background: color, opacity: paused ? 0.4 : 1 } : undefined}
              >
                {cell.status === "locked" && <Lock size={9} className="text-slate-400" />}
              </button>
            );
          })}
        </React.Fragment>
      ))}
    </div>
  );
}

export default function GrowthStrip({ gm, onUseTemplate, onOpenMap, onOpenBadge }) {
  const { coverage, level, nudges, badges, collapsed, state } = gm;
  const primary = nudges[0];
  const earned = badges.filter((b) => b.earned);
  const recent = [...earned].reverse().slice(0, 3);
  const closest = closestToUnlock(badges);
  const shownRef = useRef(null);
  const showPersonaSwitcher = process.env.NODE_ENV !== "production";

  useEffect(() => { track("growth_strip_viewed", { persona: gm.personaId }); }, [gm.personaId]);
  useEffect(() => {
    if (!primary || shownRef.current === primary.id) return;
    shownRef.current = primary.id;
    track("nudge_shown", { id: primary.id, rank: 0 });
    gm.markShown(primary.id);
  }, [primary?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyNudge = (n) => {
    track("nudge_clicked", { id: n.id });
    onUseTemplate(n.ctaTemplateId, { fromNudgeId: n.id, enableIdentify: n.type === "identify_enable" });
  };
  const cellClick = (g, rowId, cell) => {
    track("grid_cell_clicked", { stage: g.stage.id, row: rowId });
    if (cell.status === "locked") { track("identify_enable_clicked", { source: "grid" }); onUseTemplate("t-visitor-identify", { enableIdentify: true }); return; }
    if (cell.status === "filled") { onOpenMap(); return; }
    const templateId = rowId === "identify" ? "t-visitor-identify" : rowId === "signals" ? "t-cart-signals" : g.ctaTemplateId;
    onUseTemplate(templateId, { fromGridCell: `${g.stage.id}:${rowId}` });
  };

  const controls = (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      {showPersonaSwitcher && (
        <select
          value={gm.personaId}
          onChange={(e) => gm.setPersona(e.target.value)}
          aria-label="Demo persona"
          title="Dev only: switch mock seller"
          data-testid="growth-persona-switcher"
          className="rounded border border-dashed border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-800"
        >
          {Object.entries(gm.personas).map(([id, p]) => <option key={id} value={id}>{`Demo: ${p.label}`}</option>)}
        </select>
      )}
      <button type="button" onClick={onOpenMap} data-testid="growth-open-map" className="flex items-center gap-0.5 text-[11.5px] font-medium text-primary hover:underline">
        {COPY.viewFullMap} <ChevronRight size={13} />
      </button>
      <button
        type="button"
        onClick={() => { gm.setCollapsed(!collapsed); if (!collapsed) track("growth_strip_collapsed"); }}
        aria-label={collapsed ? "Expand Growth Map" : "Collapse Growth Map"}
        aria-expanded={!collapsed}
        data-testid="growth-collapse"
        className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        {collapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
      </button>
    </div>
  );

  const header = (
    <div className="flex items-center gap-2">
      <Sparkles size={14} className="text-primary" />
      <span className="text-[13px] font-semibold text-text-primary">{COPY.stripTitle}</span>
      <span className="hidden truncate text-[11px] text-text-muted sm:inline">· {state.storeName} · {COPY.stripFraming}</span>
      {controls}
    </div>
  );

  if (collapsed) {
    return (
      <div className="rounded-xl border border-border bg-white px-4 py-2" data-testid="growth-strip" data-collapsed="true">
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 items-center gap-1.5">
            <CoverageRing value={coverage.stagesLive} total={coverage.stagesTotal} size={22} />
            <span className="text-[12px] font-semibold text-text-primary">{coverage.stagesLive}/{coverage.stagesTotal} stages live</span>
            <span className="rounded-full bg-primary-tint px-1.5 py-px text-[10px] font-semibold text-primary">{level.label}</span>
          </div>
          {primary && (
            <>
              <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
                <span className="text-text-muted">Next:</span> {primary.headline}
              </span>
              <button type="button" onClick={() => applyNudge(primary)} className="shrink-0 rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90">
                Use template
              </button>
            </>
          )}
          {controls}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-white px-4 pb-3 pt-2.5" data-testid="growth-strip" data-collapsed="false">
      {header}
      <div className="mt-2.5 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,250px)]">
        {/* left: coverage + mini grid */}
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 flex-col items-center">
            <div className="relative">
              <CoverageRing value={coverage.stagesLive} total={coverage.stagesTotal} />
              <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold text-text-primary" data-testid="growth-coverage">
                {coverage.stagesLive}/{coverage.stagesTotal}
              </span>
            </div>
            <span className="mt-0.5 text-[10px] text-text-muted">stages live</span>
            <span className="mt-1 rounded-full bg-primary-tint px-1.5 py-px text-[10px] font-semibold text-primary" data-testid="growth-level">{level.label}</span>
          </div>
          <MiniGrid coverage={coverage} onCellClick={cellClick} />
        </div>

        {/* middle: next-best journey */}
        {primary ? (
          <div className="flex min-w-0 flex-col justify-between rounded-lg border border-violet-100 bg-gradient-to-br from-violet-50/70 to-white px-3 py-2" data-testid="growth-nudge">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-primary">Next best journey</div>
              <div className="mt-0.5 text-[13px] font-semibold leading-snug text-text-primary">{primary.headline}</div>
              <div className="mt-0.5 line-clamp-1 text-[11.5px] text-text-secondary">{primary.valueLine}</div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {primary.badgesEarned.slice(0, 3).map((id) => (
                <span key={id} className="rounded-full border border-violet-200 bg-white px-1.5 py-px text-[10px] font-medium text-violet-700">Earns: {badgeName(id)}</span>
              ))}
              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => { track("nudge_snoozed", { id: primary.id }); gm.snooze(primary.id); }}
                  data-testid="growth-nudge-snooze"
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-text-muted hover:bg-slate-100"
                >
                  Not now
                </button>
                <button type="button" onClick={() => applyNudge(primary)} data-testid="growth-nudge-cta" className="rounded-md bg-primary px-3 py-1 text-[11.5px] font-semibold text-white hover:opacity-90">
                  {primary.type === "identify_enable" ? COPY.identifyLockedCta : "Use template"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center rounded-lg border border-dashed border-border px-3 text-[12px] text-text-muted">
            You're running journeys across your whole funnel. Open the Growth Map to see what's next.
          </div>
        )}

        {/* right: badge shelf preview */}
        <div className="min-w-0" data-testid="growth-shelf">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            <span>Badges</span>
            <span className="normal-case tracking-normal">{earned.length} earned</span>
          </div>
          <div className="flex items-start gap-2">
            {recent.length === 0 && <span className="py-2 text-[11px] text-text-muted">Your first badge is one journey away.</span>}
            {recent.map((b) => (
              <button key={b.id} type="button" onClick={() => onOpenBadge(b.id)} title={b.state === "paused" ? `${b.badge.name}. ${COPY.pausedTooltip}` : `${b.badge.name}: ${b.badge.valueLine}`} className="rounded-md p-0.5 hover:bg-slate-50">
                <BadgeIcon badgeState={b} size={32} />
              </button>
            ))}
            {closest && (
              <button
                type="button"
                onClick={() => onOpenBadge(closest.id)}
                className="ml-auto flex min-w-0 max-w-[130px] items-center gap-1.5 rounded-md border border-dashed border-slate-200 px-1.5 py-1 text-left hover:border-slate-300"
                data-testid="growth-closest-badge"
              >
                <BadgeIcon badgeState={closest} size={26} />
                <span className="min-w-0">
                  <span className="block truncate text-[10.5px] font-semibold text-text-primary">{closest.badge.name}</span>
                  <span className="block text-[10px] text-text-muted">
                    {closest.progress.total - closest.progress.current <= 1 ? "1 more journey" : `${closest.progress.current}/${closest.progress.total}`}
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
