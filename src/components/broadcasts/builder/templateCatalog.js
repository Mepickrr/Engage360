import { MOCK_TEMPLATES } from "@/data/mockTemplates";
import { MAX_PRICE_SAMPLE_TEMPLATES } from "@/data/maxPriceSampleTemplates";
import { SAMPLE_WHATSAPP_TEMPLATES } from "@/data/sampleWhatsAppTemplates";

// Max-price marketing samples first so they're easy to find in the gallery.
export const WHATSAPP_CATALOG_TEMPLATES = [
  ...MAX_PRICE_SAMPLE_TEMPLATES,
  ...MOCK_TEMPLATES.filter((t) => t.channel === "whatsapp"),
  ...SAMPLE_WHATSAPP_TEMPLATES,
];

const BUTTON_TYPE_MAP = { url: "URL", quick_reply: "QUICK_REPLY", phone: "PHONE_NUMBER", copy_code: "COPY_CODE" };
const TYPE_LABEL_MAP = { marketing: "Marketing", utility: "Utility", authentication: "Authentication" };
const STATUS_LABEL_MAP = {
  active: "Active",
  draft: "Draft",
  rejected: "Rejected",
  in_review: "In Review",
  disabled: "Disabled",
  paused: "Paused",
};

export function mapCatalogTemplateToDraft(entry) {
  return {
    id: entry.id,
    name: entry.name,
    category: entry.category,
    language: entry.language,
    type: TYPE_LABEL_MAP[entry.type] || entry.type,
    status: STATUS_LABEL_MAP[entry.status] || entry.status,
    header: entry.preview.header,
    body: entry.preview.body,
    footer: entry.preview.footer,
    buttons: (entry.preview.buttons || []).map((b) => ({
      type: BUTTON_TYPE_MAP[b.type] || b.type,
      label: b.label,
      url: b.url,
    })),
    variables: [],
    // Max-price templates: keep the price + sample variable mapping for previews and the bid multiplier.
    ...(entry.maxPrice ? { maxPrice: entry.maxPrice } : {}),
    ...(entry.preview.variables
      ? { variableMap: Object.fromEntries(Object.entries(entry.preview.variables).map(([k, v]) => [k, [v.attribute]])) }
      : {}),
  };
}
