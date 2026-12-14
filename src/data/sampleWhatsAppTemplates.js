// Sample WhatsApp templates: 5 Utility "out for delivery" (no header) and 5 Marketing "Black Friday" (image header).
// Exported in both shapes, like maxPriceSampleTemplates.js:
//   SAMPLE_WHATSAPP_TEMPLATES      → /templates page + campaign/broadcast catalogs (Templates-page list shape)
//   SAMPLE_WHATSAPP_FLOW_TEMPLATES → template gallery in journeys, campaigns and broadcasts (flow-builder shape)
import { DEFAULT_DRAFT, draftToListTemplate, newButton } from "@/components/templates/whatsapp/templateUtils";

const btn = (type, fields) => ({ ...newButton(type), ...fields });
const NAME = { attribute: "customer.firstName", fallback: "there" };
const ORDER = { attribute: "order.id", fallback: "your order" };
const noHeader = { type: "none", text: "", mediaUrl: null, mediaName: null };
const image = (url, name) => ({ type: "image", text: "", mediaUrl: url, mediaName: name });

const utility = (name, body, buttons, footer = "") => ({
  ...DEFAULT_DRAFT,
  purpose: "journeys",
  name,
  language: "en",
  category: "utility",
  messageType: "standard",
  header: noHeader,
  body,
  footer,
  buttons,
  variables: { $1: NAME, $2: ORDER },
});

const marketing = (name, imgUrl, body, buttons) => ({
  ...DEFAULT_DRAFT,
  purpose: "broadcast",
  name,
  language: "en",
  category: "marketing",
  messageType: "standard",
  header: image(imgUrl, `${name}.png`),
  body,
  footer: "Reply STOP to unsubscribe",
  buttons,
  variables: { $1: NAME },
});

const img = (bg, fg, text) => `https://placehold.co/600x300/${bg}/${fg}/png?text=${encodeURIComponent(text).replace(/%20/g, "+")}`;

const DRAFTS = [
  utility(
    "out_for_delivery_update",
    "Hi {{$1}}, your order {{$2}} is out for delivery today 🚚\n\nPlease keep your phone handy so our delivery partner can reach you.",
    [btn("quick_reply", { label: "Track order" })],
    "Need help? Reply to this message.",
  ),
  utility(
    "out_for_delivery_cod_reminder",
    "Hi {{$1}}, order {{$2}} is out for delivery and will reach you today.\n\nIt's a Cash on Delivery order, so please keep the exact amount ready.",
    [btn("quick_reply", { label: "Got it" }), btn("quick_reply", { label: "Reschedule" })],
  ),
  utility(
    "out_for_delivery_eta",
    "Hello {{$1}}! Your order {{$2}} is on its way and should arrive in the next few hours ⏱",
    [btn("url", { label: "Live tracking", urlType: "static", url: "https://track.example.com" })],
  ),
  utility(
    "out_for_delivery_address_check",
    "Hi {{$1}}, order {{$2}} is out for delivery.\n\nIs your delivery address still correct? Reply below so it reaches you without delay.",
    [btn("quick_reply", { label: "Address is correct" }), btn("quick_reply", { label: "Change address" })],
  ),
  utility(
    "out_for_delivery_otp_ready",
    "Hi {{$1}}, your order {{$2}} is out for delivery today.\n\nPlease share the delivery OTP with our partner only when you receive the package.",
    [btn("quick_reply", { label: "Contact support" })],
    "Never share your OTP over a call.",
  ),
  marketing(
    "black_friday_early_access",
    img("111827", "F59E0B", "BLACK FRIDAY · EARLY ACCESS"),
    "Hey {{$1}}, Black Friday is here early for you 🖤\n\nGet *up to 60% off* sitewide before the sale opens to everyone. Early access ends tonight!",
    [btn("url", { label: "Shop early access", urlType: "static", url: "https://store.example.com/black-friday" })],
  ),
  marketing(
    "black_friday_flat_50",
    img("0F172A", "FFFFFF", "FLAT 50% OFF · BLACK FRIDAY"),
    "{{$1}}, our biggest sale of the year is LIVE ⚡\n\n*Flat 50% off* on bestsellers this Black Friday. Use code BF50 at checkout.",
    [btn("copy_code", { code: "BF50" }), btn("url", { label: "Shop now", urlType: "static", url: "https://store.example.com/sale" })],
  ),
  marketing(
    "black_friday_bogo",
    img("7C2D12", "FDE68A", "BUY 1 GET 1 FREE"),
    "Hi {{$1}}! Black Friday deal alert 🛍\n\n*Buy 1, Get 1 FREE* on all skincare, today only. Stock up on your favourites before they sell out.",
    [btn("url", { label: "Grab the deal", urlType: "static", url: "https://store.example.com/bogo" })],
  ),
  marketing(
    "black_friday_last_hours",
    img("991B1B", "FFFFFF", "LAST FEW HOURS"),
    "{{$1}}, only a few hours left ⏰\n\nOur Black Friday prices disappear at midnight. Don't miss *extra 20% off* on your cart.",
    [btn("url", { label: "Checkout now", urlType: "static", url: "https://store.example.com/cart" }), btn("quick_reply", { label: "Not interested" })],
  ),
  marketing(
    "black_friday_free_gift",
    img("312E81", "C7D2FE", "FREE GIFT ON EVERY ORDER"),
    "Hi {{$1}}, this Black Friday every order comes with a *free gift* 🎁\n\nShop any product today and we'll add a surprise to your box.",
    [btn("url", { label: "Shop & get gift", urlType: "static", url: "https://store.example.com/gift" })],
  ),
];

export const SAMPLE_WHATSAPP_TEMPLATES = DRAFTS.map((draft, i) =>
  draftToListTemplate(draft, {
    id: `sample_${i < 5 ? "util" : "mkt"}_${(i % 5) + 1}`,
    status: "active",
    createdAt: "2026-12-10",
    templateId: draft.name,
    quality: { tier: "high", label: "High quality", source: "Meta" },
  }),
);

// Flow-builder shape: same content, image URL kept on header.url so previews and setup keep the image.
const FLOW_BTN_TYPE = { url: "URL", quick_reply: "QUICK_REPLY", phone: "PHONE_NUMBER", copy_code: "COPY_CODE" };

export const SAMPLE_WHATSAPP_FLOW_TEMPLATES = SAMPLE_WHATSAPP_TEMPLATES.map((t) => {
  const label = t.draft.category === "utility" ? "Utility" : "Marketing";
  const h = t.draft.header;
  return {
    id: `tpl_${t.id}`,
    name: t.name,
    type: label,
    status: "Active",
    language: "en",
    category: label,
    header: h.type === "image" ? { type: "image", url: h.mediaUrl, bg: "#111827" } : { type: "none" },
    body: t.draft.body,
    footer: t.draft.footer,
    buttons: t.draft.buttons.map((b) => ({ type: FLOW_BTN_TYPE[b.type], label: b.label, ...(b.url ? { url: b.url } : {}), ...(b.code ? { code: b.code } : {}) })),
    variables: [],
    variableMap: Object.fromEntries(Object.entries(t.draft.variables).map(([k, v]) => [k, [v.attribute]])),
    lastUpdated: t.createdAt,
  };
});
