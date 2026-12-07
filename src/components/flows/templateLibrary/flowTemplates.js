// Predefined flow templates for /flows/create and /flows-v2/create (shared).
// `tag` drives the filter chips, `journey` describes the journey the template
// creates (used by the Growth Map to work out which badges it earns), and
// `steps` drives the Preview modal.

export const TEMPLATE_TAGS = [
  { id: "abandoned_cart", label: "Abandoned Cart" },
  { id: "abandoned_checkout", label: "Abandoned Checkout" },
  { id: "product_recovery", label: "Product Recovery" },
  { id: "order_status", label: "Order Statuses" },
];

export const CHANNEL_FILTERS = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "sms", label: "SMS" },
  { id: "email", label: "Email" },
  { id: "rcs", label: "RCS" },
];

const t = (x) => ({ tag: null, journey: null, steps: [], ...x, channels: x.journey?.channels || x.channels || [] });

export const FLOW_TEMPLATES = [
  // ── Abandoned cart ───────────────────────────────────────────
  t({
    id: "t-cart-single", icon: "🛒", tag: "abandoned_cart", category: "Engagement",
    name: "Abandoned Cart Reminder — Single Channel",
    desc: "77% of shoppers abandon their cart. Nudge them back with a timely WhatsApp reminder.",
    journey: { trigger: "abandoned_cart", stage: "consider", channels: ["whatsapp"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Cart abandoned" },
      { kind: "wait", label: "Wait 30 minutes" },
      { kind: "message", channel: "whatsapp", label: "Reminder with cart items and checkout link" },
      { kind: "exit", label: "Exit when order is placed" },
    ],
  }),
  t({
    id: "t-cart-multi", icon: "🛒", tag: "abandoned_cart", category: "Engagement",
    name: "Abandoned Cart Reminder — Multi Channel",
    desc: "About 12% of daily revenue sits in carts. Follow up across WhatsApp, email and SMS.",
    journey: { trigger: "abandoned_cart", stage: "consider", channels: ["whatsapp", "email", "sms"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Cart abandoned" },
      { kind: "wait", label: "Wait 30 minutes" },
      { kind: "message", channel: "whatsapp", label: "Cart reminder" },
      { kind: "wait", label: "Wait 6 hours" },
      { kind: "message", channel: "email", label: "Cart items with product images" },
      { kind: "wait", label: "Wait 24 hours" },
      { kind: "message", channel: "sms", label: "Last reminder with offer code" },
    ],
  }),
  t({
    id: "t-cart-signals", icon: "⚡", tag: "abandoned_cart", category: "Fastrr Signals",
    name: "High-intent Cart Recovery — Fastrr Signals",
    desc: "Focus cart reminders on shoppers with a strong category affinity on the Shiprocket network.",
    journey: {
      trigger: "abandoned_cart", stage: "consider", channels: ["whatsapp", "rcs"], audienceSources: ["known"],
      signalsFilters: [{ attribute: "category_affinity", audienceBefore: 4120, audienceAfter: 1180 }],
    },
    steps: [
      { kind: "trigger", label: "Cart abandoned" },
      { kind: "filter", label: "⚡ Signals: high category affinity" },
      { kind: "message", channel: "rcs", label: "Rich card with cart items" },
      { kind: "wait", label: "Wait 4 hours" },
      { kind: "message", channel: "whatsapp", label: "Reminder with offer code" },
    ],
  }),

  // ── Abandoned checkout ───────────────────────────────────────
  t({
    id: "t-checkout", icon: "💳", tag: "abandoned_checkout", category: "Conversion",
    name: "Checkout Recovery — WhatsApp + Email",
    desc: "Reach shoppers who got to checkout but didn't pay. Your highest-intent drop-offs.",
    journey: { trigger: "abandoned_checkout", stage: "consider", channels: ["whatsapp", "email"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Checkout abandoned" },
      { kind: "wait", label: "Wait 15 minutes" },
      { kind: "message", channel: "whatsapp", label: "Complete your order, with payment link" },
      { kind: "wait", label: "Wait 12 hours" },
      { kind: "message", channel: "email", label: "Order summary and support contact" },
    ],
  }),
  t({
    id: "t-checkout-identify", icon: "🔍", tag: "abandoned_cart", category: "Full Fastrr Stack",
    name: "Anonymous Cart Rescue — Identify + Signals",
    desc: "Reach cart drop-offs who never logged in, and message only the ones most likely to buy.",
    journey: {
      trigger: "abandoned_cart", stage: "consider", channels: ["whatsapp", "sms"], audienceSources: ["known", "identified"],
      identifiedEntrants: 1,
      signalsFilters: [{ attribute: "network_purchase_frequency", audienceBefore: 3000, audienceAfter: 900 }],
    },
    steps: [
      { kind: "trigger", label: "Cart abandoned (incl. anonymous shoppers)" },
      { kind: "filter", label: "🔍 Identify: include anonymous shoppers" },
      { kind: "filter", label: "⚡ Signals: frequent network buyers" },
      { kind: "message", channel: "whatsapp", label: "Complete your order" },
      { kind: "wait", label: "Wait 6 hours" },
      { kind: "message", channel: "sms", label: "Reminder with payment link" },
    ],
  }),

  t({
    id: "t-checkout-prepaid", icon: "💸", tag: "abandoned_checkout", category: "Conversion",
    name: "Checkout Recovery — COD to Prepaid Nudge",
    desc: "Win back checkout drop-offs with a prepaid discount, so fewer orders go COD.",
    journey: { trigger: "abandoned_checkout", stage: "consider", channels: ["whatsapp", "rcs"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Checkout abandoned" },
      { kind: "wait", label: "Wait 20 minutes" },
      { kind: "message", channel: "rcs", label: "Order card with prepaid discount" },
      { kind: "message", channel: "whatsapp", label: "Fallback with payment link" },
    ],
  }),

  // ── Product recovery ─────────────────────────────────────────
  t({
    id: "t-browse", icon: "👁", tag: "product_recovery", category: "Engagement",
    name: "Browse Abandonment — Multi-Channel",
    desc: "Bring back shoppers who viewed products and left, while the product is still on their mind.",
    journey: { trigger: "product_view", stage: "discover", channels: ["whatsapp", "email"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Product viewed, no add to cart" },
      { kind: "wait", label: "Wait 2 hours" },
      { kind: "message", channel: "whatsapp", label: "The product they viewed" },
      { kind: "wait", label: "Wait 24 hours" },
      { kind: "message", channel: "email", label: "Similar products they may like" },
    ],
  }),
  t({
    id: "t-visitor-identify", icon: "🔍", tag: "product_recovery", category: "Fastrr Identify",
    name: "Visitor Catcher — Fastrr Identify",
    desc: "Follow up with website visitors who left without logging in or sharing details.",
    journey: { trigger: "website_visit", stage: "discover", channels: ["whatsapp", "sms"], audienceSources: ["identified"], identifiedEntrants: 1 },
    steps: [
      { kind: "trigger", label: "Website visit" },
      { kind: "filter", label: "🔍 Identify: anonymous visitors" },
      { kind: "wait", label: "Wait 1 hour" },
      { kind: "message", channel: "whatsapp", label: "Welcome message with bestsellers" },
      { kind: "message", channel: "sms", label: "Fallback if WhatsApp isn't delivered" },
    ],
  }),
  t({
    id: "t-price-drop", icon: "🏷", tag: "product_recovery", category: "Engagement",
    name: "Price Drop & Back in Stock",
    desc: "Tell shoppers when a product they viewed drops in price or comes back in stock.",
    journey: { trigger: "product_view", stage: "discover", channels: ["rcs", "whatsapp"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Viewed product changes price or stock" },
      { kind: "message", channel: "rcs", label: "Rich card with new price" },
      { kind: "message", channel: "whatsapp", label: "Fallback for non-RCS phones" },
    ],
  }),

  // ── Order statuses ───────────────────────────────────────────
  t({
    id: "t-order-confirm", icon: "✅", tag: "order_status", category: "Order updates",
    name: "Order Confirmation + COD Verification",
    desc: "Confirm every order instantly and ask COD buyers to verify before you ship.",
    journey: { trigger: "order_placed", stage: "convert", channels: ["whatsapp", "sms"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Order placed" },
      { kind: "message", channel: "whatsapp", label: "Order confirmation with items" },
      { kind: "branch", label: "If COD order" },
      { kind: "message", channel: "whatsapp", label: "Confirm / cancel COD buttons" },
      { kind: "message", channel: "sms", label: "Fallback confirmation" },
    ],
  }),
  t({
    id: "t-cod", icon: "📞", tag: "order_status", category: "Order updates",
    name: "COD Confirmation — AI Calling",
    desc: "Cut RTO on high-value COD orders. AI calls only high RTO-risk buyers to confirm intent.",
    journey: {
      trigger: "order_placed", stage: "convert", channels: ["ai_calling", "whatsapp"], audienceSources: ["known"],
      signalsFilters: [{ attribute: "rto_risk", audienceBefore: 1000, audienceAfter: 240 }],
    },
    steps: [
      { kind: "trigger", label: "COD order placed" },
      { kind: "filter", label: "⚡ Signals: high RTO risk" },
      { kind: "message", channel: "ai_calling", label: "AI call to confirm the order" },
      { kind: "message", channel: "whatsapp", label: "Confirmation summary" },
    ],
  }),
  t({
    id: "t-shipped", icon: "🚚", tag: "order_status", category: "Order updates",
    name: "Shipping Updates — Shipped to Delivered",
    desc: "Keep buyers informed at every step and cut \"where's my order?\" calls.",
    journey: { trigger: "order_shipped", stage: "fulfil", channels: ["whatsapp", "sms", "email"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Order shipped" },
      { kind: "message", channel: "whatsapp", label: "Shipped, with tracking link" },
      { kind: "message", channel: "sms", label: "Out for delivery today" },
      { kind: "message", channel: "email", label: "Delivered, with care tips" },
    ],
  }),
  t({
    id: "t-delivered", icon: "📦", tag: "order_status", category: "Order updates",
    name: "Delivered — Rich Thank-you",
    desc: "Celebrate the delivery with a branded RCS card and a reorder shortcut.",
    journey: { trigger: "order_delivered", stage: "fulfil", channels: ["rcs", "whatsapp"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Order delivered" },
      { kind: "message", channel: "rcs", label: "Branded thank-you card" },
      { kind: "message", channel: "whatsapp", label: "Fallback for non-RCS phones" },
    ],
  }),

  // ── Retention (shown under "All") ─────────────────────────────
  t({
    id: "t-review", icon: "⭐", category: "Retention",
    name: "Post-Purchase Review Request",
    desc: "Ask for a review 3 days after delivery, the window with the highest response.",
    journey: { trigger: "review_request", stage: "retain", channels: ["whatsapp", "email"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Order delivered" },
      { kind: "wait", label: "Wait 3 days" },
      { kind: "message", channel: "whatsapp", label: "Rate your purchase" },
      { kind: "message", channel: "email", label: "Review form with photo upload" },
    ],
  }),
  t({
    id: "t-winback-30", icon: "🔄", category: "Retention",
    name: "Win-Back — 30 Day Lapsed",
    desc: "Invite customers who haven't ordered in 30+ days back with a personal reminder.",
    journey: { trigger: "win_back", stage: "retain", channels: ["whatsapp", "email"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "No order for 30 days" },
      { kind: "message", channel: "whatsapp", label: "We miss you, with picks for them" },
      { kind: "wait", label: "Wait 3 days" },
      { kind: "message", channel: "email", label: "New arrivals" },
    ],
  }),
  t({
    id: "t-winback-60", icon: "🔄", category: "Retention",
    name: "Win-Back — 60 Day Lapsed",
    desc: "Deeper re-engagement for customers dormant 60+ days, with an incentive in the last message.",
    journey: { trigger: "win_back", stage: "retain", channels: ["whatsapp", "email", "sms"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "No order for 60 days" },
      { kind: "message", channel: "whatsapp", label: "Personal check-in" },
      { kind: "wait", label: "Wait 4 days" },
      { kind: "message", channel: "email", label: "What's new since their last order" },
      { kind: "wait", label: "Wait 4 days" },
      { kind: "message", channel: "sms", label: "Comeback offer code" },
    ],
  }),
  t({
    id: "t-upsell", icon: "📈", category: "Retention",
    name: "Post-Purchase Upsell — Bundles",
    desc: "Suggest complementary products to recent buyers with personalised bundles.",
    journey: { trigger: "reorder", stage: "retain", channels: ["whatsapp", "email"], audienceSources: ["known"] },
    steps: [
      { kind: "trigger", label: "Order delivered" },
      { kind: "wait", label: "Wait 7 days" },
      { kind: "message", channel: "whatsapp", label: "Bundle picked for them" },
      { kind: "message", channel: "email", label: "Complete-the-set recommendations" },
    ],
  }),
  t({
    id: "t-onboard-single", icon: "🤝", category: "Adoption",
    name: "Onboard Customers — Single Channel",
    desc: "Welcome new customers on one channel and nudge them towards a first purchase.",
    channels: ["email"],
    steps: [
      { kind: "trigger", label: "Customer signs up" },
      { kind: "message", channel: "email", label: "Welcome email" },
      { kind: "wait", label: "Wait 2 days" },
      { kind: "message", channel: "email", label: "First-order offer" },
    ],
  }),
  t({
    id: "t-onboard-multi", icon: "🤝", category: "Adoption",
    name: "Onboard Customers — Multi-channel",
    desc: "Welcome new customers and guide them to a first purchase, testing which channel works best.",
    channels: ["email", "whatsapp", "sms"],
    steps: [
      { kind: "trigger", label: "Customer signs up" },
      { kind: "message", channel: "email", label: "Welcome email" },
      { kind: "branch", label: "A/B test: WhatsApp vs SMS" },
      { kind: "message", channel: "whatsapp", label: "First-order offer" },
    ],
  }),
];
