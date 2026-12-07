// Sample WhatsApp marketing templates that use "Set maximum price".
// Only merged into the /templates page list — kept out of mockTemplates.js so the
// campaign/broadcast template catalogs (which read MOCK_TEMPLATES) are unaffected.
import { DEFAULT_DRAFT, draftToListTemplate, newButton } from "@/components/templates/whatsapp/templateUtils";

const btn = (type, fields) => ({ ...newButton(type), ...fields });

const festiveDraft = {
  ...DEFAULT_DRAFT,
  purpose: "broadcast",
  name: "festive_sale_max_price",
  language: "en",
  category: "marketing",
  messageType: "standard",
  pricing: "max_price",
  maxPrice: { country: "IN", amount: "1.00" },
  header: { type: "text", text: "Festive Sale is LIVE 🎉", mediaUrl: null, mediaName: null },
  body: "Hi {{$1}}, the biggest sale of the season at {{$2}} is here!\n\nGet *flat 30% off* on everything with code FEST30. Valid till midnight ⏰",
  footer: "Reply STOP to unsubscribe",
  buttons: [
    btn("url", { label: "Shop now", urlType: "static", url: "https://avimee.com/sale" }),
    btn("copy_code", { code: "FEST30" }),
  ],
  variables: {
    $1: { attribute: "customer.firstName", fallback: "there" },
    $2: { attribute: "store.name", fallback: "our store" },
  },
};

const restockDraft = {
  ...DEFAULT_DRAFT,
  purpose: "journeys",
  name: "back_in_stock_max_price",
  language: "en",
  category: "marketing",
  messageType: "standard",
  pricing: "max_price",
  maxPrice: { country: "IN", amount: "0.80" },
  header: { type: "none", text: "", mediaUrl: null, mediaName: null },
  body: "Good news {{$1}}! {{$2}} is back in stock 🛍\n\nIt sold out fast last time — grab yours before it's gone.",
  footer: "",
  buttons: [
    btn("url", { label: "Buy now", urlType: "static", url: "https://avimee.com/rosemary" }),
    btn("quick_reply", { label: "Not interested" }),
  ],
  variables: {
    $1: { attribute: "customer.firstName", fallback: "there" },
    $2: { attribute: "product.name", fallback: "Your favourite product" },
  },
};

export const MAX_PRICE_SAMPLE_TEMPLATES = [
  draftToListTemplate(festiveDraft, {
    id: "mp1",
    status: "active",
    createdAt: "2026-11-28",
    templateId: "festive_sale_max_price",
    usedInFlows: 2,
    quality: { tier: "high", label: "High quality", source: "Meta" },
    engagement: { score: 79, readRate: 66.4, trend: [58, 61, 63, 64, 66, 65, 66] },
    analytics: {
      sent: 12400,
      delivered: { count: 9672, pct: 78.0 },
      read: { count: 6422, pct: 66.4 },
      clicked: [{ label: "Shop now", count: 1488, pct: 15.38 }],
    },
  }),
  draftToListTemplate(restockDraft, {
    id: "mp2",
    status: "in_review",
    createdAt: "2026-12-02",
    templateId: "back_in_stock_max_price",
  }),
];

// Same samples in the flow-builder template shape (WhatsApp node / UnifiedTemplateModal).
const FLOW_BTN_TYPE = { url: "URL", quick_reply: "QUICK_REPLY", phone: "PHONE_NUMBER", copy_code: "COPY_CODE" };
const STATUS_LABEL = { active: "Active", in_review: "In Review" };

export const MAX_PRICE_FLOW_TEMPLATES = MAX_PRICE_SAMPLE_TEMPLATES.map((t) => ({
  id: `tpl_${t.id}`,
  name: t.name,
  type: "Marketing",
  status: STATUS_LABEL[t.status] || t.status,
  language: t.draft.language,
  category: "Marketing",
  header: t.draft.header.type === "none" ? { type: "none" } : { type: t.draft.header.type, text: t.draft.header.text },
  body: t.draft.body,
  footer: t.draft.footer,
  buttons: t.draft.buttons.map((b) => ({ type: FLOW_BTN_TYPE[b.type], label: b.label, ...(b.url ? { url: b.url } : {}), ...(b.code ? { code: b.code } : {}) })),
  variables: [],
  variableMap: Object.fromEntries(Object.entries(t.draft.variables).map(([k, v]) => [k, [v.attribute]])),
  maxPrice: t.maxPrice,
  lastUpdated: t.createdAt,
}));
