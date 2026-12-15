import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { toast } from "sonner";
import CampaignContentPanel from "../CampaignContentPanel";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";

jest.mock("sonner", () => ({ toast: { success: jest.fn() } }));

const primary = { name: "black_friday", category: "Utility", header: { type: "none" }, body: "Hi {{1}}", footer: "Shop now", buttons: [] };

function setup(fallbacks) {
  useBroadcastBuilderStore.getState().reset();
  useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
  const id = useBroadcastBuilderStore.getState().sequence[0].id;
  useBroadcastBuilderStore.getState().updateStepChannelConfig(id, { template: primary, fallbacks });
  render(<CampaignContentPanel step={useBroadcastBuilderStore.getState().sequence[0]} />);
}

describe("Test now in the template preview", () => {
  beforeEach(() => toast.success.mockClear());

  test("primary: opens the modal for that template; validates the number; saved numbers fill it in", () => {
    setup(undefined);
    fireEvent.click(screen.getByTestId("test-now-btn"));
    expect(screen.getByTestId("test-mode-template")).toHaveTextContent("Primary: black_friday is sent to this number with sample values.");
    const input = screen.getByTestId("test-mode-phone-input");
    fireEvent.change(input, { target: { value: "12345" } });
    expect(screen.getByTestId("test-mode-phone-error")).toBeInTheDocument();
    expect(screen.getByTestId("test-mode-send-btn")).toBeDisabled();
    fireEvent.click(screen.getByTestId("test-mode-saved-+917381669794"));
    expect(input).toHaveValue("+917381669794");
    fireEvent.click(screen.getByTestId("test-mode-send-btn"));
    expect(toast.success).toHaveBeenCalledWith("Test of black_friday sent to +917381669794");
    expect(screen.queryByTestId("test-mode-modal")).not.toBeInTheDocument();
  });

  test("fallbacks: tests the fallback on screen (auto duplicate as its copy); placeholders have no Test now", () => {
    setup({
      categoryChange: { enabled: true, levels: [{ id: "a", channel: "whatsapp", template: { ...primary, name: "ofd_eta" } }, { id: "b", channel: "whatsapp", template: null }] },
      templatePaused: { enabled: true, levels: [{ id: "c", channel: "whatsapp", mode: "duplicate" }] },
    });
    fireEvent.click(screen.getByTestId("preview-next"));
    fireEvent.click(screen.getByTestId("test-now-btn"));
    expect(screen.getByTestId("test-mode-template")).toHaveTextContent("Category change · Fallback 1: ofd_eta");
    fireEvent.change(screen.getByTestId("test-mode-phone-input"), { target: { value: "98765 43210" } });
    fireEvent.click(screen.getByTestId("test-mode-send-btn"));
    expect(toast.success).toHaveBeenCalledWith("Test of ofd_eta sent to 98765 43210");

    fireEvent.click(screen.getByTestId("preview-next"));
    expect(screen.getByTestId("fallback-slide-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("test-now-btn")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("preview-next"));
    fireEvent.click(screen.getByTestId("test-now-btn"));
    expect(screen.getByTestId("test-mode-template")).toHaveTextContent("Template paused · Fallback 1 · Auto duplicate: Copy of black_friday");
  });
});
