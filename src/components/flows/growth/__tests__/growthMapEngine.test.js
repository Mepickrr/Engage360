import {
  evaluateBadges, getCoverage, getLevel, getNextBestNudges, diffNewlyEarned, badgesEarnedBy,
} from "../growthMapEngine";
import { PERSONAS } from "../mockPersonas";
import { FLOW_TEMPLATES } from "@/components/flows/templateLibrary/flowTemplates";
import { STAGE_NUDGES } from "../growthMap.config";

const NOW = new Date("2026-12-07T10:00:00Z").getTime();
const byId = (badges) => Object.fromEntries(badges.map((b) => [b.id, b]));
const nudges = (state) => getNextBestNudges(state, { now: NOW, templates: FLOW_TEMPLATES });
const live = (x) => ({ id: "x", name: "X", status: "live", sendsCount: 10, channels: ["whatsapp"], audienceSources: ["known"], identifiedEntrants: 0, signalsFilters: [], attributedOrders: 0, attributedRevenue: 0, ...x });
const state = (journeys, extra = {}) => ({ storeName: "S", journeys, opportunities: {}, flags: {}, ...extra });

describe("personas (§9)", () => {
  test("new seller: empty map, Identify track locked, primary nudge = abandoned checkout", () => {
    const s = PERSONAS.new_seller.state;
    const b = byId(evaluateBadges(s, NOW));
    expect(Object.values(b).filter((x) => x.earned)).toHaveLength(0);
    expect(b.id_unmasked.state).toBe("track_locked");
    expect(getCoverage(s).stagesLive).toBe(0);
    const [primary] = nudges(s);
    expect(primary.id).toBe("stage_consider");
    expect(primary.ctaTemplateId).toBe(STAGE_NUDGES.consider.templateId);
    expect(primary.headline).toContain("312 abandoned checkouts");
  });

  test("typical seller: 2/5 stages, primary nudge = Identify upgrade", () => {
    const s = PERSONAS.typical_seller.state;
    const c = getCoverage(s);
    expect([c.stagesLive, c.stagesTotal]).toEqual([2, 5]);
    expect(nudges(s)[0].type).toBe("identify");
  });

  test("advanced, no Fastrr: Full-Funnel Pro earned; Identify + Signals nudges lead", () => {
    const s = PERSONAS.advanced_no_fastrr.state;
    expect(byId(evaluateBadges(s, NOW)).lc_full_funnel.state).toBe("earned");
    expect(nudges(s).slice(0, 2).map((n) => n.type)).toEqual(["identify", "signals"]);
  });

  test("power seller: paused badge dims, endgame nudges (Signal Native, Fastrr Stack ×3, RCS)", () => {
    const s = PERSONAS.power_seller.state;
    const b = byId(evaluateBadges(s, NOW));
    expect(b.lc_retain.state).toBe("paused");
    expect(b.id_pro.state).toBe("earned");
    expect(b.fx_stack.state).toBe("earned");
    expect(b.sg_strategist.state).toBe("earned");
    expect(nudges(s).map((n) => n.id)).toEqual(["endgame_sg_native", "endgame_fx_stack_t2", "channel_rcs"]);
  });
});

describe("guardrails (§10)", () => {
  test("drafts and 0-send live journeys never earn", () => {
    const b = byId(evaluateBadges(state([
      live({ id: "d", trigger: "abandoned_cart", status: "draft" }),
      live({ id: "z", trigger: "order_placed", sendsCount: 0 }),
    ]), NOW));
    expect(b.lc_consider.earned).toBe(false);
    expect(b.lc_convert.earned).toBe(false);
  });

  test("Identify needs identified entrants; Signals needs a narrowing filter", () => {
    const b = byId(evaluateBadges(state([
      live({ id: "a", trigger: "website_visit", audienceSources: ["identified"], identifiedEntrants: 0 }),
      live({ id: "b", trigger: "abandoned_cart", signalsFilters: [{ attribute: "rto_risk", audienceBefore: 100, audienceAfter: 100 }] }),
    ]), NOW));
    expect(b.id_unmasked.earned).toBe(false);
    expect(b.sg_spark.earned).toBe(false);
  });

  test("paused dims but never revokes; deleted journey keeps the badge via history", () => {
    const paused = byId(evaluateBadges(state([live({ id: "p", trigger: "order_shipped", status: "paused" })]), NOW));
    expect(paused.lc_fulfil.state).toBe("paused");
    expect(paused.lc_fulfil.earned).toBe(true);
    const deleted = byId(evaluateBadges(state([], { earnedHistory: ["lc_fulfil"] }), NOW));
    expect(deleted.lc_fulfil.state).toBe("earned");
    expect(deleted.lc_fulfil.journeyIds).toEqual([]);
  });

  test("n/a Identify cells for stages without anonymous shoppers", () => {
    const g = getCoverage(state([])).grid;
    expect(g.find((x) => x.stage.id === "convert").identify.status).toBe("na");
    expect(g.find((x) => x.stage.id === "fulfil").identify.status).toBe("na");
    expect(g.find((x) => x.stage.id === "discover").identify.status).toBe("empty");
  });

  test("nudges only show numbers that exist in opportunities", () => {
    Object.values(PERSONAS).forEach(({ state: s }) => {
      const allowed = new Set(Object.values(s.opportunities).map((n) => new Intl.NumberFormat("en-IN").format(n)));
      nudges(s).forEach((n) => {
        (n.headline.match(/\d[\d,]*/g) || []).forEach((num) => {
          // "1 of 3"-style progress counts are badge progress, not opportunity figures
          if (n.type === "endgame" || n.type === "almost") return;
          expect(allowed.has(num)).toBe(true);
        });
      });
    });
  });

  test("no data → fallback copy without numbers", () => {
    const [n] = nudges(state([]));
    expect(n.headline).not.toMatch(/\d/);
  });

  test("snoozed nudges are hidden until the snooze ends", () => {
    const s = { ...PERSONAS.new_seller.state, snoozedNudges: { stage_consider: "2026-12-10T00:00:00Z" } };
    expect(nudges(s)[0].id).not.toBe("stage_consider");
  });

  test("never nudges toward a journey that is already live", () => {
    const s = PERSONAS.typical_seller.state;
    expect(nudges(s).some((n) => n.id === "stage_consider" || n.id === "stage_convert")).toBe(false);
  });

  test("all flag combinations evaluate without errors", () => {
    const keys = ["IDENTIFY_ENABLED_FOR_SELLER", "RETAIN_STAGE_ENABLED", "CHECKOUT_HAS_ANON", "PEER_BENCHMARK_ENABLED"];
    for (let mask = 0; mask < 16; mask++) {
      const flags = Object.fromEntries(keys.map((k, i) => [k, Boolean(mask & (1 << i))]));
      Object.values(PERSONAS).forEach(({ state: s }) => {
        const st = { ...s, flags };
        expect(() => { evaluateBadges(st, NOW); getCoverage(st); nudges(st); }).not.toThrow();
        expect(getCoverage(st).stagesTotal).toBe(flags.RETAIN_STAGE_ENABLED ? 5 : 4);
      });
    }
  });
});

describe("helpers", () => {
  test("level: Growth Elite needs Full-Funnel Pro + Full Fastrr Stack", () => {
    const fake = (ids) => ids.map((id) => ({ id, earned: true }));
    expect(getLevel(fake([])).label).toBe("Starter");
    expect(getLevel(fake(["a", "b", "c"])).label).toBe("Builder");
    expect(getLevel(fake(Array.from({ length: 13 }, (_, i) => `x${i}`))).label).toBe("Growth Pro");
    expect(getLevel(fake([...Array.from({ length: 11 }, (_, i) => `x${i}`), "lc_full_funnel", "fx_stack"])).label).toBe("Growth Elite");
  });

  test("diffNewlyEarned returns only badges not seen before", () => {
    const b = evaluateBadges(PERSONAS.typical_seller.state, NOW);
    const earned = b.filter((x) => x.earned).map((x) => x.id);
    expect(diffNewlyEarned(earned.slice(1), b).map((x) => x.id)).toEqual([earned[0]]);
  });

  test("a template's earned badges come from simulating its journey", () => {
    const tpl = FLOW_TEMPLATES.find((t) => t.id === "t-checkout-identify");
    const ids = badgesEarnedBy(PERSONAS.typical_seller.state, tpl.journey, NOW).map((b) => b.id);
    expect(ids).toEqual(expect.arrayContaining(["id_unmasked", "sg_spark", "fx_stack"]));
  });
});
