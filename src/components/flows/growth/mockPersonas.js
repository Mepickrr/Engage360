// Mock seller data for the Growth Map until real journey/opportunity APIs exist.
// Four personas from the brief, switchable in the dev-only persona picker.

const j = (x) => ({
  status: "live", sendsCount: 1000, liveSince: "2026-09-01", channels: ["whatsapp"],
  audienceSources: ["known"], identifiedEntrants: 0, signalsFilters: [],
  attributedOrders: 0, attributedRevenue: 0, ...x,
});

const base = {
  flags: { IDENTIFY_ENABLED_FOR_SELLER: true, RETAIN_STAGE_ENABLED: true, CHECKOUT_HAS_ANON: false, PEER_BENCHMARK_ENABLED: false },
  earnedHistory: [],
  stats: { cartRecoveryStreakDays: 0, identifiedOrders: 0 },
};

export const PERSONAS = {
  new_seller: {
    label: "New seller",
    state: {
      ...base,
      storeName: "Kesar & Co.",
      flags: { ...base.flags, IDENTIFY_ENABLED_FOR_SELLER: false },
      journeys: [
        j({ id: "n1", name: "Cart reminder (draft)", trigger: "abandoned_cart", stage: "consider", status: "draft", sendsCount: 0 }),
      ],
      opportunities: { anonVisitors7d: 2340, productViewers7d: 960, abandonedCarts7d: 410, abandonedCheckouts7d: 312, ordersPlaced7d: 180, delivered7d: 150 },
    },
  },
  typical_seller: {
    label: "Typical seller",
    state: {
      ...base,
      storeName: "Avimee Herbal",
      journeys: [
        j({ id: "t1", name: "Cart Recovery", trigger: "abandoned_cart", stage: "consider", sendsCount: 4120, channels: ["whatsapp", "sms"], attributedOrders: 64, attributedRevenue: 58400 }),
        j({ id: "t2", name: "Order Confirmation", trigger: "order_placed", stage: "convert", sendsCount: 2890, channels: ["whatsapp"], attributedOrders: 0 }),
      ],
      opportunities: { anonVisitors7d: 2340, productViewers7d: 1500, abandonedCarts7d: 520, abandonedCheckouts7d: 0, ordersPlaced7d: 410, delivered7d: 820 },
    },
  },
  advanced_no_fastrr: {
    label: "Advanced, no Fastrr",
    state: {
      ...base,
      storeName: "Urban Threads",
      journeys: [
        j({ id: "a1", name: "Browse Abandonment", trigger: "product_view", stage: "discover", sendsCount: 6100, channels: ["whatsapp", "email"] }),
        j({ id: "a2", name: "Cart Recovery", trigger: "abandoned_cart", stage: "consider", sendsCount: 9800, channels: ["whatsapp", "email", "sms"], attributedOrders: 310, attributedRevenue: 412000 }),
        j({ id: "a3", name: "COD Verification", trigger: "order_placed", stage: "convert", sendsCount: 5200, channels: ["whatsapp"] }),
        j({ id: "a4", name: "Shipping Updates", trigger: "order_shipped", stage: "fulfil", sendsCount: 7400, channels: ["sms", "whatsapp"] }),
        j({ id: "a5", name: "Win-back 30 days", trigger: "win_back", stage: "retain", sendsCount: 2100, channels: ["email"], attributedOrders: 22, attributedRevenue: 30100, liveSince: "2026-10-20" }),
      ],
      opportunities: { anonVisitors7d: 5200, productViewers7d: 3800, abandonedCarts7d: 1400, abandonedCheckouts7d: 380, ordersPlaced7d: 1250, delivered7d: 1100 },
    },
  },
  power_seller: {
    label: "Power seller",
    state: {
      ...base,
      storeName: "Bloom Beauty",
      earnedHistory: ["oc_first_win"],
      stats: { cartRecoveryStreakDays: 9, identifiedOrders: 140 },
      journeys: [
        j({ id: "p1", name: "Visitor Catcher", trigger: "website_visit", stage: "discover", sendsCount: 8200, audienceSources: ["identified"], identifiedEntrants: 3400, channels: ["whatsapp", "sms"],
          signalsFilters: [{ attribute: "network_purchase_frequency", audienceBefore: 8200, audienceAfter: 3100 }], attributedOrders: 120, attributedRevenue: 168000, liveSince: "2026-07-01" }),
        j({ id: "p2", name: "Browse Recovery", trigger: "product_view", stage: "discover", sendsCount: 5100, audienceSources: ["known", "identified"], identifiedEntrants: 1900, channels: ["whatsapp", "email"],
          attributedOrders: 85, attributedRevenue: 97000, liveSince: "2026-07-15" }),
        j({ id: "p3", name: "Cart Recovery", trigger: "abandoned_cart", stage: "consider", sendsCount: 14200, audienceSources: ["known", "identified"], identifiedEntrants: 900, channels: ["whatsapp", "email", "sms"],
          attributedOrders: 410, attributedRevenue: 520000, liveSince: "2026-06-01" }),
        j({ id: "p4", name: "COD Verification", trigger: "order_placed", stage: "convert", sendsCount: 9300, channels: ["whatsapp", "ai_calling"],
          signalsFilters: [{ attribute: "rto_risk", audienceBefore: 9300, audienceAfter: 2400 }], attributedOrders: 0, liveSince: "2026-08-10" }),
        j({ id: "p5", name: "Delivery Updates", trigger: "order_shipped", stage: "fulfil", sendsCount: 11000, channels: ["sms", "whatsapp"], liveSince: "2026-08-10",
          signalsFilters: [{ attribute: "category_affinity", audienceBefore: 11000, audienceAfter: 4200 }] }),
        j({ id: "p6", name: "Review Request", trigger: "review_request", stage: "retain", status: "paused", sendsCount: 3200, channels: ["email"], attributedOrders: 0, liveSince: "2026-09-01" }),
      ],
      opportunities: { anonVisitors7d: 6400, productViewers7d: 4200, abandonedCarts7d: 1900, abandonedCheckouts7d: 520, ordersPlaced7d: 1600, delivered7d: 1450 },
    },
  },
};

export const DEFAULT_PERSONA = "typical_seller";
