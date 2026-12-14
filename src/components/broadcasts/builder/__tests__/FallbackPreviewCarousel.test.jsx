import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import CampaignContentPanel from "../CampaignContentPanel";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";
import { buildPreviewSlides, OPT_OUT_LINE } from "../FallbackLevels";

const primary = { name: "black_friday", category: "Utility", header: { type: "none" }, body: "Hi {{1}}", footer: "Shop now", buttons: [] };
const sms = { id: "sms_001", name: "product", body: "Hurry, almost sold out!" };

describe("fallback previews", () => {
  test("category-change fallbacks are skipped for a non-Utility primary, and never auto-duplicate", () => {
    const fallbacks = { categoryChange: { enabled: true, levels: [{ id: "a", channel: "whatsapp", mode: "duplicate" }, { id: "b", channel: "sms", template: sms }] } };
    expect(buildPreviewSlides({ template: { ...primary, category: "Marketing" }, fallbacks }).map((s) => s.label)).toEqual(["Primary"]);
    expect(buildPreviewSlides({ template: primary, fallbacks }).map((s) => s.label)).toEqual(["Primary", "Category change · Fallback 2"]);
  });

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

  test("right panel: type tabs reach primary and each fallback type in one click; a stepper walks each type in order", () => {
    useBroadcastBuilderStore.getState().reset();
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const id = useBroadcastBuilderStore.getState().sequence[0].id;
    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, { template: primary });
    const { rerender } = render(<CampaignContentPanel step={useBroadcastBuilderStore.getState().sequence[0]} />);
    expect(screen.queryByTestId("preview-carousel")).not.toBeInTheDocument();

    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, {
      fallbacks: { categoryChange: { enabled: true, levels: [{ id: "a", channel: "sms", template: sms }, { id: "b", channel: "whatsapp", template: { ...primary, name: "ofd_2" } }] }, templatePaused: { enabled: true, levels: [{ id: "c", channel: "whatsapp", mode: "duplicate" }] } },
    });
    rerender(<CampaignContentPanel step={useBroadcastBuilderStore.getState().sequence[0]} />);
    expect(screen.getByTestId("preview-group-primary")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
    expect(screen.queryByTestId("preview-stepper")).not.toBeInTheDocument();
    expect(screen.getByTestId("preview-group-categoryChange")).toHaveTextContent("Category change2");
    expect(screen.getByTestId("preview-group-templatePaused")).toHaveTextContent("Template paused1");

    // one click to a fallback type, then step through its fallbacks in order
    fireEvent.click(screen.getByTestId("preview-group-categoryChange"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 1 · 1 of 2");
    expect(screen.getByTestId("text-template-preview")).toHaveTextContent("Hurry, almost sold out!");
    expect(screen.getByTestId("preview-prev")).toBeDisabled();
    fireEvent.click(screen.getByTestId("preview-next"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 2 · 2 of 2");
    expect(screen.getByTestId("preview-next")).toBeDisabled();
    fireEvent.click(screen.getByTestId("preview-step-1"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 1 · 1 of 2");

    fireEvent.click(screen.getByTestId("preview-group-templatePaused"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 1 · Auto duplicate · 1 of 1");

    // back to the primary in one click
    fireEvent.click(screen.getByTestId("preview-group-primary"));
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
  });
});
