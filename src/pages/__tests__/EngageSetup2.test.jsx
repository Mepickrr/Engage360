import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import EngageSetupPage from "../EngageSetup2";
import { useJourneySelectionStore2 } from "@/store/journeySelectionStore2";
import { useJourneyWalletStore } from "@/store/journeyWalletStore2";

const mockNavigate = jest.fn();
jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
    Link: ({ to, children, ...props }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  }),
  { virtual: true }
);

jest.mock("sonner", () => ({
  toast: { success: jest.fn() },
}));

beforeAll(() => {
  window.HTMLElement.prototype.hasPointerCapture = jest.fn();
  window.HTMLElement.prototype.releasePointerCapture = jest.fn();
  window.HTMLElement.prototype.scrollIntoView = jest.fn();
});

beforeEach(() => {
  useJourneySelectionStore2.getState().clear();
  useJourneyWalletStore.setState({ balance: 0 });
  mockNavigate.mockClear();
});

function linkStore() {
  fireEvent.click(screen.getByTestId("verify-store-picker"));
  fireEvent.click(screen.getByTestId("verify-store-option-acc-mystore1"));
  fireEvent.click(screen.getByTestId("verify-store-create-cta"));
  fireEvent.click(screen.getByTestId("verify-store-continue"));
}

describe("EngageSetupPage", () => {
  it("lands on step 2 (Verify Shopify store) by default, with later steps locked", () => {
    render(<EngageSetupPage />);
    expect(screen.getByTestId("verify-store-step")).toBeInTheDocument();
    expect(screen.getByTestId("setup-progress-step-2")).toBeDisabled();
    expect(screen.getByTestId("setup-progress-step-3")).toBeDisabled();
  });

  it("clicking step 1 on the progress bar shows the select recap, and it remains reachable", () => {
    render(<EngageSetupPage />);
    fireEvent.click(screen.getByTestId("setup-progress-step-0"));
    expect(screen.getByTestId("select-recap-step")).toBeInTheDocument();
    expect(screen.getByTestId("setup-progress-step-0")).not.toBeDisabled();
  });

  it("confirming a store advances to Fund wallet and shows which store is being set up", () => {
    render(<EngageSetupPage />);
    linkStore();
    expect(screen.getByTestId("fund-wallet-step")).toBeInTheDocument();
    expect(screen.getByTestId("setup-linked-store-chip")).toHaveTextContent("mystore1.myshopify.com");
    expect(screen.getByTestId("setup-linked-store-chip")).toHaveTextContent("CID-104382");
  });

  it("skipping the wallet step advances to WhatsApp Account Setup and unlocks that progress step", () => {
    render(<EngageSetupPage />);
    linkStore();
    fireEvent.click(screen.getByTestId("fund-wallet-skip"));
    expect(screen.getByTestId("whatsapp-setup-step")).toBeInTheDocument();
    expect(screen.getByTestId("setup-progress-step-3")).not.toBeDisabled();
  });

  it("funding the wallet also advances to WhatsApp Account Setup", () => {
    useJourneySelectionStore2.getState().toggle("abandoned-cart-known");
    render(<EngageSetupPage />);
    linkStore();
    fireEvent.click(screen.getByTestId("wallet-recharge-add-cta"));
    expect(screen.getByTestId("whatsapp-setup-step")).toBeInTheDocument();
  });

  it("changing the store re-locks wallet and WhatsApp steps", () => {
    render(<EngageSetupPage />);
    linkStore();
    fireEvent.click(screen.getByTestId("setup-progress-step-1"));
    fireEvent.click(screen.getByTestId("verify-store-change"));
    expect(screen.getByTestId("verify-store-step")).toBeInTheDocument();
    expect(screen.getByTestId("setup-progress-step-2")).toBeDisabled();
  });

  it("confirming WhatsApp setup navigates to Meta Embedded Signup", () => {
    render(<EngageSetupPage />);
    linkStore();
    fireEvent.click(screen.getByTestId("fund-wallet-skip"));
    fireEvent.click(screen.getByTestId("setup-cta-manual"));
    expect(mockNavigate).toHaveBeenCalledWith("/engage-2/meta-embedded-signup");
  });
});
