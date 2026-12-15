import React, { useState } from "react";
import { MessageSquareDashed, Send } from "lucide-react";
import TestModeModal from "./TestModeModal";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";
import TemplatePreview from "@/components/flows/builder/nodes/WhatsAppNode/TemplatePreview";
import UnifiedTemplateModal from "@/components/flows/builder/nodes/WhatsAppNode/UnifiedTemplateModal";
import TemplateSetupView from "@/components/flows/builder/nodes/WhatsAppNode/TemplateSetupView";
import { renderWhatsAppCardPreview } from "@/components/flows/builder/nodes/WhatsAppNode/WhatsAppRightPanel";
import { MaxPriceSummary, MaxPricePill } from "@/components/templates/whatsapp/MiniTemplatePreview";
import { EstimatedResults } from "@/components/templates/whatsapp/MaxPriceSection";
import { formatINR } from "@/components/templates/whatsapp/templateUtils";
import { buildPreviewSlides, PreviewCarousel, SwipeArea, FallbackSlideView, FallbackTemplatePicker } from "./FallbackLevels";

const PRICING_LABEL = "Broadcast";

// Estimates for the price actually sent to Meta: the template max, or this send's custom max price.
function MaxPriceEstimate({ maxPrice, multiplier }) {
  if (!maxPrice) return null;
  const base = Number(maxPrice.perMessage);
  const m = typeof multiplier === "number" ? multiplier : 1;
  const bid = base * m;
  const caption = m === 1
    ? `For the template max of ${formatINR(base)} per message`
    : `For a custom max of ${formatINR(bid)} per message`;
  return <EstimatedResults amount={bid} caption={caption} className="mt-3" />;
}

const linkBtn = "text-[11px] font-semibold text-primary hover:underline";

// Right panel: reserved for the template preview. Templates are picked in the
// same gallery → setup (→ max pricing) modal the flow builder uses.
export default function CampaignContentPanel({ step }) {
  const updateStepChannelConfig = useBroadcastBuilderStore((s) => s.updateStepChannelConfig);
  const picker = useBroadcastBuilderStore((s) => s.templatePicker);
  const setPicker = useBroadcastBuilderStore((s) => s.setTemplatePicker);
  const [slideIndex, setSlideIndex] = useState(0);
  const [fallbackPicker, setFallbackPicker] = useState(null); // { trigger, index, mode }
  const [testing, setTesting] = useState(null); // { templateName, label }

  if (!step) {
    return <div className="w-[340px] shrink-0 bg-white p-4" data-testid="campaign-content-panel" />;
  }

  if (step.channel !== "whatsapp") {
    return (
      <div className="w-[340px] shrink-0 bg-white p-4" data-testid="campaign-content-panel">
        <h3 className="text-[13px] font-semibold text-text-primary mb-3">Broadcast Content</h3>
        <div className="text-[12px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          NO TEMPLATE SELECTED
        </div>
      </div>
    );
  }

  const cc = step.channel_config || {};
  const template = cc.template;
  const savedTemplate = template ? { ...template, variableMap: cc.variableMap || template.variableMap || {} } : null;

  const handleModalSave = (tpl) => {
    const { variableMap, personalization, bidMultiplier, ...templateFields } = tpl;
    updateStepChannelConfig(step.id, {
      template: templateFields,
      variableMap: variableMap || {},
      personalization: personalization || null,
      bidMultiplier: templateFields.maxPrice ? bidMultiplier : undefined,
    });
    setPicker(null);
  };

  const slides = buildPreviewSlides(cc);
  const slide = slides[slideIndex] && slideIndex > 0 ? slides[slideIndex] : null;
  // The template on screen (primary or a fallback), for "Test now". Placeholders have nothing to test.
  const shown = slides[Math.min(slideIndex, slides.length - 1)] || (template && { label: "Primary", template });
  const testTarget = shown && !shown.empty && shown.template
    ? { templateName: shown.auto ? `Copy of ${shown.template.name}` : shown.template.name, label: shown.label === "Primary" || !shown.label ? "Primary" : shown.label }
    : null;
  const isSetup = typeof picker === "string" && picker.startsWith("setup");

  return (
    <div className="w-[340px] shrink-0 bg-white p-4 overflow-y-auto" data-testid="campaign-content-panel">
      <h3 className="text-[13px] font-semibold text-text-primary mb-3">Template preview</h3>

      {template && (
      <SwipeArea
        count={slides.length}
        index={Math.min(slideIndex, slides.length - 1)}
        onIndex={setSlideIndex}
        header={<PreviewCarousel slides={slides} index={Math.min(slideIndex, slides.length - 1)} onIndex={setSlideIndex} />}
      >
      {slide ? (
        <div data-testid="fallback-preview-mode">
          <FallbackSlideView slide={slide} cc={cc} patch={(p) => updateStepChannelConfig(step.id, p)} onOpenPicker={setFallbackPicker} />
        </div>
      ) : (
        <div data-testid="template-preview-mode">
          <div className="flex items-center gap-2 mb-3">
            <span className="flex-1 min-w-0 text-[12px] font-semibold text-text-primary truncate" title={template.name}>{template.name}</span>
            <MaxPricePill maxPrice={template.maxPrice} />
            <button type="button" data-testid="edit-template-btn" onClick={() => setPicker("edit-existing")} className="text-[11px] text-text-secondary font-medium">
              Edit
            </button>
            <button type="button" data-testid="change-template-btn" onClick={() => setPicker("browse")} className={linkBtn}>
              Change
            </button>
          </div>
          <TemplatePreview template={template} variableMap={cc.variableMap || template.variableMap || {}} />
          <div className="mt-3 space-y-2" data-testid="template-setup-summary">
            <MaxPriceSummary maxPrice={template.maxPrice} multiplier={cc.bidMultiplier} />
            <div className="flex gap-3">
              <button type="button" data-testid="edit-personalisation" onClick={() => setPicker("setup")} className={linkBtn}>
                Edit personalisation
              </button>
              {template.maxPrice && (
                <button type="button" data-testid="edit-max-pricing" onClick={() => setPicker("setup-pricing")} className={linkBtn}>
                  Edit max pricing
                </button>
              )}
            </div>
          </div>
          <MaxPriceEstimate maxPrice={template.maxPrice} multiplier={cc.bidMultiplier} />
        </div>
      )}
      </SwipeArea>
      )}
      {testTarget && (
        <button
          type="button"
          data-testid="test-now-btn"
          onClick={() => setTesting(testTarget)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-primary/40 bg-white px-3 py-2 text-[12px] font-medium text-primary hover:bg-primary/5"
        >
          <Send size={13} />
          Test now
        </button>
      )}
      <TestModeModal open={!!testing} onClose={() => setTesting(null)} templateName={testing?.templateName} label={testing?.label} />
      {!template && (
        <div
          data-testid="template-preview-empty"
          className="flex flex-col items-center justify-center text-center rounded-lg border-[1.5px] border-dashed border-border bg-slate-50 px-4 py-10"
        >
          <MessageSquareDashed className="w-8 h-8 text-text-muted mb-2" />
          <div className="text-[13px] font-semibold text-text-primary">No template selected</div>
          <p className="text-[11.5px] text-text-muted mt-1 mb-4">Pick a template from the gallery. Its preview will show here.</p>
          <button
            type="button"
            data-testid="select-template-btn"
            onClick={() => setPicker("browse")}
            className="px-4 py-2 rounded-md bg-primary text-white text-[12px] font-medium"
          >
            Select template
          </button>
        </div>
      )}

      {fallbackPicker && (
        <FallbackTemplatePicker
          cc={cc}
          patch={(p) => updateStepChannelConfig(step.id, p)}
          picker={fallbackPicker}
          onClose={() => setFallbackPicker(null)}
          pricingLabel={PRICING_LABEL}
        />
      )}

      {picker && (
        <UnifiedTemplateModal
          open
          styleId="standard"
          styleLabel="Template"
          initialTemplate={picker === "edit-existing" ? savedTemplate : null}
          onSave={handleModalSave}
          onClose={() => setPicker(null)}
          renderCardPreview={renderWhatsAppCardPreview}
          renderSetup={(props) => (
            <TemplateSetupView
              {...props}
              pricingLabel={PRICING_LABEL}
              initialStep={picker === "setup-pricing" ? "pricing" : "personalise"}
              saved={isSetup ? { ...(cc.personalization || {}), bidMultiplier: cc.bidMultiplier } : null}
            />
          )}
          initialSetupTemplate={isSetup ? savedTemplate : null}
        />
      )}
    </div>
  );
}
