import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SaveAndScheduleModal from "../SaveAndScheduleModal";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";

jest.mock("react-router-dom", () => {
  const React = require("react");
  return {
    MemoryRouter: ({ children }) => React.createElement(React.Fragment, null, children),
    useNavigate: () => jest.fn(),
  };
}, { virtual: true });

jest.mock("@/lib/broadcastsApi", () => ({
  updateBroadcast: jest.fn().mockResolvedValue({}),
}));

beforeEach(() => {
  useBroadcastBuilderStore.getState().reset();
  useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
  useBroadcastBuilderStore.getState().setCampaignId("c1");
});

function renderModal(onClose = jest.fn()) {
  return render(
    <MemoryRouter>
      <SaveAndScheduleModal open onClose={onClose} />
    </MemoryRouter>,
  );
}

describe("SaveAndScheduleModal", () => {
  it("shows Estimated Audience Size and an AI Suggestion card", () => {
    renderModal();
    expect(screen.getByTestId("estimated-audience-size")).toBeInTheDocument();
    expect(screen.getByTestId("ai-suggestion-card")).toBeInTheDocument();
  });

  it("Confirm & Schedule is disabled until a schedule mode is chosen", () => {
    renderModal();
    expect(screen.getByTestId("confirm-schedule-btn")).toBeDisabled();
    fireEvent.click(screen.getByTestId("schedule-now-radio"));
    expect(screen.getByTestId("confirm-schedule-btn")).not.toBeDisabled();
  });

  it("choosing Schedule for reveals a datetime input", () => {
    renderModal();
    fireEvent.click(screen.getByTestId("schedule-later-radio"));
    expect(screen.getByTestId("schedule-datetime-input")).toBeInTheDocument();
  });

  it("Confirm & Schedule sets status and closes the modal", async () => {
    const onClose = jest.fn();
    renderModal(onClose);
    fireEvent.click(screen.getByTestId("schedule-now-radio"));
    fireEvent.click(screen.getByTestId("confirm-schedule-btn"));
    await new Promise((r) => setTimeout(r, 0));
    expect(useBroadcastBuilderStore.getState().status).toBe("sending");
    expect(onClose).toHaveBeenCalled();
  });

  it("opens Test Mode as a secondary action without closing the modal", () => {
    const onClose = jest.fn();
    renderModal(onClose);
    fireEvent.click(screen.getByTestId("save-schedule-test-mode-btn"));
    expect(screen.getByTestId("test-mode-modal")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  describe("wallet reserve for Utility templates without pause on category change", () => {
    const setPrimary = (cc) => {
      const st = useBroadcastBuilderStore.getState();
      const id = st.sequence[0].id;
      st.updateStepChannelConfig(id, cc);
      st.updateStepAudience(id, { sourceType: "segment", broadcastSourceConfig: { selectedSegments: [{ id: "s1", userCount: 1000 }] } });
    };

    it("shows the reserve (audience × Marketing rate) for a Utility template with pause off", () => {
      setPrimary({ template: { name: "out_for_delivery_update", category: "Utility" }, pauseOnCategoryChange: { enabled: false } });
      renderModal();
      const notice = screen.getByTestId("category-change-reserve-notice");
      expect(screen.getByTestId("category-change-reserve-total")).toHaveTextContent("₹850.00");
      expect(notice).toHaveTextContent("If Meta changes your Utility template to Marketing, the rest of this broadcast costs ₹0.85 per message. It stops if your wallet runs out.");
      expect(screen.getByTestId("category-change-reserve-steps")).toHaveTextContent("Primary · out_for_delivery_update");
      expect(screen.getByTestId("category-change-reserve-steps")).toHaveTextContent("1,000 × ₹0.85 = ₹850.00");
    });

    it("adds Utility follow-ups as 'up to' the primary audience", () => {
      setPrimary({ template: { name: "ofd", category: "Utility" } });
      const st = useBroadcastBuilderStore.getState();
      st.addFollowupStep("whatsapp");
      st.updateStepChannelConfig(useBroadcastBuilderStore.getState().sequence[1].id, { template: { name: "ofd_reattempt", type: "Utility" } });
      renderModal();
      expect(screen.getByTestId("category-change-reserve-total")).toHaveTextContent("up to ₹1,700.00");
      expect(screen.getByTestId("category-change-reserve-steps")).toHaveTextContent("Follow-up 1 · ofd_reattempt");
    });

    it("is hidden when pause on category change is on, or the template isn't Utility", () => {
      setPrimary({ template: { name: "ofd", category: "Utility" }, pauseOnCategoryChange: { enabled: true } });
      const { unmount } = renderModal();
      expect(screen.queryByTestId("category-change-reserve-notice")).not.toBeInTheDocument();
      unmount();
      setPrimary({ template: { name: "bf", category: "Marketing" }, pauseOnCategoryChange: { enabled: false } });
      renderModal();
      expect(screen.queryByTestId("category-change-reserve-notice")).not.toBeInTheDocument();
    });
  });
});
