// Pure evaluation logic for the Growth Map. No React, no I/O: every function
// takes a SellerState (see mockPersonas.js) and returns plain data.
import {
  STAGES, BADGES, TRACKS, LEVELS, NUDGE_CONFIG, STAGE_NUDGES, IDENTIFY_TRIGGERS,
  IDENTIFY_CHECKOUT_TRIGGER, DEFAULT_FLAGS, TRIGGER_LABELS, CHANNELS,
} from "./growthMap.config";

const DAY = 24 * 60 * 60 * 1000;
const fmt = (n) => new Intl.NumberFormat("en-IN").format(n);

// ─── journey predicates ───────────────────────────────────────────
// Earns: live or paused with ≥1 send. Drafts and 0-send journeys never earn.
export const isQualifying = (j) => (j.status === "live" || j.status === "paused") && (j.sendsCount || 0) > 0;
export const isLive = (j) => j.status === "live";
export const usesIdentify = (j) => (j.audienceSources || []).includes("identified") && (j.identifiedEntrants || 0) > 0;
export const narrowingSignals = (j) => (j.signalsFilters || []).filter((f) => f.audienceAfter < f.audienceBefore);
export const usesSignals = (j) => narrowingSignals(j).length > 0;
export const isFastrrStack = (j) => usesIdentify(j) && usesSignals(j);

const flagsOf = (state) => ({ ...DEFAULT_FLAGS, ...(state.flags || {}) });

export function enabledStages(state) {
  const flags = flagsOf(state);
  return STAGES.filter((s) => !s.featureFlag || flags[s.featureFlag]);
}

export function identifyTriggers(state) {
  return flagsOf(state).CHECKOUT_HAS_ANON ? [...IDENTIFY_TRIGGERS, IDENTIFY_CHECKOUT_TRIGGER] : IDENTIFY_TRIGGERS;
}

const stageOf = (trigger) => STAGES.find((s) => s.triggers.includes(trigger))?.id;

// ─── rules ────────────────────────────────────────────────────────
// Each returns { current, total, journeyIds, missing[] }. earned = current >= total.
function result(current, total, journeys, missing = []) {
  return { current: Math.min(current, total), total, journeyIds: journeys.map((j) => j.id), missing };
}

const RULES = {
  stage_covered: ({ rule, q }) => {
    const js = q.filter((j) => (j.stage || stageOf(j.trigger)) === rule.stage);
    const stage = STAGES.find((s) => s.id === rule.stage);
    return result(js.length ? 1 : 0, 1, js, js.length ? [] : [`A live journey in ${stage.label}`]);
  },
  all_stages_covered: ({ q, state }) => {
    const stages = enabledStages(state);
    const covered = stages.filter((s) => q.some((j) => (j.stage || stageOf(j.trigger)) === s.id));
    return result(covered.length, stages.length, q.filter((j) => covered.some((s) => s.triggers.includes(j.trigger))),
      stages.filter((s) => !covered.includes(s)).map((s) => `${s.label} stage`));
  },
  identify_any: ({ q }) => {
    const js = q.filter(usesIdentify);
    return result(js.length ? 1 : 0, 1, js, js.length ? [] : ["A journey on Fastrr-identified shoppers"]);
  },
  identify_triggers: ({ rule, q, state }) => {
    let triggers = rule.triggers;
    if (rule.includeCheckoutIfAnon && flagsOf(state).CHECKOUT_HAS_ANON) triggers = [...triggers, IDENTIFY_CHECKOUT_TRIGGER];
    const done = triggers.filter((t) => q.some((j) => j.trigger === t && usesIdentify(j)));
    return result(done.length, triggers.length, q.filter((j) => triggers.includes(j.trigger) && usesIdentify(j)),
      triggers.filter((t) => !done.includes(t)).map((t) => `${TRIGGER_LABELS[t]} journey with identified shoppers`));
  },
  identify_all_applicable: ({ q, state }) => {
    const triggers = identifyTriggers(state);
    const done = triggers.filter((t) => q.some((j) => j.trigger === t && usesIdentify(j)));
    return result(done.length, triggers.length, q.filter((j) => triggers.includes(j.trigger) && usesIdentify(j)),
      triggers.filter((t) => !done.includes(t)).map((t) => `${TRIGGER_LABELS[t]} with identified shoppers`));
  },
  identify_reach: ({ rule, q }) => {
    const js = q.filter(usesIdentify);
    const reached = js.reduce((s, j) => s + (j.identifiedEntrants || 0), 0);
    return result(reached, rule.threshold, js, reached >= rule.threshold ? [] : [`${fmt(rule.threshold - reached)} more identified shoppers`]);
  },
  signals_any: ({ q }) => {
    const js = q.filter(usesSignals);
    return result(js.length ? 1 : 0, 1, js, js.length ? [] : ["A journey with a Signals filter"]);
  },
  signals_stages: ({ rule, q }) => {
    const js = q.filter(usesSignals);
    const stages = [...new Set(js.map((j) => j.stage || stageOf(j.trigger)))];
    return result(stages.length, rule.min, js, stages.length >= rule.min ? [] : [`Signals in ${rule.min - stages.length} more stage${rule.min - stages.length > 1 ? "s" : ""}`]);
  },
  signals_dual_lens: ({ q }) => {
    const known = q.filter((j) => usesSignals(j) && (j.audienceSources || []).includes("known"));
    const ident = q.filter((j) => usesSignals(j) && usesIdentify(j));
    const missing = [];
    if (!known.length) missing.push("Signals on a known-shopper journey");
    if (!ident.length) missing.push("Signals on an identified-shopper journey");
    return result((known.length ? 1 : 0) + (ident.length ? 1 : 0), 2, [...new Set([...known, ...ident])], missing);
  },
  signals_attributes: ({ rule, q }) => {
    const js = q.filter(usesSignals);
    const attrs = new Set(js.flatMap((j) => narrowingSignals(j).map((f) => f.attribute)));
    return result(attrs.size, rule.min, js, attrs.size >= rule.min ? [] : [`${rule.min - attrs.size} more Signals attribute${rule.min - attrs.size > 1 ? "s" : ""}`]);
  },
  signals_all_stages: ({ q, state }) => {
    const stages = enabledStages(state);
    const done = stages.filter((s) => q.some((j) => usesSignals(j) && (j.stage || stageOf(j.trigger)) === s.id));
    return result(done.length, stages.length, q.filter(usesSignals), stages.filter((s) => !done.includes(s)).map((s) => `Signals in ${s.label}`));
  },
  fastrr_stack: ({ rule, q }) => {
    const js = q.filter(isFastrrStack);
    return result(js.length, rule.count, js, js.length >= rule.count ? [] : [`${rule.count - js.length} more journey${rule.count - js.length > 1 ? "s" : ""} with identified shoppers + a Signals filter`]);
  },
  channel: ({ rule, q }) => {
    const js = q.filter((j) => (j.channels || []).includes(rule.channel));
    return result(js.length ? 1 : 0, 1, js, js.length ? [] : [`A journey using ${CHANNELS[rule.channel]}`]);
  },
  omnichannel: ({ rule, q }) => {
    const best = q.reduce((m, j) => Math.max(m, (j.channels || []).length), 0);
    const js = q.filter((j) => (j.channels || []).length >= rule.min);
    return result(best, rule.min, js, best >= rule.min ? [] : [`${rule.min - best} more channel${rule.min - best > 1 ? "s" : ""} in one journey`]);
  },
  orders: ({ rule, q }) => {
    const n = q.reduce((s, j) => s + (j.attributedOrders || 0), 0);
    return result(n, rule.threshold, q.filter((j) => j.attributedOrders > 0), n >= rule.threshold ? [] : [`${fmt(rule.threshold - n)} more orders`]);
  },
  revenue: ({ rule, q }) => {
    const n = q.reduce((s, j) => s + (j.attributedRevenue || 0), 0);
    return result(n, rule.threshold, q.filter((j) => j.attributedRevenue > 0), n >= rule.threshold ? [] : [`₹${fmt(rule.threshold - n)} more revenue`]);
  },
  always_on: ({ rule, q, now }) => {
    const days = (j) => (isLive(j) && j.liveSince ? Math.floor((now - new Date(j.liveSince).getTime()) / DAY) : 0);
    const best = q.reduce((m, j) => Math.max(m, days(j)), 0);
    return result(best, rule.days, q.filter((j) => days(j) >= rule.days), best >= rule.days ? [] : [`${rule.days - best} more days live`]);
  },
  winback_order: ({ q }) => {
    const js = q.filter((j) => j.trigger === "win_back" && j.attributedOrders > 0);
    return result(js.length ? 1 : 0, 1, js);
  },
  rescue_streak: ({ rule, state }) => result(state.stats?.cartRecoveryStreakDays || 0, rule.days, []),
  identified_order: ({ q, state }) => {
    const n = state.stats?.identifiedOrders || 0;
    return result(n > 0 ? 1 : 0, 1, q.filter(usesIdentify).filter((j) => j.attributedOrders > 0));
  },
};

// ─── evaluateBadges ───────────────────────────────────────────────
// state ∈ locked | in_progress | earned | paused | hidden | track_locked
export function evaluateBadges(state, now = Date.now()) {
  const flags = flagsOf(state);
  const journeys = state.journeys || [];
  const q = journeys.filter(isQualifying);
  const history = new Set(state.earnedHistory || []);

  return BADGES.filter((b) => !b.featureFlag || flags[b.featureFlag]).map((badge) => {
    const track = TRACKS.find((t) => t.id === badge.track);
    const r = RULES[badge.unlockRule.type]({ rule: badge.unlockRule, q, state, now });
    const earnedNow = r.current >= r.total;
    const earned = earnedNow || history.has(badge.id); // never revoked
    const contributing = journeys.filter((j) => r.journeyIds.includes(j.id));
    const allPaused = contributing.length > 0 && contributing.every((j) => j.status === "paused");
    let s;
    if (track?.featureFlag && !flags[track.featureFlag]) s = "track_locked";
    else if (earned) s = allPaused ? "paused" : "earned";
    else if (badge.hidden) s = "hidden";
    else s = r.current > 0 ? "in_progress" : "locked";
    return {
      id: badge.id,
      badge,
      state: s,
      earned: s === "earned" || s === "paused",
      progress: { current: earned ? r.total : r.current, total: r.total },
      journeyIds: r.journeyIds,
      missing: earned ? [] : r.missing,
    };
  });
}

// ─── coverage + grid ──────────────────────────────────────────────
export function getCoverage(state) {
  const flags = flagsOf(state);
  const stages = enabledStages(state);
  const q = (state.journeys || []).filter(isQualifying);
  const idTriggers = identifyTriggers(state);
  const allTriggers = stages.flatMap((s) => s.triggers);
  const coveredTriggers = new Set(q.map((j) => j.trigger).filter((t) => allTriggers.includes(t)));

  const grid = stages.map((stage) => {
    const inStage = q.filter((j) => stage.triggers.includes(j.trigger));
    const idApplicable = stage.triggers.some((t) => idTriggers.includes(t));
    const identJs = inStage.filter(usesIdentify);
    const sigJs = inStage.filter(usesSignals);
    const cell = (js) => ({ status: js.length ? "filled" : "empty", journeys: js.map((j) => ({ id: j.id, name: j.name, paused: j.status === "paused" })) });
    return {
      stage,
      live: cell(inStage),
      identify: !idApplicable
        ? { status: "na", journeys: [] }
        : !flags.IDENTIFY_ENABLED_FOR_SELLER
          ? { status: "locked", journeys: [] }
          : cell(identJs),
      signals: cell(sigJs),
      ctaTemplateId: STAGE_NUDGES[stage.id]?.templateId,
    };
  });

  return {
    stagesLive: grid.filter((g) => g.live.status === "filled").length,
    stagesTotal: stages.length,
    journeysLive: coveredTriggers.size,
    journeysTotal: allTriggers.length,
    grid,
  };
}

// ─── level ────────────────────────────────────────────────────────
export function getLevel(badgeStates) {
  const earned = badgeStates.filter((b) => b.earned);
  const ids = new Set(earned.map((b) => b.id));
  let level = LEVELS[0];
  LEVELS.forEach((l) => {
    if (earned.length >= l.minEarned && (l.requires || []).every((id) => ids.has(id))) level = l;
  });
  return level;
}

// ─── nudges ───────────────────────────────────────────────────────
// Headlines only ever use numbers from state.opportunities; otherwise fallback copy.
function stageHeadline(stageId, opp) {
  const cfg = STAGE_NUDGES[stageId];
  const n = cfg.metric ? opp[cfg.metric] || 0 : 0;
  const volume = (cfg.volumeMetrics || (cfg.metric ? [cfg.metric] : [])).reduce((s, k) => s + (opp[k] || 0), 0);
  return { headline: n > 0 ? cfg.headline.replace("{n}", fmt(n)) : cfg.fallback, volume };
}

export function badgesEarnedBy(state, journeyLike, now = Date.now()) {
  const before = new Set(evaluateBadges(state, now).filter((b) => b.earned).map((b) => b.id));
  const sim = { ...state, journeys: [...(state.journeys || []), { id: "__sim__", status: "live", sendsCount: 1, identifiedEntrants: 0, signalsFilters: [], attributedOrders: 0, attributedRevenue: 0, ...journeyLike }] };
  return evaluateBadges(sim, now).filter((b) => b.earned && !before.has(b.id)).map((b) => b.badge);
}

export function getNextBestNudges(state, { now = Date.now(), templates = [] } = {}) {
  const flags = flagsOf(state);
  const opp = state.opportunities || {};
  const q = (state.journeys || []).filter(isQualifying);
  const live = (state.journeys || []).filter(isLive);
  const liveTriggers = new Set(live.map((j) => j.trigger));
  const badges = evaluateBadges(state, now);
  const W = NUDGE_CONFIG;
  const tpl = (id) => templates.find((t) => t.id === id);
  // Badges a template would add, computed by simulating its journey.
  const earns = (templateId) => {
    const t = tpl(templateId);
    return t?.journey ? badgesEarnedBy(state, t.journey, now).filter((b) => !b.hidden).map((b) => b.id) : [];
  };
  const nudges = [];
  const F = W.fixedScores;
  const earnedIds = new Set(badges.filter((b) => b.earned).map((b) => b.id));

  // 1. uncovered lifecycle stages, weighted by real opportunity volume
  enabledStages(state).forEach((stage) => {
    if (q.some((j) => stage.triggers.includes(j.trigger))) return;
    const cfg = STAGE_NUDGES[stage.id];
    if (liveTriggers.has(tpl(cfg.templateId)?.journey?.trigger)) return; // never duplicate a live journey
    const { headline, volume } = stageHeadline(stage.id, opp);
    nudges.push({
      id: `stage_${stage.id}`, type: "stage", headline, valueLine: cfg.valueLine,
      ctaTemplateId: cfg.templateId, badgesEarned: earns(cfg.templateId),
      priorityScore: W.stageWeights[stage.id] * (volume || W.stageFallbackVolume) + (q.length === 0 ? W.firstWinBoost : 0),
    });
  });

  // 2. Fastrr Identify
  const idTriggers = identifyTriggers(state);
  const anon = opp.anonVisitors7d || 0;
  if (!flags.IDENTIFY_ENABLED_FOR_SELLER) {
    nudges.push({
      id: "identify_enable", type: "identify_enable",
      headline: anon > 0 ? `${fmt(anon)} visitors browsed your store anonymously last week.` : "Most visitors leave your store without sharing who they are.",
      valueLine: "Fastrr Identify can bring them back.", ctaTemplateId: "t-visitor-identify", badgesEarned: ["id_unmasked"],
      priorityScore: W.identifyEnableWeight * (anon || 100),
    });
  } else if (anon > W.identifyAnonThreshold) {
    const knownOnly = live.find((j) => idTriggers.includes(j.trigger) && !usesIdentify(j));
    if (knownOnly) {
      nudges.push({
        id: `identify_upgrade_${knownOnly.id}`, type: "identify",
        headline: `${fmt(anon)} visitors browsed your store anonymously last week.`,
        valueLine: `Fastrr Identify can bring them back. Add identified shoppers to "${knownOnly.name}".`,
        ctaTemplateId: "t-visitor-identify", badgesEarned: earns("t-visitor-identify"),
        priorityScore: W.identifyUpgradeWeight * anon,
      });
    }
  }

  // 3. first Fastrr Signals filter, on the busiest live journey without it
  const noSignals = live.filter((j) => !usesSignals(j)).sort((a, b) => b.sendsCount - a.sendsCount)[0];
  if (noSignals && !earnedIds.has("sg_spark")) {
    nudges.push({
      id: `signals_${noSignals.id}`, type: "signals",
      headline: `"${noSignals.name}" sends the same message to every shopper.`,
      valueLine: "Add a Fastrr Signals filter to focus on the ones most likely to buy.",
      ctaTemplateId: "t-cart-signals", badgesEarned: earns("t-cart-signals"),
      priorityScore: F.signals,
    });
  }

  // 4. Full Fastrr Stack (one half already in place)
  if (flags.IDENTIFY_ENABLED_FOR_SELLER && !earnedIds.has("fx_stack")) {
    const half = q.find((j) => (usesIdentify(j) && !usesSignals(j)) || (usesSignals(j) && !usesIdentify(j) && idTriggers.includes(j.trigger)));
    if (half) {
      nudges.push({
        id: "fastrr_stack", type: "fastrr_stack",
        headline: `"${half.name}" is halfway to Full Fastrr Stack.`,
        valueLine: usesIdentify(half) ? "Add a Fastrr Signals filter to target the right identified shoppers." : "Include Fastrr-identified shoppers to reach people who never logged in.",
        ctaTemplateId: "t-checkout-identify", badgesEarned: ["fx_stack"], priorityScore: F.fastrr_stack,
      });
    }
  }

  // 5. almost there: any badge at (Y−1)/Y
  const almostIds = new Set();
  badges
    .filter((b) => !b.earned && !b.badge.hidden && b.state !== "track_locked" && b.progress.total > 1 && b.progress.current === b.progress.total - 1 && b.badge.ctaTemplateIds.length)
    .forEach((b) => {
      almostIds.add(b.id);
      nudges.push({
        id: `almost_${b.id}`, type: "almost",
        headline: `One more journey to unlock ${b.badge.name}.`,
        valueLine: b.badge.valueLine, ctaTemplateId: b.badge.ctaTemplateIds[0], badgesEarned: [b.id],
        priorityScore: F.almost,
      });
    });

  // 5b. endgame: capstones / tiers already in progress on Fastrr tracks (one per track, closest first)
  const endgameTracksUsed = new Set(nudges.filter((n) => n.type === "almost").map((n) => badges.find((b) => `almost_${b.id}` === n.id)?.badge.track));
  badges
    .filter((b) => b.state === "in_progress" && !almostIds.has(b.id) && W.endgameTracks.includes(b.badge.track) && b.badge.ctaTemplateIds.length && (b.badge.capstone || b.badge.tier))
    .sort((a, b) => b.progress.current / b.progress.total - a.progress.current / a.progress.total)
    .filter((b) => (endgameTracksUsed.has(b.badge.track) ? false : (endgameTracksUsed.add(b.badge.track), true)))
    .forEach((b) => nudges.push({
      id: `endgame_${b.id}`, type: "endgame",
      headline: `${b.progress.current} of ${b.progress.total} towards ${b.badge.name}.`,
      valueLine: b.badge.valueLine, ctaTemplateId: b.badge.ctaTemplateIds[0], badgesEarned: [b.id],
      priorityScore: F.endgame + 100 * (b.progress.current / b.progress.total),
    }));

  // 6. channels not yet tried
  ["rcs", "ai_calling"].forEach((ch) => {
    const b = badges.find((x) => x.id === `ch_${ch}`);
    if (b && !b.earned) {
      nudges.push({
        id: `channel_${ch}`, type: "channel",
        headline: `You haven't tried ${CHANNELS[ch]} yet.`,
        valueLine: b.badge.valueLine, ctaTemplateId: b.badge.ctaTemplateIds[0], badgesEarned: [b.id],
        priorityScore: F.channel,
      });
    }
  });

  const snoozed = state.snoozedNudges || {};
  const shown = state.nudgeShownCounts || {};
  const active = nudges.filter((n) => !(snoozed[n.id] && new Date(snoozed[n.id]).getTime() > now));
  active.sort((a, b) => b.priorityScore - a.priorityScore);
  // A nudge shown as primary 3+ times drops behind the others.
  const fresh = active.filter((n) => (shown[n.id] || 0) < W.maxPrimaryShows);
  const stale = active.filter((n) => (shown[n.id] || 0) >= W.maxPrimaryShows);
  return [...fresh, ...stale].slice(0, W.maxNudges);
}

// ─── celebrations ─────────────────────────────────────────────────
export function diffNewlyEarned(prevIds, badgeStates) {
  const prev = new Set(prevIds || []);
  return badgeStates.filter((b) => b.earned && !prev.has(b.id)).map((b) => b.badge);
}

// Closest locked/in-progress badge to unlock (for the shelf preview).
export function closestToUnlock(badgeStates) {
  return badgeStates
    .filter((b) => (b.state === "in_progress" || b.state === "locked") && !b.badge.hidden && b.badge.ctaTemplateIds.length)
    .sort((a, b) => (b.progress.current / b.progress.total) - (a.progress.current / a.progress.total) || (a.progress.total - a.progress.current) - (b.progress.total - b.progress.current))[0] || null;
}
