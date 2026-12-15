import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import WhatsAppBroadcastDetails from "../WhatsAppBroadcastDetails";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";

beforeEach(() => {
  useBroadcastBuilderStore.getState().reset();
});

function getStep() {
  return useBroadcastBuilderStore.getState().sequence[0];
}

describe("WhatsAppBroadcastDetails", () => {
  it("shows the Quality Rating / Messaging Limit strip by default (sender pre-selected) and updates when changed", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.getByTestId("quality-limit-strip")).toBeInTheDocument();
    expect(screen.getByText("Green")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("sender-number-select"), { target: { value: "waba_2" } });
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.getByText("Yellow")).toBeInTheDocument();
  });

  it("shows the audience resolved count once a segment is selected via the Send To dropdown", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);

    fireEvent.click(screen.getByTestId("send-to-trigger"));
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    fireEvent.click(within(screen.getByTestId("send-to-panel")).getAllByRole("checkbox")[0]);
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);

    expect(screen.getByTestId("send-to-chips")).toBeInTheDocument();
    expect(screen.getByTestId("pricing-view")).not.toHaveTextContent("₹0");
  });

  it("has UTM Tracking enabled by default and edits the fields", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(getStep().channel_config.utm.enabled).toBe(true);
    expect(getStep().channel_config.utm.source).toBe("Engage 360");
    expect(screen.getByTestId("utm-campaign-field")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("utm-campaign-field"), { target: { value: "Diwali Blast" } });
    expect(getStep().channel_config.utm.campaign).toBe("Diwali Blast");

    fireEvent.click(screen.getByTestId("utm-enabled-toggle"));
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.queryByTestId("utm-campaign-field")).not.toBeInTheDocument();
  });

  it("selecting a segment via the Don't Send To dropdown shows a chip", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);

    fireEvent.click(screen.getByTestId("dont-send-to-trigger"));
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    fireEvent.click(within(screen.getByTestId("dont-send-to-panel")).getAllByRole("checkbox")[0]);
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);

    expect(screen.getByTestId("dont-send-to-chips")).toBeInTheDocument();
  });

  it("Smart Retry toggle reveals a capped retry-window input", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);
    fireEvent.click(screen.getByTestId("smart-retry-toggle"));
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    fireEvent.change(screen.getByTestId("smart-retry-window"), { target: { value: "999" } });
    expect(getStep().channel_config.campaignSmartRetry.windowHours).toBe(72);
  });

  it("Fallbacks render once a template is selected; category change adds up to 4 levels in tabs, each with channel, sender, template and UTM", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);
    const r = () => rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.queryByTestId("fallback-levels")).not.toBeInTheDocument();

    useBroadcastBuilderStore.getState().updateStepChannelConfig(getStep().id, { template: { name: "t1", category: "Utility" } });
    r();
    expect(screen.getByTestId("fallback-levels")).toBeInTheDocument();
    expect(screen.queryByTestId("fallback-categoryChange-levels")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("fallback-category-change-toggle"));
    r();
    expect(screen.getByTestId("fallback-categoryChange-tab-1")).toHaveTextContent("Fallback 1");
    expect(screen.getByTestId("fallback-categoryChange-level-select-template")).toBeInTheDocument();
    for (let i = 0; i < 3; i++) { fireEvent.click(screen.getByTestId("fallback-categoryChange-add")); r(); }
    expect(getStep().channel_config.fallbacks.categoryChange.levels).toHaveLength(4);
    expect(screen.getByTestId("fallback-categoryChange-add")).toBeDisabled();
    expect(screen.getByTestId("fallback-categoryChange-tab-4")).toHaveAttribute("aria-selected", "true");

    // SMS swaps the sender list and uses a template dropdown instead of the gallery
    fireEvent.change(screen.getByLabelText("Fallback 4 channel"), { target: { value: "sms" } });
    r();
    fireEvent.change(screen.getByLabelText("Fallback 4 template"), { target: { value: "sms_001" } });
    r();
    expect(getStep().channel_config.fallbacks.categoryChange.levels[3]).toMatchObject({ channel: "sms", template: { id: "sms_001" } });

    fireEvent.click(screen.getByTestId("fallback-categoryChange-level-utm-toggle"));
    r();
    fireEvent.change(screen.getByLabelText("Fallback 4 Campaign source"), { target: { value: "kwikengage" } });
    r();
    expect(getStep().channel_config.fallbacks.categoryChange.levels[3].utm).toEqual({ enabled: true, source: "kwikengage" });
    expect(getStep().channel_config.fallbacks.categoryChange.levels[0].utm.enabled).toBe(false);
  });

  it("only Fallback 1 of template pausing offers auto-duplicate with opt-out next to Select template; pausing defaults to duplicate, category change to select", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    useBroadcastBuilderStore.getState().updateStepChannelConfig(getStep().id, { template: { name: "t1", category: "Utility" } });
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);
    const r = () => rerender(<WhatsAppBroadcastDetails step={getStep()} />);

    fireEvent.click(screen.getByTestId("fallback-template-paused-toggle"));
    r();
    expect(screen.getByTestId("fallback-templatePaused-level-mode-duplicate")).toBeChecked();
    expect(screen.getByTestId("fallback-templatePaused-levels")).toHaveTextContent('We copy the paused template, add "Reply STOP to opt out"');
    expect(screen.queryByTestId("fallback-templatePaused-level-select-template")).not.toBeInTheDocument();
    // Auto duplicate as Fallback 1 is the only pausing fallback
    expect(screen.getByTestId("fallback-templatePaused-add")).toBeDisabled();
    expect(screen.getByTestId("fallback-templatePaused-count")).toHaveTextContent("1/1");
    expect(screen.getByTestId("fallback-templatePaused-duplicate-only")).toBeInTheDocument();

    // Switching Fallback 1 to Select template unlocks more levels
    fireEvent.click(screen.getByTestId("fallback-templatePaused-level-mode-select"));
    r();
    expect(screen.getByTestId("fallback-templatePaused-add")).not.toBeDisabled();
    expect(screen.getByTestId("fallback-templatePaused-count")).toHaveTextContent("1/4");
    fireEvent.click(screen.getByTestId("fallback-templatePaused-add"));
    r();
    // Fallback 2+: no auto-duplicate option, straight to Select template
    expect(screen.queryByTestId("fallback-templatePaused-level-mode-duplicate")).not.toBeInTheDocument();
    expect(screen.getByTestId("fallback-templatePaused-levels")).not.toHaveTextContent("Reply STOP to opt out");
    expect(getStep().channel_config.fallbacks.templatePaused.levels.map((l) => l.mode)).toEqual(["select", "select"]);
    fireEvent.click(screen.getByTestId("fallback-templatePaused-tab-1"));
    expect(screen.getByTestId("fallback-templatePaused-level-mode-duplicate")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("fallback-templatePaused-tab-2"));
    expect(screen.getByTestId("fallback-templatePaused-level-select-template")).toBeInTheDocument();

    // Category change: no auto-duplicate option, straight to Select template
    fireEvent.click(screen.getByTestId("fallback-category-change-toggle"));
    r();
    expect(screen.queryByTestId("fallback-categoryChange-level-mode-duplicate")).not.toBeInTheDocument();
    expect(screen.queryByTestId("fallback-categoryChange-level-mode-select")).not.toBeInTheDocument();
    expect(screen.getByTestId("fallback-categoryChange-level-select-template")).toBeInTheDocument();
    expect(screen.getByTestId("fallback-categoryChange-levels")).not.toHaveTextContent("Reply STOP to opt out");

    // Non-WhatsApp channels have no duplicate option
    fireEvent.change(screen.getAllByLabelText("Fallback 2 channel")[0], { target: { value: "sms" } });
    r();
    expect(screen.queryByTestId("fallback-templatePaused-level-mode-duplicate")).not.toBeInTheDocument();

    // Choosing auto duplicate on Fallback 1 again drops the later pausing fallbacks
    fireEvent.click(screen.getByTestId("fallback-templatePaused-tab-1"));
    fireEvent.click(screen.getByTestId("fallback-templatePaused-level-mode-duplicate"));
    r();
    expect(getStep().channel_config.fallbacks.templatePaused.levels).toHaveLength(1);
    expect(screen.queryByTestId("fallback-templatePaused-tab-2")).not.toBeInTheDocument();
    expect(screen.getByTestId("fallback-templatePaused-add")).toBeDisabled();
  });

  it("'Fallback on template category change' only shows for a Utility primary template", () => {
    const Store = useBroadcastBuilderStore;
    Store.getState().addPrimaryStep("whatsapp");
    Store.getState().updateStepChannelConfig(getStep().id, { template: { name: "promo", category: "Marketing" } });
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.queryByTestId("fallback-category-change-toggle")).not.toBeInTheDocument();
    expect(screen.getByTestId("fallback-template-paused-toggle")).toBeInTheDocument();
    // catalog templates keep the purpose in category and the real category in type
    Store.getState().updateStepChannelConfig(getStep().id, { template: { name: "ofd", category: "Journeys", type: "Utility" } });
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.getByTestId("fallback-category-change-toggle")).toBeInTheDocument();
  });

  it("Validity Window defaults to standard 10 minutes and switches to a custom input", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const { rerender } = render(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.getByText(/Standard 10-minute/)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("validity-window-custom-toggle"));
    rerender(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.getByTestId("validity-window-minutes")).toBeInTheDocument();
  });

  it("Pricing view computes rate times resolved audience", () => {
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    render(<WhatsAppBroadcastDetails step={getStep()} />);
    expect(screen.getByTestId("pricing-view")).toHaveTextContent("₹1.5");
  });
});
