import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import CampaignContentPanel from "../CampaignContentPanel";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";
import { buildPreviewSlides, OPT_OUT_LINE } from "../FallbackLevels";

const primary = { name: "black_friday", header: { type: "none" }, body: "Hi {{1}}", footer: "Shop now", buttons: [] };
const sms = { id: "sms_001", name: "product", body: "Hurry, almost sold out!" };

describe("fallback previews", () => {
  test("slides: primary, then each fallback that has a template or is an auto-duplicate (opt-out footer)", () => {
    const slides = buildPreviewSlides({
      template: primary,
      fallbacks: {
        categoryChange: { enabled: true, levels: [{ id: "a", channel: "sms", template: sms }, { id: "b", channel: "whatsapp", template: null }] },
        templatePaused: { enabled: true, levels: [{ id: "c", channel: "whatsapp", mode: "duplicate" }, { id: "d", channel: "sms", template: sms }] },
      },
    });
    expect(slides.map((s) => s.label)).toEqual(["Primary", "Category change · Fallback 1", "Template paused · Fallback 1 · Auto duplicate", "Template paused · Fallback 2"]);
    expect(slides[2].template.footer).toBe(`Shop now · ${OPT_OUT_LINE}`);
  });

  test("right panel swipes between previews with ‹ › and shows no carousel for a single template", () => {
    useBroadcastBuilderStore.getState().reset();
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const id = useBroadcastBuilderStore.getState().sequence[0].id;
    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, { template: primary });
    const { rerender } = render(<CampaignContentPanel step={useBroadcastBuilderStore.getState().sequence[0]} />);
    expect(screen.queryByTestId("preview-carousel")).not.toBeInTheDocument();

    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, {
      fallbacks: { categoryChange: { enabled: true, levels: [{ id: "a", channel: "sms", template: sms }] } },
    });
    rerender(<CampaignContentPanel step={useBroadcastBuilderStore.getState().sequence[0]} />);
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Primary");
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("preview-next"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Category change · Fallback 1");
    expect(screen.getByTestId("text-template-preview")).toHaveTextContent("Hurry, almost sold out!");
    fireEvent.click(screen.getByTestId("preview-next"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Primary");
  });
});
