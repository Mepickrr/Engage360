// Growth Map: every rule, threshold and line of copy lives here so product can
// change them without touching UI or the evaluator (growthMapEngine.js).
// Shared by /flows/create and /flows-v2/create.

// ─── lifecycle ────────────────────────────────────────────────────
export const STAGES = [
  { id: "discover", label: "Discover", triggers: ["website_visit", "product_view"] },
  { id: "consider", label: "Consider", triggers: ["abandoned_cart", "abandoned_checkout"] },
  { id: "convert", label: "Convert", triggers: ["order_placed"] },
  { id: "fulfil", label: "Fulfil", triggers: ["order_shipped", "out_for_delivery", "order_delivered"] },
  { id: "retain", label: "Retain", triggers: ["review_request", "reorder", "win_back"], featureFlag: "RETAIN_STAGE_ENABLED" },
];

export const TRIGGER_LABELS = {
  website_visit: "Website visit",
  product_view: "Product view",
  abandoned_cart: "Abandoned cart",
  abandoned_checkout: "Abandoned checkout",
  order_placed: "Order placed",
  order_shipped: "Order shipped",
  out_for_delivery: "Out for delivery",
  order_delivered: "Order delivered",
  review_request: "Review request",
  reorder: "Reorder",
  win_back: "Win-back",
};

// Where anonymous shoppers exist, so Fastrr Identify can apply.
export const IDENTIFY_TRIGGERS = ["website_visit", "product_view", "abandoned_cart"];
export const IDENTIFY_CHECKOUT_TRIGGER = "abandoned_checkout"; // only when CHECKOUT_HAS_ANON

// Placeholder attribute keys; replace with the real Signals catalogue.
export const SIGNALS_ATTRIBUTES = [
  { id: "network_purchase_frequency", label: "Network purchase frequency" },
  { id: "rto_risk", label: "RTO risk" },
  { id: "cod_propensity", label: "COD propensity" },
  { id: "category_affinity", label: "Category affinity" },
  { id: "network_recency", label: "Network recency" },
];

export const SIGNALS_STAGE_USE_CASES = {
  discover: "Target visitors with a high network purchase frequency.",
  consider: "Prioritise carts from shoppers with a strong category affinity.",
  convert: "Run COD verification only for high RTO-risk shoppers.",
  fulfil: "Send extra delivery reassurance to first-time network buyers.",
  retain: "Win back shoppers who are still active on the network.",
};

export const CHANNELS = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  email: "Email",
  rcs: "RCS",
  ai_calling: "AI Calling",
};

export const DEFAULT_FLAGS = {
  IDENTIFY_ENABLED_FOR_SELLER: true,
  RETAIN_STAGE_ENABLED: true,
  CHECKOUT_HAS_ANON: false,
  PEER_BENCHMARK_ENABLED: false,
};

// ─── tracks ───────────────────────────────────────────────────────
// shape drives the SVG badge so tracks are distinguishable without colour.
export const TRACKS = [
  { id: "lifecycle", label: "Lifecycle coverage", color: "#7C5CFC", shape: "hexagon", glyph: "lifecycle" },
  { id: "identify", label: "Fastrr Identify", prefix: "🔍", color: "#0D9488", shape: "circle", glyph: "identify", featureFlag: "IDENTIFY_ENABLED_FOR_SELLER",
    framing: "Powered by the Shiprocket network" },
  { id: "signals", label: "Fastrr Signals", prefix: "⚡", color: "#D97706", shape: "diamond", glyph: "signals",
    framing: "Powered by the Shiprocket network" },
  { id: "flagship", label: "Full Fastrr Stack", color: "#7C5CFC", colorTo: "#D97706", shape: "shield", glyph: "flagship" },
  { id: "channel", label: "Channel mastery", color: "#2563EB", shape: "rounded", glyph: "channel" },
  { id: "outcome", label: "Outcomes", color: "#16A34A", shape: "octagon", glyph: "outcome" },
];

// ─── badges ───────────────────────────────────────────────────────
// unlockRule.type is implemented in growthMapEngine.js (RULES).
// ctaTemplateIds point at templates in templateLibrary/flowTemplates.js.
export const BADGES = [
  // A. Lifecycle
  { id: "lc_discover", track: "lifecycle", name: "Top-of-Funnel Hunter", shortDescription: "A live journey in Discover", valueLine: "Bring browsers back before they forget you.", unlockRule: { type: "stage_covered", stage: "discover" }, ctaTemplateIds: ["t-browse", "t-visitor-identify"] },
  { id: "lc_consider", track: "lifecycle", name: "Cart Rescuer", shortDescription: "A live journey in Consider", valueLine: "Recover orders that were one click away.", unlockRule: { type: "stage_covered", stage: "consider" }, ctaTemplateIds: ["t-checkout", "t-cart-multi"] },
  { id: "lc_convert", track: "lifecycle", name: "Order Assurer", shortDescription: "A live journey in Convert", valueLine: "Confirm orders and cut fake COD before it ships.", unlockRule: { type: "stage_covered", stage: "convert" }, ctaTemplateIds: ["t-order-confirm", "t-cod"] },
  { id: "lc_fulfil", track: "lifecycle", name: "Delivery Concierge", shortDescription: "A live journey in Fulfil", valueLine: "Keep buyers informed and cut \"where's my order?\" calls.", unlockRule: { type: "stage_covered", stage: "fulfil" }, ctaTemplateIds: ["t-shipped", "t-delivered"] },
  { id: "lc_retain", track: "lifecycle", name: "Loyalty Builder", shortDescription: "A live journey in Retain", valueLine: "Turn one-time buyers into repeat customers.", unlockRule: { type: "stage_covered", stage: "retain" }, ctaTemplateIds: ["t-winback-30", "t-review"], featureFlag: "RETAIN_STAGE_ENABLED" },
  { id: "lc_full_funnel", track: "lifecycle", name: "Full-Funnel Pro", capstone: true, shortDescription: "Live journeys in every stage", valueLine: "Your store follows every shopper, from first visit to repeat order.", unlockRule: { type: "all_stages_covered" }, ctaTemplateIds: [] },

  // B. Fastrr Identify
  { id: "id_unmasked", track: "identify", name: "Unmasked", shortDescription: "First journey on Fastrr-identified shoppers", valueLine: "Start reaching shoppers who never logged in.", unlockRule: { type: "identify_any" }, ctaTemplateIds: ["t-visitor-identify"] },
  { id: "id_visitor", track: "identify", name: "Visitor Catcher", shortDescription: "Website-visit journey with identified shoppers", valueLine: "Follow up with visitors who left without a trace.", unlockRule: { type: "identify_triggers", triggers: ["website_visit"] }, ctaTemplateIds: ["t-visitor-identify"] },
  { id: "id_browse", track: "identify", name: "Browse Recovery", shortDescription: "Product-view journey with identified shoppers", valueLine: "Remind anonymous browsers about products they viewed.", unlockRule: { type: "identify_triggers", triggers: ["product_view"] }, ctaTemplateIds: ["t-browse"] },
  { id: "id_anon_cart", track: "identify", name: "Anonymous Cart Rescue", shortDescription: "Cart journey with identified shoppers", valueLine: "Recover carts from shoppers you couldn't reach before.", unlockRule: { type: "identify_triggers", triggers: ["abandoned_cart"], includeCheckoutIfAnon: true }, ctaTemplateIds: ["t-cart-multi", "t-checkout-identify"] },
  { id: "id_pro", track: "identify", name: "Identify Pro", capstone: true, shortDescription: "Identified shoppers in every applicable journey", valueLine: "Every anonymous shopper on your site is now reachable.", unlockRule: { type: "identify_all_applicable" }, ctaTemplateIds: ["t-visitor-identify", "t-browse"] },
  { id: "id_reach_t1", track: "identify", name: "Reach 1K", tier: 1, shortDescription: "1,000 identified shoppers reached", valueLine: "Shoppers you've reached only because of Fastrr Identify.", unlockRule: { type: "identify_reach", threshold: 1000 }, ctaTemplateIds: [] },
  { id: "id_reach_t2", track: "identify", name: "Reach 10K", tier: 2, shortDescription: "10,000 identified shoppers reached", valueLine: "Shoppers you've reached only because of Fastrr Identify.", unlockRule: { type: "identify_reach", threshold: 10000 }, ctaTemplateIds: [] },
  { id: "id_reach_t3", track: "identify", name: "Reach 50K", tier: 3, shortDescription: "50,000 identified shoppers reached", valueLine: "Shoppers you've reached only because of Fastrr Identify.", unlockRule: { type: "identify_reach", threshold: 50000 }, ctaTemplateIds: [] },

  // C. Fastrr Signals
  { id: "sg_spark", track: "signals", name: "Signal Spark", shortDescription: "First journey with a Signals filter", valueLine: "Target with Shiprocket network data, not guesswork.", unlockRule: { type: "signals_any" }, ctaTemplateIds: ["t-cart-signals"] },
  { id: "sg_strategist", track: "signals", name: "Signal Strategist", shortDescription: "Signals in 3 lifecycle stages", valueLine: "Sharper targeting across your funnel.", unlockRule: { type: "signals_stages", min: 3 }, ctaTemplateIds: ["t-cart-signals", "t-cod"] },
  { id: "sg_dual_lens", track: "signals", name: "Dual Lens", shortDescription: "Signals on known and identified shoppers", valueLine: "Precision targeting on every shopper you reach.", unlockRule: { type: "signals_dual_lens" }, ctaTemplateIds: ["t-checkout-identify", "t-cart-signals"] },
  { id: "sg_stack", track: "signals", name: "Signal Stack", shortDescription: "3 different Signals attributes in use", valueLine: "Layer insights for your most precise audiences.", unlockRule: { type: "signals_attributes", min: 3 }, ctaTemplateIds: ["t-cart-signals"] },
  { id: "sg_native", track: "signals", name: "Signal Native", capstone: true, shortDescription: "Signals in every lifecycle stage", valueLine: "Every journey is powered by network intelligence.", unlockRule: { type: "signals_all_stages" }, ctaTemplateIds: ["t-cod", "t-cart-signals"] },

  // D. Flagship
  { id: "fx_stack", track: "flagship", name: "Full Fastrr Stack", capstone: true, flagship: true, shortDescription: "Identified shoppers + a Signals filter in one journey", valueLine: "Find anonymous shoppers and target the right ones, powered by Shiprocket.", unlockRule: { type: "fastrr_stack", count: 1 }, ctaTemplateIds: ["t-checkout-identify"] },
  { id: "fx_stack_t2", track: "flagship", name: "Full Fastrr Stack ×3", tier: 2, shortDescription: "3 Full Fastrr Stack journeys", valueLine: "Your highest-intent audiences, found and filtered.", unlockRule: { type: "fastrr_stack", count: 3 }, ctaTemplateIds: ["t-checkout-identify"] },
  { id: "fx_stack_t3", track: "flagship", name: "Full Fastrr Stack ×5", tier: 3, shortDescription: "5 Full Fastrr Stack journeys", valueLine: "Network intelligence across your whole funnel.", unlockRule: { type: "fastrr_stack", count: 5 }, ctaTemplateIds: ["t-checkout-identify"] },

  // E. Channels
  { id: "ch_whatsapp", track: "channel", name: "WhatsApp Pro", shortDescription: "A live WhatsApp journey", valueLine: "Reach shoppers where they read every message.", unlockRule: { type: "channel", channel: "whatsapp" }, ctaTemplateIds: ["t-cart-single"] },
  { id: "ch_sms", track: "channel", name: "SMS Pro", shortDescription: "A live SMS journey", valueLine: "A reliable fallback that reaches every phone.", unlockRule: { type: "channel", channel: "sms" }, ctaTemplateIds: ["t-shipped"] },
  { id: "ch_email", track: "channel", name: "Email Pro", shortDescription: "A live email journey", valueLine: "Room for rich product stories at low cost.", unlockRule: { type: "channel", channel: "email" }, ctaTemplateIds: ["t-checkout"] },
  { id: "ch_rcs", track: "channel", name: "RCS Pro", shortDescription: "A live RCS journey", valueLine: "Rich, branded messages with carousels and buttons.", unlockRule: { type: "channel", channel: "rcs" }, ctaTemplateIds: ["t-price-drop", "t-delivered"] },
  { id: "ch_ai_calling", track: "channel", name: "AI Calling Pro", shortDescription: "A live AI Calling journey", valueLine: "Confirm high-value COD orders with a voice call.", unlockRule: { type: "channel", channel: "ai_calling" }, ctaTemplateIds: ["t-cod"] },
  { id: "ch_omni", track: "channel", name: "Omnichannel", capstone: true, shortDescription: "One journey on 3+ channels", valueLine: "Each shopper hears from you on the channel they prefer.", unlockRule: { type: "omnichannel", min: 3 }, ctaTemplateIds: ["t-cart-multi"] },

  // F. Outcomes + hidden
  { id: "oc_first_win", track: "outcome", name: "First Win", shortDescription: "First order from a journey", valueLine: "Your journeys are now earning revenue.", unlockRule: { type: "orders", threshold: 1 }, ctaTemplateIds: [] },
  { id: "oc_orders_t1", track: "outcome", name: "100 Orders Recovered", tier: 1, shortDescription: "100 orders from journeys", valueLine: "Orders you'd have lost without automation.", unlockRule: { type: "orders", threshold: 100 }, ctaTemplateIds: [] },
  { id: "oc_orders_t2", track: "outcome", name: "1,000 Orders Recovered", tier: 2, shortDescription: "1,000 orders from journeys", valueLine: "Orders you'd have lost without automation.", unlockRule: { type: "orders", threshold: 1000 }, ctaTemplateIds: [] },
  { id: "oc_orders_t3", track: "outcome", name: "10,000 Orders Recovered", tier: 3, shortDescription: "10,000 orders from journeys", valueLine: "Orders you'd have lost without automation.", unlockRule: { type: "orders", threshold: 10000 }, ctaTemplateIds: [] },
  { id: "oc_revenue_t1", track: "outcome", name: "₹1L Driven", tier: 1, shortDescription: "₹1 lakh revenue from journeys", valueLine: "Revenue your journeys brought in.", unlockRule: { type: "revenue", threshold: 100000 }, ctaTemplateIds: [] },
  { id: "oc_revenue_t2", track: "outcome", name: "₹10L Driven", tier: 2, shortDescription: "₹10 lakh revenue from journeys", valueLine: "Revenue your journeys brought in.", unlockRule: { type: "revenue", threshold: 1000000 }, ctaTemplateIds: [] },
  { id: "oc_revenue_t3", track: "outcome", name: "₹1Cr Driven", tier: 3, shortDescription: "₹1 crore revenue from journeys", valueLine: "Revenue your journeys brought in.", unlockRule: { type: "revenue", threshold: 10000000 }, ctaTemplateIds: [] },
  { id: "oc_always_on_t1", track: "outcome", name: "Always-On 30", tier: 1, shortDescription: "A journey live for 30 days", valueLine: "Your store keeps selling while you sleep.", unlockRule: { type: "always_on", days: 30 }, ctaTemplateIds: [] },
  { id: "oc_always_on_t2", track: "outcome", name: "Always-On 90", tier: 2, shortDescription: "A journey live for 90 days", valueLine: "Your store keeps selling while you sleep.", unlockRule: { type: "always_on", days: 90 }, ctaTemplateIds: [] },
  { id: "oc_always_on_t3", track: "outcome", name: "Always-On 180", tier: 3, shortDescription: "A journey live for 180 days", valueLine: "Your store keeps selling while you sleep.", unlockRule: { type: "always_on", days: 180 }, ctaTemplateIds: [] },
  { id: "hd_comeback", track: "outcome", name: "Comeback Kid", hidden: true, shortDescription: "First order from a win-back journey", valueLine: "A lapsed customer came back because of you.", unlockRule: { type: "winback_order" }, ctaTemplateIds: [] },
  { id: "hd_rescue_streak", track: "outcome", name: "Rescue Streak", hidden: true, shortDescription: "Cart recoveries 7 days in a row", valueLine: "Your cart recovery works every single day.", unlockRule: { type: "rescue_streak", days: 7 }, ctaTemplateIds: [] },
  { id: "hd_first_identified_order", track: "outcome", name: "Found & Converted", hidden: true, shortDescription: "First order from a Fastrr-identified shopper", valueLine: "A shopper you couldn't reach before just bought.", unlockRule: { type: "identified_order" }, ctaTemplateIds: [] },
].map((b) => ({ tier: null, hidden: false, capstone: false, reward: null, ...b }));

// ─── store level (a label, never points) ──────────────────────────
export const LEVELS = [
  { id: "starter", label: "Starter", minEarned: 0 },
  { id: "builder", label: "Builder", minEarned: 3 },
  { id: "growth_pro", label: "Growth Pro", minEarned: 8 },
  { id: "growth_elite", label: "Growth Elite", minEarned: 12, requires: ["lc_full_funnel", "fx_stack"] },
];

// ─── nudge engine ─────────────────────────────────────────────────
// Score = weight × real opportunity volume (from state.opportunities), so the
// biggest real gap wins. Types without a volume use a fixed score.
export const NUDGE_CONFIG = {
  stageWeights: { consider: 5, convert: 4, fulfil: 3, discover: 2, retain: 1 },
  stageFallbackVolume: 50, // used when the stage has no opportunity metric / data
  firstWinBoost: 100000, // no qualifying journeys yet → a stage nudge always leads (quick first win)
  identifyUpgradeWeight: 1.5, // × anonVisitors7d
  identifyEnableWeight: 1, // × anonVisitors7d
  fixedScores: { almost: 320, signals: 300, fastrr_stack: 280, endgame: 250, channel: 50 },
  endgameTracks: ["signals", "flagship", "identify"],
  identifyAnonThreshold: 500,
  snoozeDays: 7,
  maxPrimaryShows: 3,
  maxNudges: 3,
};

// Default template + copy per uncovered stage. {n} is replaced with a real count.
export const STAGE_NUDGES = {
  consider: {
    templateId: "t-checkout",
    metric: "abandonedCheckouts7d",
    volumeMetrics: ["abandonedCheckouts7d", "abandonedCarts7d"], // stage covers both triggers
    headline: "{n} abandoned checkouts last week got no follow-up.",
    fallback: "Shoppers who leave at checkout get no follow-up yet.",
    valueLine: "A 3-step WhatsApp + email reminder recovers orders that were one click away.",
  },
  convert: {
    templateId: "t-order-confirm",
    metric: "ordersPlaced7d",
    headline: "{n} orders last week went out without a confirmation.",
    fallback: "New orders go out without a confirmation message.",
    valueLine: "Confirm orders instantly and verify COD before it ships.",
  },
  fulfil: {
    templateId: "t-shipped",
    metric: "delivered7d",
    headline: "{n} deliveries last week had no shipping updates.",
    fallback: "Buyers don't get shipping updates yet.",
    valueLine: "Proactive updates cut \"where's my order?\" calls.",
  },
  discover: {
    templateId: "t-browse",
    metric: "productViewers7d",
    headline: "{n} shoppers viewed products last week and left.",
    fallback: "Shoppers who browse and leave get no reminder.",
    valueLine: "Bring browsers back while the product is still on their mind.",
  },
  retain: {
    templateId: "t-winback-30",
    metric: null,
    headline: "",
    fallback: "One-time buyers aren't being invited back.",
    valueLine: "Win-back and review journeys turn buyers into regulars.",
  },
};

export const COPY = {
  stripTitle: "Your Growth Map",
  stripFraming: "Build your store's growth engine",
  viewFullMap: "View full Growth Map",
  identifyLockedCta: "Enable Fastrr Identify",
  notApplicable: "Not applicable: shoppers are known at this stage",
  pausedTooltip: "Your journey is paused. Resume to keep this active.",
  hiddenHint: "Keep your journeys running to discover this",
  networkStat: "{{NETWORK_STAT}}", // placeholder: never invent network numbers
};
