import { SYSTEM_VARIABLES } from "@/components/flows/builder/nodes/WhatsAppNode/data/mockTemplates";

export { SYSTEM_VARIABLES };

export const LIMITS = {
  name: 512,
  headerText: 60,
  body: 1024,
  carouselBody: 1024,
  cardBody: 160,
  footer: 60,
  buttonLabel: 25,
  maxButtons: 10,
  maxUrl: 2,
  maxPhone: 1,
  maxCopyCode: 1,
  maxCards: 10,
  maxCardButtons: 2,
};

export const PURPOSES = [
  { id: "broadcast", label: "Broadcast", desc: "For one-time promotional messages." },
  { id: "journeys", label: "Journeys", desc: "For multi-step automated workflows." },
  { id: "custom", label: "Custom", desc: "For use with the custom API." },
];

export const CATEGORIES = [
  { id: "marketing", label: "Marketing", desc: "Promotions, offers and announcements" },
  { id: "utility", label: "Utility", desc: "Order, shipping and account updates" },
];

export const MESSAGE_TYPES = [
  { id: "standard", label: "Normal message", desc: "One message with media, text and buttons" },
  { id: "carousel", label: "Carousel cards", desc: "Text plus up to 10 scrollable cards" },
];

// Pricing applies to Marketing templates only (Marketing Messages API max price).
export const PRICING_OPTIONS = [
  {
    id: "default",
    label: "Standard pricing",
    desc: "Pay Engage's standard rate for every delivered message. Nothing to set up.",
  },
  {
    id: "max_price",
    label: "Custom Max Price",
    badge: "Higher delivery",
    desc: "Reach more customers by setting the most you'll pay per message. You're only charged the actual delivery cost, never more than your limit. If not configured, the max price is based on the Meta rate.",
  },
];

// ─── Maximum price (Marketing Messages API) ───────────────────────
export const PRICE_COUNTRIES = [{ id: "IN", label: "India" }];
export const ESTIMATE_WINDOWS = [
  { id: 1, label: "Last 1 day" },
  { id: 7, label: "Last 7 days" },
  { id: 14, label: "Last 14 days" },
  { id: 28, label: "Last 28 days" },
];
// Suggested max price per message (₹), India.
export const SUGGESTED_MAX_PRICE = { min: 0.25, max: 1.6 };
// A price outside the suggested range is still allowed; we just have no estimate for it.
export const isOutsideSuggestedRange = (amount) => {
  const n = parseFloat(amount);
  return n > 0 && (n < SUGGESTED_MAX_PRICE.min || n > SUGGESTED_MAX_PRICE.max);
};
// Mock historical clearing price per delivered message (₹) by lookback window.
const MARKET_PRICE = { 1: 0.72, 7: 0.74, 14: 0.75, 28: 0.77 };

// Engage's own fee, charged on every delivered message on top of the Meta price.
export const ENGAGE_MARKUP_PER_MESSAGE = 0.5;

export const formatINR = (n, digits = 2) => `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

// Mocked per-message estimate: higher max price → higher delivery chance, cost capped at max price.
// Seller's saved default max price (₹ per message, India rate), reused for campaigns
// and to pre-fill the next template's Custom Max Price.
export const DEFAULT_MAX_PRICE_KEY = "bitespeed_default_max_price_v1";

export function loadDefaultMaxPrice() {
  try {
    const n = parseFloat(window.localStorage.getItem(DEFAULT_MAX_PRICE_KEY));
    return n > 0 ? n.toFixed(2) : null;
  } catch {
    return null;
  }
}

export function saveDefaultMaxPrice(amount) {
  const n = parseFloat(amount);
  if (!(n > 0)) return false;
  try {
    window.localStorage.setItem(DEFAULT_MAX_PRICE_KEY, n.toFixed(2));
    return true;
  } catch {
    return false;
  }
}

export function estimatePerMessage(maxPrice, windowDays) {
  const p = parseFloat(maxPrice);
  if (!p || p <= 0) return null;
  const market = MARKET_PRICE[windowDays] || MARKET_PRICE[7];
  const deliveryMid = 1 - Math.exp(-1.15 * (p / market));
  const spread = 0.09 + (windowDays === 1 ? 0.04 : 0); // shorter window → less certain
  const clamp = (x) => Math.min(0.98, Math.max(0.01, x));
  return {
    costLow: Math.min(p, market * 0.82),
    costHigh: Math.min(p, market * 1.04),
    deliveryLow: Math.round(clamp(deliveryMid - spread) * 100),
    deliveryHigh: Math.round(clamp(deliveryMid + spread) * 100),
  };
}

export const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "en_US", label: "English (US)" },
  { id: "hi", label: "Hindi" },
  { id: "mr", label: "Marathi" },
  { id: "ta", label: "Tamil" },
  { id: "te", label: "Telugu" },
  { id: "bn", label: "Bengali" },
  { id: "gu", label: "Gujarati" },
  { id: "kn", label: "Kannada" },
];

export const BUTTON_TYPES = [
  { id: "quick_reply", label: "Quick reply", hint: "Customer taps to send a canned reply" },
  { id: "url", label: "Visit website", hint: "Opens a link" },
  { id: "phone", label: "Call phone number", hint: "Starts a phone call" },
  { id: "copy_code", label: "Copy offer code", hint: "Copies a coupon code" },
];

let uid = 0;
export const newId = (p = "id") => `${p}_${Date.now().toString(36)}_${(uid++).toString(36)}`;

export function newButton(type) {
  const base = { id: newId("btn"), type, label: "" };
  if (type === "url") return { ...base, urlType: "static", url: "" };
  if (type === "phone") return { ...base, countryCode: "+91", phone: "" };
  if (type === "copy_code") return { ...base, label: "Copy offer code", code: "" };
  return base;
}

export function newCard() {
  return { id: newId("card"), body: "", mediaUrl: null, mediaName: null, buttons: [] };
}

export const DEFAULT_DRAFT = {
  purpose: "broadcast",
  name: "",
  language: "en",
  category: null,
  messageType: "standard",
  pricing: "default", // "default" | "max_price" (marketing only)
  maxPrice: { country: "IN", amount: "" },
  header: { type: "none", text: "", mediaUrl: null, mediaName: null },
  body: "",
  footer: "",
  buttons: [],
  variables: {}, // { "$1": { attribute: "customer.firstName", fallback: "there" } }
  cardMediaType: "image",
  cards: [newCard(), newCard()],
};

const ATTRIBUTE_INDEX = Object.values(SYSTEM_VARIABLES).flat().reduce((acc, v) => {
  acc[v.key] = v;
  return acc;
}, {});

export const attributeMeta = (key) => ATTRIBUTE_INDEX[key];

// All distinct {{x}} placeholders, in order of first appearance.
export function extractVars(...texts) {
  const seen = new Set();
  const out = [];
  texts.forEach((t) => {
    for (const m of (t || "").matchAll(/\{\{([^}]+)\}\}/g)) {
      if (!seen.has(m[1])) { seen.add(m[1]); out.push(m[1]); }
    }
  });
  return out;
}

export function nextVarIndex(vars) {
  const nums = vars.map((v) => parseInt(String(v).replace(/^\$/, ""), 10)).filter((n) => !Number.isNaN(n));
  return nums.length ? Math.max(...nums) + 1 : 1;
}

export function allTemplateVars(draft) {
  if (draft.messageType === "carousel") return extractVars(draft.body, ...draft.cards.map((c) => c.body));
  return extractVars(draft.header.type === "text" ? draft.header.text : "", draft.body);
}

// Preview value for a placeholder: the mapped attribute's sample, else the fallback.
export function resolvePreviewValue(varKey, variables = {}) {
  const v = variables[varKey];
  if (!v) return null;
  return attributeMeta(v.attribute)?.example || v.fallback || null;
}

export function validateDraft(draft) {
  const missing = [];
  const errors = {};

  if (!draft.name.trim()) missing.push("name");
  else if (!/^[a-z0-9_]+$/.test(draft.name)) errors.name = "Use only lowercase letters, numbers and underscores.";
  if (!draft.category) missing.push("category");
  if (!draft.body.trim()) missing.push(draft.messageType === "carousel" ? "intro message" : "message body");

  const vars = allTemplateVars(draft);
  const unmapped = vars.filter((v) => !draft.variables[v]?.attribute);
  if (unmapped.length) missing.push("variable mapping");
  const nums = vars.map((v) => parseInt(v.replace(/^\$/, ""), 10));
  if (nums.some((n) => Number.isNaN(n))) errors.body = "Variables must look like {{$1}}, {{$2}}…";
  else if (nums.length && [...nums].sort((a, b) => a - b).some((n, i) => n !== i + 1)) {
    errors.body = "Variables must be numbered in sequence starting from {{$1}}.";
  }
  if (/^\s*\{\{[^}]+\}\}/.test(draft.body) || /\{\{[^}]+\}\}\s*$/.test(draft.body)) {
    errors.body = errors.body || "Meta rejects messages that start or end with a variable.";
  }

  if (draft.category === "marketing" && draft.pricing === "max_price") {
    const amt = parseFloat(draft.maxPrice.amount);
    if (!draft.maxPrice.amount) missing.push("maximum price");
    else if (!(amt > 0)) errors.maxPrice = "Enter a price greater than ₹0.";
  }

  if (draft.messageType !== "carousel") {
    if (draft.header.type === "text" && !draft.header.text.trim()) missing.push("header text");
    if (["image", "video", "document"].includes(draft.header.type) && !draft.header.mediaName) missing.push(`header ${draft.header.type}`);
    if (draft.buttons.some((b) => !b.label.trim())) missing.push("button labels");
    if (draft.buttons.some((b) => b.type === "url" && !/^https?:\/\/\S+\.\S+/.test(b.url))) missing.push("button URL");
    if (draft.buttons.some((b) => b.type === "phone" && !/^\d{7,15}$/.test(b.phone))) missing.push("phone number");
    if (draft.buttons.some((b) => b.type === "copy_code" && !b.code.trim())) missing.push("offer code");
  } else {
    if (draft.cards.length < 2) missing.push("at least 2 cards");
    if (draft.cards.some((c) => !c.mediaName)) missing.push(`card ${draft.cardMediaType}s`);
    if (draft.cards.some((c) => !c.body.trim())) missing.push("card text");
    if (draft.cards.some((c) => c.buttons.some((b) => !b.label.trim()))) missing.push("card button labels");
    if (draft.cards.some((c) => c.buttons.some((b) => b.type === "url" && !/^https?:\/\/\S+\.\S+/.test(b.url)))) missing.push("card button URLs");
    const shapes = new Set(draft.cards.map((c) => c.buttons.map((b) => b.type).join(",")));
    if (shapes.size > 1) errors.cards = "Every card must have the same number and type of buttons.";
  }

  return { missing: [...new Set(missing)], errors, valid: missing.length === 0 && Object.keys(errors).length === 0 };
}

// Mocked "AI assist" rewrites. Keeps existing {{$n}} placeholders.
export const AI_TONES = [
  { id: "friendly", label: "Friendly" },
  { id: "persuasive", label: "Persuasive" },
  { id: "urgent", label: "Urgent" },
  { id: "shorter", label: "Make it shorter" },
];

export function generateAiSuggestion({ tone, body, category, brief }) {
  const hasName = /\{\{\$1\}\}/.test(body);
  const nameVar = hasName ? "{{$1}}" : "there";
  const topic = brief?.trim() || (category === "utility" ? "your order update" : "our latest offer");
  if (category === "utility") {
    const map = {
      friendly: `Hi ${nameVar} 👋\n\nGood news! Here's ${topic}. We'll keep you posted at every step.\n\nThanks for shopping with us!`,
      persuasive: `Hi ${nameVar},\n\nHere's ${topic}. Track it anytime using the button below so you always know where things stand.`,
      urgent: `Hi ${nameVar}, *action needed* on ${topic}. Please review the details below at the earliest.`,
      shorter: `Hi ${nameVar}, here's ${topic}. Tap below for details.`,
    };
    return map[tone];
  }
  const map = {
    friendly: `Hey ${nameVar} 👋\n\nWe've picked something special just for you — ${topic}! 🎁\n\nTake a look whenever you're ready.`,
    persuasive: `Hi ${nameVar},\n\nThousands of shoppers already love it — now it's your turn. ${topic.charAt(0).toUpperCase() + topic.slice(1)} is waiting for you ✨\n\nDon't miss out!`,
    urgent: `⏰ Hurry ${nameVar}! ${topic.charAt(0).toUpperCase() + topic.slice(1)} ends *tonight*.\n\nGrab it before it's gone!`,
    shorter: `Hi ${nameVar}, ${topic} is live! Tap below to shop 🛍`,
  };
  return map[tone];
}

// ─── list-template ⇄ builder-draft conversion ─────────────────────
export const formatMaxPrice = (n) => (Number(n) % 1 === 0 ? `₹${Number(n)}` : `₹${Number(n).toFixed(2)}`);

const LIST_LANG_TO_ID = { english: "en", hindi: "hi", marathi: "mr", tamil: "ta", telugu: "te", bengali: "bn", gujarati: "gu", kannada: "kn" };

export function draftToListTemplate(draft, overrides = {}) {
  const lang = LANGUAGES.find((l) => l.id === draft.language)?.label || "English";
  const isCarousel = draft.messageType === "carousel";
  return {
    id: `custom_${Date.now()}`,
    name: draft.name,
    channel: "whatsapp",
    type: draft.category,
    status: "in_review",
    language: lang.split(" ")[0].toLowerCase(),
    category: PURPOSES.find((p) => p.id === draft.purpose)?.label,
    subcategory: MESSAGE_TYPES.find((m) => m.id === draft.messageType)?.label,
    pricing: draft.category === "marketing" && draft.pricing === "max_price" ? "max_price" : "default",
    templateId: draft.name,
    createdAt: new Date().toISOString().slice(0, 10),
    usedInFlows: 0,
    quality: { tier: "unknown", label: "Pending review", source: null },
    engagement: { score: null, readRate: null, trend: [] },
    analytics: null,
    maxPrice: draft.category === "marketing" && draft.pricing === "max_price"
      ? { country: draft.maxPrice.country, currency: "INR", perMessage: parseFloat(draft.maxPrice.amount) }
      : null,
    preview: {
      header: isCarousel || draft.header.type === "none" ? { type: "none" } : { type: draft.header.type, text: draft.header.text, url: draft.header.mediaUrl },
      body: draft.body,
      footer: isCarousel ? null : draft.footer || null,
      buttons: isCarousel ? [] : draft.buttons.map((b) => ({ type: b.type, label: b.label || (b.type === "copy_code" ? "Copy offer code" : "") })),
      variables: draft.variables,
    },
    draft, // kept so Edit / Duplicate reopen the builder exactly as submitted
    ...overrides,
  };
}

// Rebuilds a builder draft from a list template (exact if it carries `draft`, best-effort otherwise).
export function listTemplateToDraft(t) {
  if (t.draft) {
    const d = { ...DEFAULT_DRAFT, ...t.draft, maxPrice: { ...DEFAULT_DRAFT.maxPrice, ...t.draft.maxPrice } };
    // Older drafts stored max price as a message type.
    if (d.messageType === "max_price") return { ...d, messageType: "standard", pricing: "max_price" };
    return d;
  }
  const p = t.preview || {};
  // Named placeholders like {{customer.name}} become {{$n}} mapped to that attribute.
  const variables = {};
  let n = 0;
  const seen = {};
  const convert = (text) => (text || "").replace(/\{\{([^}]+)\}\}/g, (_, key) => {
    if (!seen[key]) {
      seen[key] = `$${++n}`;
      variables[seen[key]] = { attribute: attributeMeta(key) ? key : "", fallback: "" };
    }
    return `{{${seen[key]}}}`;
  });
  const headerType = p.header?.type || "none";
  return {
    ...DEFAULT_DRAFT,
    name: (t.name || "").toLowerCase().replace(/[^a-z0-9_]/g, "_"),
    language: LIST_LANG_TO_ID[t.language] || "en",
    category: t.type === "utility" ? "utility" : "marketing",
    messageType: "standard",
    pricing: t.maxPrice ? "max_price" : "default",
    maxPrice: t.maxPrice ? { country: t.maxPrice.country || "IN", amount: Number(t.maxPrice.perMessage).toFixed(2) } : DEFAULT_DRAFT.maxPrice,
    header: {
      type: ["text", "image", "video", "document"].includes(headerType) ? headerType : "none",
      text: headerType === "text" ? convert(p.header.text) : "",
      mediaUrl: p.header?.url || null,
      mediaName: ["image", "video", "document"].includes(headerType) ? `sample_${headerType}` : null,
    },
    body: convert(p.body),
    footer: p.footer || "",
    buttons: (p.buttons || []).map((b) => ({ ...newButton(BUTTON_TYPES.some((x) => x.id === b.type) ? b.type : "quick_reply"), label: b.label || "" })),
    variables,
  };
}
