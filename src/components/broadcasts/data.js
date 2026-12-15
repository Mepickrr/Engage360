import { SAMPLE_WHATSAPP_FLOW_TEMPLATES } from "@/data/sampleWhatsAppTemplates";

// Mock broadcast data for the /fastrr/broadcasts prototype.
// Percentages, spend and ROI are derived in the drawer, so only raw numbers live here.
// templates[]: one entry per template version that ran in the broadcast. When Meta
// re-categorises a template mid-run (Utility -> Marketing), the broadcast has two entries
// and categoryChangedAt is set. Spend per entry = delivered x rate (₹ per delivered message).
// The entries' sent/delivered sum to the broadcast's sent/delivered.

const DIWALI_BODY =
  "*4 PRODUCTS @ JUST ₹499!* 🪔\nHey {{$1}} 👋 Your festive deal is here! 🎉\n\n*Get 3 Magic Soaps + 50ml Magic Face Wash for just ₹499!* 😍\n✨ Enjoy this special Festive deal before it ends!\n\n⏳ *Hurry! Limited-time festive offer!*\n🎁 *Claim Your Offer Now & Grab Your Freebies at Checkout!*";

// Pre-send estimate: the whole estimated audience at the rate of the template's category
// when the broadcast was scheduled (the first template entry). Actual spend can differ:
// only delivered messages are charged, and Meta may re-categorise the template mid-run.
export const estimatedRateOf = (b) => b.templates[0].rate;
export const estimatedSpendOf = (b) => b.estimatedAudience * estimatedRateOf(b);

// ── Multichannel "out for delivery" broadcast with a full send sequence ──────────────────────
// sequence[]: one step per channel step (Primary, Follow-up 1, …). Each step has groups:
//   primary · categoryChange (fallbacks) · templatePaused (fallbacks); follow-ups have only primary.
// Each slot is one template that could run. byCategory holds the volume billed per Meta category
// (Meta may bill a few messages as Marketing even on a Utility template), and attempts[] splits the
// same volume by smart-retry attempt. Sums of attempts = sums of byCategory. failed = sent − delivered.
const OFD_BODIES = {
  out_for_delivery_update: {
    body: "Hi {{$1}}, your order {{$2}} is out for delivery today 🚚\n\nPlease keep your phone handy so our delivery partner can reach you.",
    footer: "Need help? Reply to this message.",
    buttons: [{ type: "quick_reply", label: "Track order" }],
  },
  out_for_delivery_eta: {
    body: "Hello {{$1}}! Your order {{$2}} is on its way and should arrive in the next few hours ⏱",
    buttons: [{ type: "url", label: "Live tracking" }],
  },
  out_for_delivery_address_check: {
    body: "Hi {{$1}}, order {{$2}} is out for delivery.\n\nIs your delivery address still correct? Reply below so it reaches you without delay.",
    buttons: [{ type: "quick_reply", label: "Address is correct" }, { type: "quick_reply", label: "Change address" }],
  },
  out_for_delivery_cod_reminder: {
    body: "Hi {{$1}}, order {{$2}} is out for delivery and will reach you today.\n\nIt's a Cash on Delivery order, so please keep the exact amount ready.",
    buttons: [{ type: "quick_reply", label: "Got it" }, { type: "quick_reply", label: "Reschedule" }],
  },
  out_for_delivery_otp_ready: {
    body: "Hi {{$1}}, your order {{$2}} is out for delivery today.\n\nPlease share the delivery OTP with our partner only when you receive the package.",
    footer: "Never share your OTP over a call.",
    buttons: [{ type: "quick_reply", label: "Contact support" }],
  },
  ofd_delivery_reattempt: {
    body: "Hi {{$1}}, we couldn't reach you about order {{$2}} earlier today 📦\n\nIt's still out for delivery. Reply to pick a time that works for you.",
    buttons: [{ type: "quick_reply", label: "Deliver today" }, { type: "quick_reply", label: "Deliver tomorrow" }],
  },
  ofd_sms_out_for_delivery: {
    body: "Hi {{$1}}, your order {{$2}} is out for delivery today. Track: https://trk.example.com/{{$2}} - STUDDM",
  },
};

const RATES = { utility: 0.15, marketing: 0.85, sms: 0.12 };
const attempt = (label, sent, delivered, read, clicked) => ({ label, sent, delivered, read, clicked });
// Attributed orders and revenue per category: a share of clicks converts, at a typical order value.
const CONVERSION = { utility: 0.18, marketing: 0.3, sms: 0.12 };
const ORDER_VALUE = { utility: 540, marketing: 1280, sms: 480 };
const vol = (category, sent, delivered, read, clicked) => {
  const orders = Math.round(clicked * CONVERSION[category]);
  return { [category]: { sent, delivered, read, clicked, rate: RATES[category], orders, revenue: orders * ORDER_VALUE[category] } };
};
const slot = (name, extra) => ({ name, preview: OFD_BODIES[name], ...extra });

const OFD_SEQUENCE = [
  {
    id: "primary",
    label: "Primary",
    channel: "whatsapp",
    condition: "Sent at 09:00 AM · 14 Dec 2026",
    smartRetry: true,
    groups: [
      {
        id: "primary",
        label: "Primary",
        slots: [
          slot("out_for_delivery_update", {
            category: "marketing", // Meta re-categorised it Utility → Marketing at 09:42 AM
            status: "active",
            note: "Meta re-categorised this template to Marketing at 09:42 AM; the category-change fallback took over.",
            firstSentAt: "14 Dec 2026, 09:00 AM",
            byCategory: { ...vol("utility", 18420, 16210, 11904, 2310), ...vol("marketing", 14, 12, 7, 1) },
            attempts: [
              attempt("First attempt", 17034, 15320, 11290, 2201),
              attempt("Smart retry 1", 1060, 712, 470, 86),
              attempt("Smart retry 2", 340, 190, 151, 24),
            ],
          }),
        ],
      },
      {
        id: "categoryChange",
        label: "Category change",
        slots: [
          slot("out_for_delivery_eta", {
            category: "utility",
            status: "paused",
            note: "Paused by Meta at 11:15 AM; the pausing fallback took over.",
            firstSentAt: "14 Dec 2026, 09:42 AM",
            byCategory: vol("utility", 9860, 8912, 6410, 1184),
            attempts: [
              attempt("First attempt", 9310, 8560, 6170, 1140),
              attempt("Smart retry 1", 420, 282, 190, 36),
              attempt("Smart retry 2", 130, 70, 50, 8),
            ],
          }),
          slot("out_for_delivery_address_check", {
            category: "utility",
            status: "active",
            note: "Didn't get a chance to run: Fallback 1 never changed category.",
            firstSentAt: null,
            byCategory: {},
            attempts: [],
          }),
        ],
      },
      {
        id: "templatePaused",
        label: "Template pausing",
        slots: [
          slot("out_for_delivery_cod_reminder", {
            category: "utility",
            status: "disabled",
            note: "Disabled by Meta at 12:40 PM; Fallback 2 took over.",
            firstSentAt: "14 Dec 2026, 11:15 AM",
            byCategory: vol("utility", 4120, 3684, 2590, 402),
            attempts: [
              attempt("First attempt", 3900, 3520, 2480, 385),
              attempt("Smart retry 1", 170, 130, 88, 14),
              attempt("Smart retry 2", 50, 34, 22, 3),
            ],
          }),
          slot("out_for_delivery_otp_ready", {
            category: "utility",
            status: "active",
            note: "Sent the rest of the primary audience.",
            firstSentAt: "14 Dec 2026, 12:40 PM",
            byCategory: vol("utility", 6540, 6021, 4388, 905),
            attempts: [
              attempt("First attempt", 6210, 5790, 4230, 874),
              attempt("Smart retry 1", 250, 190, 130, 26),
              attempt("Smart retry 2", 80, 41, 28, 5),
            ],
          }),
        ],
      },
    ],
  },
  {
    id: "followup-1",
    label: "Follow-up 1",
    channel: "whatsapp",
    condition: "6 hr after · Primary broadcast failed",
    smartRetry: true,
    groups: [
      {
        id: "primary",
        label: "Template",
        slots: [
          slot("ofd_delivery_reattempt", {
            category: "utility",
            status: "active",
            firstSentAt: "14 Dec 2026, 03:00 PM",
            byCategory: vol("utility", 3210, 2488, 1702, 344),
            attempts: [
              attempt("First attempt", 2980, 2350, 1610, 326),
              attempt("Smart retry 1", 180, 112, 77, 15),
              attempt("Smart retry 2", 50, 26, 15, 3),
            ],
          }),
        ],
      },
    ],
  },
  {
    id: "followup-2",
    label: "Follow-up 2",
    channel: "sms",
    condition: "6 hr after · Primary broadcast failed",
    smartRetry: false,
    groups: [
      {
        id: "primary",
        label: "Template",
        slots: [
          slot("ofd_sms_out_for_delivery", {
            category: "sms",
            status: "active",
            firstSentAt: "14 Dec 2026, 03:00 PM",
            byCategory: vol("sms", 2960, 2702, null, 211),
            attempts: [attempt("First attempt", 2960, 2702, null, 211)],
          }),
        ],
      },
    ],
  },
];

const allSlots = (seq) => seq.flatMap((st) => st.groups.flatMap((g) => g.slots));
const sumOf = (rows, key) => rows.reduce((s, r) => s + (r[key] || 0), 0);
const volumesOf = (seq, filter = () => true) =>
  allSlots(seq).flatMap((sl) => Object.entries(sl.byCategory).filter(([c]) => filter(c)).map(([c, v]) => ({ category: c, ...v })));

function sequenceBroadcast(base, sequence) {
  const all = volumesOf(sequence);
  const sent = sumOf(all, "sent");
  const delivered = sumOf(all, "delivered");
  const undelivered = sent - delivered;
  const split = [0.42, 0.31, 0.17, 0.06, 0.03];
  const failures = { status: 0, meta: 0, fail: 0, recipient: 0, optout: 0, something: 0 };
  Object.keys(failures).slice(0, 5).forEach((k, i) => { failures[k] = Math.round(undelivered * split[i]); });
  failures.something = undelivered - Object.values(failures).reduce((a, b) => a + b, 0);
  // WhatsApp category totals feed the existing "Delivery & spend by template" cards.
  // Only categories that actually ran; rate = effective ₹ per delivered message (max-price templates vary).
  const templates = ["utility", "marketing"]
    .map((category) => ({ category, rows: volumesOf(sequence, (c) => c === category) }))
    .filter(({ rows }) => sumOf(rows, "sent") > 0)
    .map(({ category, rows }, i) => {
      const deliveredCount = sumOf(rows, "delivered");
      return {
        version: i === 0 ? "Original" : "Updated",
        category,
        rate: Number((rows.reduce((t, r) => t + r.delivered * r.rate, 0) / deliveredCount).toFixed(4)),
        active: base.windows?.[category] || "Full run",
        sent: sumOf(rows, "sent"),
        delivered: deliveredCount,
        preview: { banner: { headline: "", tag: "", from: "#334155", to: "#64748B" }, body: "", button: "" },
      };
    });
  const { windows, ...rest } = base;
  return { ...rest, sequence, sent, delivered, read: sumOf(all, "read"), clicked: sumOf(all, "clicked"), orders: sumOf(all, "orders"), revenue: sumOf(all, "revenue"), failures, templates };
}

const OFD_BROADCAST = sequenceBroadcast(
  {
    id: "271688",
    name: "14-DEC-2026-OFD-MULTICHANNEL",
    status: "completed",
    channel: "whatsapp",
    channels: ["whatsapp", "sms"],
    templateName: "out_for_delivery_update",
    createdAt: "13 Dec 2026, 06:40 PM",
    scheduledAt: "14 Dec 2026, 09:00 AM",
    startedAt: "14 Dec 2026, 09:00 AM",
    retryEnabled: true,
    segments: ["Orders out for delivery today"],
    estimatedAudience: 41200,
    orders: 0,
    revenue: 0,
    categoryChangedAt: "14 Dec 2026, 09:42 AM",
    windows: { utility: "09:00 AM – 03:40 PM", marketing: "09:38 AM – 09:42 AM" },
  },
  OFD_SEQUENCE,
);

// ── Low-balance variant of the "ofd" broadcast ────────────────────────────────────────────────
// Primary template stays Active, but Meta re-categorised it to Marketing and those messages drained the
// wallet. The category-change Fallback 1 took over and was stopped mid-run on low balance (stopped{}).
// Fallback 2 and both pausing fallbacks never ran. Follow-up 1 ran partly after a small top-up, then
// stopped again; Follow-up 2 (SMS) never started.
const LOW_BALANCE = "Wallet balance too low";

const OFD_LOW_BALANCE_SEQUENCE = [
  {
    id: "primary",
    label: "Primary",
    channel: "whatsapp",
    condition: "Sent at 09:30 AM · 13 Dec 2026",
    smartRetry: true,
    stopped: { reason: LOW_BALANCE, at: "13 Dec 2026, 11:20 AM" },
    groups: [
      {
        id: "primary",
        label: "Primary",
        slots: [
          slot("out_for_delivery_eta", {
            category: "marketing", // Meta re-categorised it Utility → Marketing at 10:05 AM
            status: "active",
            note: "Meta re-categorised this template to Marketing at 10:05 AM. 3,860 messages were billed at the Marketing rate before the category-change fallback took over, which drained the wallet.",
            firstSentAt: "13 Dec 2026, 09:30 AM",
            byCategory: { ...vol("utility", 12640, 11180, 8020, 1502), ...vol("marketing", 3860, 3402, 2310, 388) },
            attempts: [
              attempt("First attempt", 15420, 13950, 9900, 1820),
              attempt("Smart retry 1", 810, 480, 310, 52),
              attempt("Smart retry 2", 270, 152, 120, 18),
            ],
          }),
        ],
      },
      {
        id: "categoryChange",
        label: "Category change",
        slots: [
          slot("out_for_delivery_update", {
            category: "utility",
            status: "active",
            note: "Took over after the category change. The template is still Active; the send stopped because the wallet ran out.",
            firstSentAt: "13 Dec 2026, 10:05 AM",
            stopped: { reason: LOW_BALANCE, at: "13 Dec 2026, 11:20 AM", unsent: 9200 },
            byCategory: vol("utility", 5300, 4770, 3410, 640),
            attempts: [
              attempt("First attempt", 5050, 4640, 3320, 625),
              attempt("Smart retry 1", 190, 104, 68, 12),
              attempt("Smart retry 2", 60, 26, 22, 3),
            ],
          }),
          slot("out_for_delivery_address_check", {
            category: "utility",
            status: "active",
            note: "Didn't get a chance to run: the step stopped on Fallback 1.",
            firstSentAt: null,
            byCategory: {},
            attempts: [],
          }),
        ],
      },
      {
        id: "templatePaused",
        label: "Template pausing",
        slots: [
          slot("out_for_delivery_cod_reminder", {
            category: "utility",
            status: "active",
            note: "Didn't run: no template was paused before the step stopped.",
            firstSentAt: null,
            byCategory: {},
            attempts: [],
          }),
          slot("out_for_delivery_otp_ready", {
            category: "utility",
            status: "active",
            note: "Didn't run: no template was paused before the step stopped.",
            firstSentAt: null,
            byCategory: {},
            attempts: [],
          }),
        ],
      },
    ],
  },
  {
    id: "followup-1",
    label: "Follow-up 1",
    channel: "whatsapp",
    condition: "6 hr after · Primary broadcast failed",
    smartRetry: true,
    stopped: { reason: LOW_BALANCE, at: "13 Dec 2026, 04:05 PM" },
    groups: [
      {
        id: "primary",
        label: "Template",
        slots: [
          slot("ofd_delivery_reattempt", {
            category: "utility",
            status: "active",
            note: "Started after a ₹500 top-up at 03:10 PM, then stopped again when the balance ran out. Smart retry 2 couldn't run.",
            firstSentAt: "13 Dec 2026, 03:30 PM",
            stopped: { reason: LOW_BALANCE, at: "13 Dec 2026, 04:05 PM", unsent: 1208 },
            byCategory: vol("utility", 1240, 1012, 690, 121),
            attempts: [
              attempt("First attempt", 1180, 985, 672, 118),
              attempt("Smart retry 1", 60, 27, 18, 3),
            ],
          }),
        ],
      },
    ],
  },
  {
    id: "followup-2",
    label: "Follow-up 2",
    channel: "sms",
    condition: "6 hr after · Primary broadcast failed",
    smartRetry: false,
    stopped: { reason: LOW_BALANCE, at: "13 Dec 2026, 04:05 PM" },
    groups: [
      {
        id: "primary",
        label: "Template",
        slots: [
          slot("ofd_sms_out_for_delivery", {
            category: "sms",
            status: "active",
            firstSentAt: null,
            stopped: { reason: LOW_BALANCE, at: "13 Dec 2026, 04:05 PM", unsent: 2448 },
            byCategory: {},
            attempts: [],
          }),
        ],
      },
    ],
  },
];

const OFD_LOW_BALANCE_BROADCAST = sequenceBroadcast(
  {
    id: "271671",
    name: "13-DEC-2026-OFD-LOW-BALANCE",
    status: "paused",
    stoppedReason: "Low wallet balance",
    stoppedNote:
      "Meta changed this template's category from Utility to Marketing, and the wallet balance was not enough to send the remaining messages at the Marketing rate.",
    channel: "whatsapp",
    channels: ["whatsapp", "sms"],
    templateName: "out_for_delivery_eta",
    createdAt: "12 Dec 2026, 07:10 PM",
    scheduledAt: "13 Dec 2026, 09:30 AM",
    startedAt: "13 Dec 2026, 09:30 AM",
    retryEnabled: true,
    segments: ["Orders out for delivery today"],
    estimatedAudience: 31000,
    orders: 0,
    revenue: 0,
    categoryChangedAt: "13 Dec 2026, 10:05 AM",
    windows: { utility: "09:30 AM – 04:05 PM", marketing: "09:52 AM – 10:05 AM" },
  },
  OFD_LOW_BALANCE_SEQUENCE,
);

// ── Multichannel "BF sale" marketing broadcast ──────────────────────────────────────────────
// Primary: max-price Marketing template, paused by Meta mid-run → pausing Fallback 1 auto-duplicated it
// with an opt-out quick reply + footer. Follow-up 1 (2 hr after failure): main template disabled →
// Fallback 1 disabled → Fallback 2 finished the run; Fallback 3 never ran.
const BF = Object.fromEntries(SAMPLE_WHATSAPP_FLOW_TEMPLATES.filter((t) => t.category === "Marketing").map((t) => [t.name, t]));
const bfPreview = (t, extra = {}) => ({ header: t.header, body: t.body, footer: t.footer, buttons: t.buttons, ...extra });
const BF_MAX_PRICE = {
  name: "black_friday_mega_sale_max_price",
  header: BF.black_friday_early_access.header,
  body: "Hi {{$1}}, the *Black Friday Mega Sale* is LIVE 🖤⚡\n\nUp to *70% off* sitewide + free shipping on every order. Prices this low only last till Sunday.",
  footer: "",
  buttons: [{ type: "URL", label: "Shop the sale" }, { type: "QUICK_REPLY", label: "Remind me later" }],
};
const mkt = (sent, delivered, read, clicked, rate) => ({ marketing: { sent, delivered, read, clicked, rate } });

const BF_SEQUENCE = [
  {
    id: "primary",
    label: "Primary",
    channel: "whatsapp",
    condition: "Sent at 06:00 PM · 12 Dec 2026",
    smartRetry: true,
    groups: [
      {
        id: "primary",
        label: "Primary",
        slots: [{
          name: BF_MAX_PRICE.name,
          preview: bfPreview(BF_MAX_PRICE),
          category: "marketing",
          status: "paused",
          maxPrice: 1.0,
          note: "Paused by Meta at 07:25 PM; the pausing fallback took over.",
          firstSentAt: "12 Dec 2026, 06:00 PM",
          byCategory: mkt(52400, 41236, 27880, 3912, 0.82),
          attempts: [
            attempt("First attempt", 48900, 39420, 26700, 3760),
            attempt("Smart retry 1", 2600, 1310, 850, 112),
            attempt("Smart retry 2", 900, 506, 330, 40),
          ],
        }],
      },
      {
        id: "templatePaused",
        label: "Template pausing",
        slots: [{
          name: `${BF_MAX_PRICE.name}_optout`,
          preview: bfPreview(BF_MAX_PRICE, {
            footer: "Reply STOP to opt out",
            buttons: [...BF_MAX_PRICE.buttons, { type: "QUICK_REPLY", label: "Reply stop to unsubscribe" }],
          }),
          category: "marketing",
          status: "active",
          maxPrice: 1.0,
          autoDuplicate: true,
          note: "Copy of the primary template with an opt-out quick reply and footer, approved by Meta at 07:22 PM.",
          firstSentAt: "12 Dec 2026, 07:25 PM",
          byCategory: mkt(21300, 17466, 11040, 1402, 0.84),
          attempts: [
            attempt("First attempt", 19950, 16780, 10620, 1350),
            attempt("Smart retry 1", 1000, 480, 300, 40),
            attempt("Smart retry 2", 350, 206, 120, 12),
          ],
        }],
      },
    ],
  },
  {
    id: "followup-1",
    label: "Follow-up 1",
    channel: "whatsapp",
    condition: "2 hr after · Primary broadcast failed",
    smartRetry: true,
    groups: [
      {
        id: "primary",
        label: "Main template",
        slots: [{
          name: "black_friday_last_hours",
          preview: bfPreview(BF.black_friday_last_hours),
          category: "marketing",
          status: "disabled",
          note: "Disabled by Meta at 08:35 PM; the pausing fallback took over.",
          firstSentAt: "12 Dec 2026, 08:00 PM",
          byCategory: mkt(3120, 2402, 1510, 188, 0.85),
          attempts: [
            attempt("First attempt", 2900, 2280, 1440, 180),
            attempt("Smart retry 1", 160, 90, 52, 6),
            attempt("Smart retry 2", 60, 32, 18, 2),
          ],
        }],
      },
      {
        id: "templatePaused",
        label: "Template pausing",
        slots: [
          {
            name: "black_friday_flat_50",
            preview: bfPreview(BF.black_friday_flat_50),
            category: "marketing",
            status: "disabled",
            note: "Disabled by Meta at 09:10 PM; Fallback 2 took over.",
            firstSentAt: "12 Dec 2026, 08:35 PM",
            byCategory: mkt(2410, 1960, 1220, 164, 0.85),
            attempts: [
              attempt("First attempt", 2250, 1870, 1170, 158),
              attempt("Smart retry 1", 120, 66, 38, 5),
              attempt("Smart retry 2", 40, 24, 12, 1),
            ],
          },
          {
            name: "black_friday_bogo",
            preview: bfPreview(BF.black_friday_bogo),
            category: "marketing",
            status: "active",
            note: "Sent the rest of the follow-up audience.",
            firstSentAt: "12 Dec 2026, 09:10 PM",
            byCategory: mkt(3860, 3281, 2140, 318, 0.85),
            attempts: [
              attempt("First attempt", 3600, 3130, 2050, 305),
              attempt("Smart retry 1", 190, 112, 70, 10),
              attempt("Smart retry 2", 70, 39, 20, 3),
            ],
          },
          {
            name: "black_friday_free_gift",
            preview: bfPreview(BF.black_friday_free_gift),
            category: "marketing",
            status: "active",
            note: "Didn't get a chance to run: Fallback 2 was never paused.",
            firstSentAt: null,
            byCategory: {},
            attempts: [],
          },
        ],
      },
    ],
  },
];

const BF_BROADCAST = sequenceBroadcast(
  {
    id: "271652",
    name: "12-DEC-2026-BF-SALE-MULTICHANNEL",
    status: "completed",
    channel: "whatsapp",
    channels: ["whatsapp"],
    templateName: BF_MAX_PRICE.name,
    createdAt: "11 Dec 2026, 04:15 PM",
    scheduledAt: "12 Dec 2026, 06:00 PM",
    startedAt: "12 Dec 2026, 06:00 PM",
    retryEnabled: true,
    segments: ["Purchased in last 180d", "Black Friday wishlist"],
    estimatedAudience: 74800,
    orders: 1184,
    revenue: 1426300,
    windows: { marketing: "06:00 PM – 10:30 PM" },
  },
  BF_SEQUENCE,
);

export const BROADCASTS = [
  OFD_BROADCAST,
  OFD_LOW_BALANCE_BROADCAST,
  BF_BROADCAST,
  {
    id: "271606",
    name: "15-NOV-2026-WHATSAPPCLICK",
    status: "completed",
    channel: "whatsapp",
    templateName: "06_nov_diwali_copy_1",
    createdAt: "15 Nov 2026, 11:19 AM",
    scheduledAt: "15 Nov 2026, 12:01 PM",
    startedAt: "15 Nov 2026, 12:01 PM",
    retryEnabled: false,
    segments: ["whatsapp click", "15 ATC users"],
    estimatedAudience: 239934,
    sent: 226210,
    delivered: 162845,
    read: 96729,
    clicked: 3853,
    failures: { status: 27491, meta: 27370, fail: 6854, recipient: 1454, optout: 183, something: 27 },
    orders: 388,
    revenue: 220400,
    categoryChangedAt: "15 Nov 2026, 12:38 PM",
    templates: [
      {
        version: "Original",
        category: "utility",
        rate: 0.15,
        active: "12:01 PM – 12:38 PM",
        sent: 61480,
        delivered: 44262,
        preview: {
          banner: { headline: "Festive offer", tag: "Now live on your account", from: "#5B1A3A", to: "#9A2E5B" },
          body: "Hi {{$1}}, your festive offer is now live 🪔\n\nThe items in your cart are available at a special price till *18 Nov*.\nTap below to view your offer.",
          button: "View Offer",
        },
      },
      {
        version: "Updated",
        category: "marketing",
        rate: 0.85,
        active: "12:38 PM – 03:12 PM",
        sent: 164730,
        delivered: 118583,
        preview: {
          banner: { headline: "@₹499!", tag: "Hurry! Offer Ending Soon!", from: "#5B1A3A", to: "#9A2E5B" },
          body: DIWALI_BODY,
          button: "Shop Now & Save",
        },
      },
    ],
  },
  {
    id: "271544",
    name: "14-NOV-2026-DIWALI-REPEAT-BUYERS",
    status: "completed",
    channel: "whatsapp",
    templateName: "diwali_repeat_buyer_v3",
    createdAt: "14 Nov 2026, 09:42 AM",
    scheduledAt: "14 Nov 2026, 06:30 PM",
    startedAt: "14 Nov 2026, 06:30 PM",
    retryEnabled: true,
    segments: ["Repeat buyers 90d", "AOV > ₹800"],
    estimatedAudience: 84210,
    sent: 81902,
    delivered: 70114,
    read: 48273,
    clicked: 4120,
    failures: { status: 5210, meta: 4388, fail: 1611, recipient: 402, optout: 141, something: 16 },
    orders: 712,
    revenue: 584300,
    templates: [
      {
        version: "Original",
        category: "marketing",
        rate: 0.85,
        active: "Full run",
        sent: 81902,
        delivered: 70114,
        preview: {
          banner: { headline: "Extra 20% OFF", tag: "For our loyal customers", from: "#7C2D12", to: "#C2410C" },
          body: "Hey {{$1}} 🙏\nThank you for shopping with us again!\n\n*Here's an extra 20% OFF* on your next order this Diwali 🪔\nUse code *LOYAL20* at checkout.\n\nValid till midnight only ⏰",
          button: "Redeem Now",
        },
      },
    ],
  },
  {
    id: "271489",
    name: "13-NOV-2026-CART-RECOVERY-48H",
    status: "completed",
    channel: "whatsapp",
    templateName: "cart_reminder_soft_v2",
    createdAt: "13 Nov 2026, 02:05 PM",
    scheduledAt: "13 Nov 2026, 04:00 PM",
    startedAt: "13 Nov 2026, 04:02 PM",
    retryEnabled: true,
    segments: ["Cart abandoners 48h"],
    estimatedAudience: 18640,
    sent: 18122,
    delivered: 15961,
    read: 11208,
    clicked: 1874,
    failures: { status: 910, meta: 744, fail: 362, recipient: 88, optout: 52, something: 5 },
    orders: 296,
    revenue: 241900,
    templates: [
      {
        version: "Original",
        category: "utility",
        rate: 0.15,
        active: "Full run",
        sent: 18122,
        delivered: 15961,
        preview: {
          banner: { headline: "Still thinking?", tag: "Your cart is waiting", from: "#1E3A8A", to: "#3B82F6" },
          body: "Hi {{$1}} 👋\nYou left some goodies in your cart 🛒\n\n*Complete your order in the next 24 hours* and get *free shipping* 🚚\n\nYour items are selling fast!",
          button: "Return to Cart",
        },
      },
    ],
  },
  {
    id: "271402",
    name: "11-NOV-2026-WINBACK-60D",
    status: "completed",
    channel: "whatsapp",
    templateName: "winback_we_miss_you",
    createdAt: "11 Nov 2026, 10:10 AM",
    scheduledAt: "11 Nov 2026, 11:00 AM",
    startedAt: "11 Nov 2026, 11:00 AM",
    retryEnabled: false,
    segments: ["Inactive 60d", "Purchased ≥ 1"],
    estimatedAudience: 126480,
    sent: 119336,
    delivered: 87114,
    read: 43902,
    clicked: 1688,
    failures: { status: 14120, meta: 12874, fail: 3410, recipient: 1210, optout: 562, something: 46 },
    orders: 141,
    revenue: 98700,
    templates: [
      {
        version: "Original",
        category: "marketing",
        rate: 0.85,
        active: "Full run",
        sent: 119336,
        delivered: 87114,
        preview: {
          banner: { headline: "We miss you!", tag: "Here's 15% OFF to come back", from: "#065F46", to: "#10B981" },
          body: "Hey {{$1}}, it's been a while! 💚\n\nWe've added *new arrivals* you'll love.\nTake *15% OFF* your next order with code *COMEBACK15*.",
          button: "Explore New Arrivals",
        },
      },
    ],
  },
  {
    id: "271355",
    name: "09-NOV-2026-NEW-LAUNCH-SERUM",
    status: "completed",
    channel: "whatsapp",
    templateName: "launch_vitc_serum",
    createdAt: "08 Nov 2026, 05:47 PM",
    scheduledAt: "09 Nov 2026, 10:00 AM",
    startedAt: "09 Nov 2026, 10:01 AM",
    retryEnabled: true,
    segments: ["Skincare browsers 30d", "Newsletter opt-ins"],
    estimatedAudience: 61204,
    sent: 59880,
    delivered: 50192,
    read: 31477,
    clicked: 2569,
    failures: { status: 4102, meta: 3615, fail: 1288, recipient: 431, optout: 236, something: 16 },
    orders: 334,
    revenue: 267200,
    categoryChangedAt: "09 Nov 2026, 11:24 AM",
    templates: [
      {
        version: "Original",
        category: "utility",
        rate: 0.15,
        active: "10:01 AM – 11:24 AM",
        sent: 22140,
        delivered: 18904,
        preview: {
          banner: { headline: "Back in stock", tag: "Vit-C Glow Serum", from: "#78350F", to: "#F59E0B" },
          body: "Hi {{$1}}, the *Vitamin C Glow Serum* you asked about is now available.\n\nTap below to view the product.",
          button: "View Product",
        },
      },
      {
        version: "Updated",
        category: "marketing",
        rate: 0.85,
        active: "11:24 AM – 01:40 PM",
        sent: 37740,
        delivered: 31288,
        preview: {
          banner: { headline: "NEW: Vit-C Serum", tag: "Launch offer · Buy 1 Get 1", from: "#78350F", to: "#F59E0B" },
          body: "✨ *It's here!* ✨\nHi {{$1}}, meet our brand-new *Vitamin C Glow Serum*.\n\n*Launch offer: Buy 1 Get 1 FREE* for the first 48 hours only 🛍️",
          button: "Shop the Launch",
        },
      },
    ],
  },
];

export const CATEGORY_META = {
  utility: { label: "Utility", bg: "bg-sky-50", fg: "text-sky-700", ring: "ring-sky-200", bar: "#38BDF8" },
  marketing: { label: "Marketing", bg: "bg-fuchsia-50", fg: "text-fuchsia-700", ring: "ring-fuchsia-200", bar: "#D946EF" },
  sms: { label: "SMS", bg: "bg-amber-50", fg: "text-amber-700", ring: "ring-amber-200", bar: "#F59E0B" },
};

export const FAILURE_REASONS = [
  { key: "status", label: "Status Not Received" },
  { key: "meta", label: "Meta chose not to deliver" },
  { key: "fail", label: "Message failed to send" },
  { key: "recipient", label: "Recipient in Meta test group" },
  { key: "optout", label: "Recipient opted out of marketing" },
  { key: "something", label: "Something went wrong" },
];
