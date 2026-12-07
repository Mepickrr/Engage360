import { useCallback, useMemo, useState } from "react";
import { PERSONAS, DEFAULT_PERSONA } from "./mockPersonas";
import { NUDGE_CONFIG } from "./growthMap.config";
import { evaluateBadges, getCoverage, getLevel, getNextBestNudges, badgesEarnedBy } from "./growthMapEngine";
import { FLOW_TEMPLATES } from "@/components/flows/templateLibrary/flowTemplates";

// Mock data adapter + per-user UI state. Swap PERSONAS for the real seller API later.
const KEY = "engage.growthMap.v1";

export function readStore() {
  try { return JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function writeStore(patch) {
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...readStore(), ...patch })); } catch { /* storage unavailable */ }
}

export function useGrowthMap() {
  const [store, setStore] = useState(readStore);
  const update = useCallback((patch) => {
    setStore((s) => ({ ...s, ...patch }));
    writeStore(patch);
  }, []);

  const personaId = PERSONAS[store.persona] ? store.persona : DEFAULT_PERSONA;
  const persona = PERSONAS[personaId];
  const perPersona = store.byPersona?.[personaId] || {};

  const state = useMemo(() => ({
    ...persona.state,
    snoozedNudges: perPersona.snoozed || {},
    nudgeShownCounts: perPersona.shown || {},
  }), [persona, perPersona.snoozed, perPersona.shown]);

  const now = Date.now();
  const badges = useMemo(() => evaluateBadges(state, now), [state]); // eslint-disable-line react-hooks/exhaustive-deps
  const coverage = useMemo(() => getCoverage(state), [state]);
  const level = useMemo(() => getLevel(badges), [badges]);
  const nudges = useMemo(() => getNextBestNudges(state, { now, templates: FLOW_TEMPLATES }), [state]); // eslint-disable-line react-hooks/exhaustive-deps
  // Which not-yet-earned badges each template would unlock ("Earns:" chips / "Fills your gaps").
  const templateEarns = useMemo(() => Object.fromEntries(
    FLOW_TEMPLATES.map((t) => [t.id, t.journey ? badgesEarnedBy(state, t.journey, now).filter((b) => !b.hidden) : []]),
  ), [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const patchPersona = (p) => update({ byPersona: { ...(store.byPersona || {}), [personaId]: { ...perPersona, ...p } } });

  return {
    personaId,
    personas: PERSONAS,
    state, badges, coverage, level, nudges, templateEarns,
    collapsed: !!store.collapsed,
    seenBadges: perPersona.seen || null,
    setPersona: (id) => update({ persona: id }),
    setCollapsed: (v) => update({ collapsed: v }),
    snooze: (nudgeId) => patchPersona({ snoozed: { ...(perPersona.snoozed || {}), [nudgeId]: new Date(Date.now() + NUDGE_CONFIG.snoozeDays * 86400000).toISOString() } }),
    markShown: (nudgeId) => patchPersona({ shown: { ...(perPersona.shown || {}), [nudgeId]: ((perPersona.shown || {})[nudgeId] || 0) + 1 } }),
    markSeen: (ids) => patchPersona({ seen: ids }),
    saved: store.savedTemplates || [],
    toggleSaved: (id) => {
      const cur = store.savedTemplates || [];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      update({ savedTemplates: next });
      return next.includes(id);
    },
  };
}
