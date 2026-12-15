import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import CampaignContentPanel from "../CampaignContentPanel";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";
import { buildPreviewSlides, OPT_OUT_LINE } from "../FallbackLevels";

// Stand-in for the gallery modal: records which template it was opened for and saves a picked one.
jest.mock("@/components/flows/builder/nodes/WhatsAppNode/UnifiedTemplateModal", () => {
  const R = require("react");
  return function MockModal(props) {
    return R.createElement("button", {
      "data-testid": "mock-gallery-save",
      "data-setup": props.initialSetupTemplate ? props.initialSetupTemplate.name : "",
      onClick: () => props.onSave({ name: "picked_tpl", header: { type: "none" }, body: "Picked", buttons: [], variableMap: { 1: "first_name" } }),
    }, "save");
  };
});

const primary = { name: "black_friday", category: "Utility", header: { type: "none" }, body: "Hi {{1}}", footer: "Shop now", buttons: [] };
const sms = { id: "sms_001", name: "product", body: "Hurry, almost sold out!" };

describe("fallback previews", () => {
  test("category-change fallbacks are skipped for a non-Utility primary, and never auto-duplicate (an empty one is a placeholder)", () => {
    const fallbacks = { categoryChange: { enabled: true, levels: [{ id: "a", channel: "whatsapp", mode: "duplicate" }, { id: "b", channel: "sms", template: sms }] } };
    expect(buildPreviewSlides({ template: { ...primary, category: "Marketing" }, fallbacks }).map((s) => s.label)).toEqual(["Primary"]);
    expect(buildPreviewSlides({ template: primary, fallbacks }).map((s) => s.label)).toEqual(["Primary", "Category change · Fallback 1", "Category change · Fallback 2"]);
    expect(buildPreviewSlides({ template: primary, fallbacks })[1].empty).toBe(true);
  });

  test("slides: primary, then every fallback in order; auto-duplicate gets the opt-out footer, empty ones are placeholders", () => {
    const slides = buildPreviewSlides({
      template: primary,
      fallbacks: {
        categoryChange: { enabled: true, levels: [{ id: "a", channel: "sms", template: sms }, { id: "b", channel: "whatsapp", template: null }] },
        templatePaused: { enabled: true, levels: [{ id: "c", channel: "whatsapp", mode: "duplicate" }, { id: "d", channel: "sms", template: sms }] },
      },
    });
    expect(slides.map((s) => s.label)).toEqual(["Primary", "Category change · Fallback 1", "Category change · Fallback 2", "Template paused · Fallback 1 · Auto duplicate", "Template paused · Fallback 2"]);
    expect(slides[2]).toMatchObject({ empty: true, trigger: "categoryChange", index: 1 });
    expect(slides[3].template.footer).toBe(`Shop now · ${OPT_OUT_LINE}`);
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
    expect(screen.getByTestId("preview-step-primary")).toBeInTheDocument();
    expect(screen.getByTestId("preview-prev")).toBeDisabled();
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent(/^Primary$/);
    expect(screen.getByTestId("preview-group-categoryChange")).toHaveTextContent("Category change2");
    expect(screen.getByTestId("preview-group-templatePaused")).toHaveTextContent("Template paused1");

    // one click to a fallback type, then step through its fallbacks in order
    fireEvent.click(screen.getByTestId("preview-group-categoryChange"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 1 · 1 of 2");
    expect(screen.getByTestId("text-template-preview")).toHaveTextContent("Hurry, almost sold out!");
    expect(screen.getByTestId("preview-prev")).toHaveAttribute("aria-label", "Previous: Primary");
    fireEvent.click(screen.getByTestId("preview-next"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 2 · 2 of 2");
    expect(screen.getByTestId("preview-next")).toHaveAttribute("aria-label", "Next: Template paused · Fallback 1");
    fireEvent.click(screen.getByTestId("preview-step-1"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 1 · 1 of 2");

    fireEvent.click(screen.getByTestId("preview-group-templatePaused"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 1 · Auto duplicate · 1 of 1");

    // back to the primary in one click
    fireEvent.click(screen.getByTestId("preview-group-primary"));
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
  });

  test("the whole preview (header + template) swipes through every slide in order, crossing types", () => {
    useBroadcastBuilderStore.getState().reset();
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const id = useBroadcastBuilderStore.getState().sequence[0].id;
    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, {
      template: primary,
      fallbacks: { categoryChange: { enabled: true, levels: [{ id: "a", channel: "sms", template: sms }, { id: "b", channel: "whatsapp", template: { ...primary, name: "ofd_2" } }] }, templatePaused: { enabled: true, levels: [{ id: "c", channel: "whatsapp", mode: "duplicate" }] } },
    });
    render(<CampaignContentPanel step={useBroadcastBuilderStore.getState().sequence[0]} />);
    const track = screen.getByTestId("preview-swipe-track");
    const swipe = (el, from, to) => {
      fireEvent.touchStart(el, { touches: [{ clientX: from }] });
      fireEvent.touchMove(el, { touches: [{ clientX: to }] });
      fireEvent.touchEnd(el, { changedTouches: [{ clientX: to }] });
    };
    const label = () => screen.queryByTestId("preview-slide-label")?.textContent;

    // swipe on the template: Primary → Category change 1 → 2 → Template paused 1 (crosses types)
    swipe(track, 200, 100);
    expect(screen.getByTestId("preview-group-categoryChange")).toHaveAttribute("aria-selected", "true");
    expect(label()).toContain("Fallback 1 · 1 of 2");
    swipe(track, 200, 100);
    expect(label()).toContain("Fallback 2 · 2 of 2");
    // swipe on the header works too
    swipe(screen.getByTestId("preview-carousel"), 200, 100);
    expect(screen.getByTestId("preview-group-templatePaused")).toHaveAttribute("aria-selected", "true");
    // last slide: further left swipes stay put; a short drag does nothing
    swipe(track, 200, 100);
    expect(label()).toContain("Auto duplicate · 1 of 1");
    swipe(track, 100, 120);
    expect(label()).toContain("Auto duplicate · 1 of 1");

    // mouse drag back one; the click that ends a drag doesn't trigger a tab
    fireEvent.mouseDown(track, { button: 0, clientX: 100 });
    fireEvent.mouseMove(window, { clientX: 220 });
    fireEvent.mouseUp(window, { clientX: 220 });
    expect(label()).toContain("Fallback 2 · 2 of 2");

    // trackpad two-finger swipe and arrow keys
    const area = screen.getByTestId("preview-swipe-area");
    fireEvent.wheel(area, { deltaX: -60, deltaY: 0 });
    expect(label()).toContain("Fallback 1 · 1 of 2");
    fireEvent.keyDown(area, { key: "ArrowLeft" });
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
    fireEvent.keyDown(area, { key: "ArrowLeft" });
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
    fireEvent.keyDown(area, { key: "ArrowRight" });
    expect(label()).toContain("Fallback 1 · 1 of 2");
  });

  test("fallback slides can be changed from the preview; an empty fallback shows the Select template placeholder", () => {
    useBroadcastBuilderStore.getState().reset();
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const id = useBroadcastBuilderStore.getState().sequence[0].id;
    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, {
      template: primary,
      fallbacks: { categoryChange: { enabled: true, levels: [
        { id: "a", channel: "whatsapp", template: { ...primary, name: "ofd_2" } },
        { id: "b", channel: "whatsapp", template: null },
        { id: "c", channel: "sms", template: null },
      ] }, templatePaused: { enabled: true, levels: [{ id: "d", channel: "whatsapp", mode: "duplicate" }] } },
    });
    const get = () => useBroadcastBuilderStore.getState().sequence[0];
    const { rerender } = render(<CampaignContentPanel step={get()} />);
    const r = () => rerender(<CampaignContentPanel step={get()} />);

    fireEvent.click(screen.getByTestId("preview-group-categoryChange"));
    expect(screen.getByTestId("preview-group-categoryChange")).toHaveTextContent("Category change3");
    expect(screen.getByTestId("fallback-slide-header")).toHaveTextContent("ofd_2");
    expect(screen.getByTestId("fallback-slide-edit")).toBeInTheDocument();
    // Edit opens setup for this fallback's template
    fireEvent.click(screen.getByTestId("fallback-slide-edit"));
    expect(screen.getByTestId("mock-gallery-save")).toHaveAttribute("data-setup", "ofd_2");
    // Change: pick another template from the gallery → written to this fallback level only
    fireEvent.click(screen.getByTestId("fallback-slide-change"));
    expect(screen.getByTestId("mock-gallery-save")).toHaveAttribute("data-setup", "");
    fireEvent.click(screen.getByTestId("mock-gallery-save"));
    r();
    const cat = get().channel_config.fallbacks.categoryChange.levels;
    expect(cat[0]).toMatchObject({ mode: "select", template: { name: "picked_tpl" }, variableMap: { 1: "first_name" } });
    expect(get().channel_config.template.name).toBe("black_friday");
    expect(screen.getByTestId("fallback-slide-header")).toHaveTextContent("picked_tpl");

    // empty WhatsApp fallback → Select template from the placeholder
    fireEvent.click(screen.getByTestId("preview-step-2"));
    fireEvent.click(screen.getByTestId("fallback-slide-select"));
    fireEvent.click(screen.getByTestId("mock-gallery-save"));
    r();
    expect(get().channel_config.fallbacks.categoryChange.levels[1].template.name).toBe("picked_tpl");

    // auto duplicate → "Use another template" switches that fallback to a picked template
    fireEvent.click(screen.getByTestId("preview-group-templatePaused"));
    expect(screen.getByTestId("fallback-slide-header")).toHaveTextContent("Copy of black_friday");
    expect(screen.queryByTestId("fallback-slide-edit")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("fallback-slide-change"));
    fireEvent.click(screen.getByTestId("mock-gallery-save"));
    r();
    expect(get().channel_config.fallbacks.templatePaused.levels[0]).toMatchObject({ mode: "select", template: { name: "picked_tpl" } });
  });

  test("empty WhatsApp fallback: placeholder with Select template; empty SMS fallback: pick from the dropdown in place", () => {
    useBroadcastBuilderStore.getState().reset();
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const id = useBroadcastBuilderStore.getState().sequence[0].id;
    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, {
      template: primary,
      fallbacks: { categoryChange: { enabled: true, levels: [{ id: "b", channel: "whatsapp", template: null }, { id: "c", channel: "sms", template: null }] } },
    });
    const get = () => useBroadcastBuilderStore.getState().sequence[0];
    const { rerender } = render(<CampaignContentPanel step={get()} />);
    const r = () => rerender(<CampaignContentPanel step={get()} />);

    fireEvent.click(screen.getByTestId("preview-group-categoryChange"));
    expect(screen.getByTestId("preview-slide-label")).toHaveTextContent("Fallback 1 · No template · 1 of 2");
    expect(screen.getByTestId("fallback-slide-empty")).toHaveTextContent("Pick a template for Fallback 1");
    expect(screen.getByTestId("fallback-slide-select")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("preview-next"));
    fireEvent.change(screen.getByTestId("fallback-slide-text-select"), { target: { value: "sms_001" } });
    r();
    expect(get().channel_config.fallbacks.categoryChange.levels[1].template.id).toBe("sms_001");
    expect(screen.getByTestId("text-template-preview")).toBeInTheDocument();
    expect(screen.getByTestId("fallback-slide-text-change")).toHaveValue("sms_001");
  });

  test("‹ › walk the whole sequence continuously: Primary → category change → template paused, and back", () => {
    const S = useBroadcastBuilderStore;
    S.getState().reset();
    S.getState().addPrimaryStep("whatsapp");
    const id = S.getState().sequence[0].id;
    S.getState().updateStepChannelConfig(id, {
      template: primary,
      fallbacks: { categoryChange: { enabled: true, levels: [{ id: "a", channel: "sms", template: sms }, { id: "b", channel: "whatsapp", template: { ...primary, name: "ofd_2" } }] }, templatePaused: { enabled: true, levels: [{ id: "c", channel: "whatsapp", mode: "duplicate" }] } },
    });
    render(<CampaignContentPanel step={S.getState().sequence[0]} />);
    const selected = () => ["primary", "categoryChange", "templatePaused"].find((g) => screen.getByTestId(`preview-group-${g}`).getAttribute("aria-selected") === "true");
    const seen = [];
    for (let k = 0; k < 4; k += 1) {
      seen.push(`${selected()}:${screen.getByTestId("preview-slide-label").textContent}`);
      if (k < 3) fireEvent.click(screen.getByTestId("preview-next"));
    }
    expect(seen).toEqual([
      "primary:Primary",
      "categoryChange:Fallback 1 · 1 of 2",
      "categoryChange:Fallback 2 · 2 of 2",
      "templatePaused:Fallback 1 · Auto duplicate · 1 of 1",
    ]);
    expect(screen.getByTestId("preview-next")).toBeDisabled();
    fireEvent.click(screen.getByTestId("preview-prev"));
    fireEvent.click(screen.getByTestId("preview-prev"));
    fireEvent.click(screen.getByTestId("preview-prev"));
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
    expect(screen.getByTestId("preview-prev")).toBeDisabled();
  });
});
