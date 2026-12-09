import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MaxPricingBanner from "../MaxPricingBanner";

jest.mock("react-router-dom", () => {
  const React = require("react");
  return {
    MemoryRouter: ({ children }) => React.createElement(React.Fragment, null, children),
    useNavigate: () => jest.fn(),
  };
}, { virtual: true });
jest.mock("sonner", () => ({ toast: Object.assign(jest.fn(), { success: jest.fn() }) }));

const renderBanner = () =>
  render(
    <MemoryRouter>
      <MaxPricingBanner testIdPrefix="broadcasts" />
    </MemoryRouter>,
  );

beforeEach(() => window.localStorage.clear());

test("nudge banner shows the benefits and an Activate now CTA", () => {
  renderBanner();
  const banner = screen.getByTestId("broadcasts-max-pricing-banner");
  expect(banner).toHaveTextContent("Boost delivery with Max pricing");
  ["Reach more customers", "Pay only for delivered", "Control spend per send"].forEach((t) => expect(banner).toHaveTextContent(t));
  expect(within(banner).getByRole("button", { name: /Activate now/ })).toBeInTheDocument();
});

test("Activate now opens the modal with Meta's email notice and the 3-step process; requesting moves to pending", () => {
  renderBanner();
  fireEvent.click(screen.getByTestId("broadcasts-max-pricing-activate"));
  expect(screen.getByTestId("max-pricing-email-notice")).toHaveTextContent("Meta will send you an email to confirm");
  const steps = screen.getByTestId("max-pricing-steps");
  ["Create a max price template", "Set your broadcast or journey", "Run your broadcast or journey"].forEach((t) => expect(steps).toHaveTextContent(t));

  fireEvent.click(screen.getByTestId("max-pricing-confirm"));
  expect(screen.queryByTestId("broadcasts-max-pricing-banner")).not.toBeInTheDocument();
  expect(screen.getByTestId("broadcasts-max-pricing-pending")).toHaveTextContent("Accept the terms in the email Meta sent");
});

test("dismissing hides the nudge", () => {
  renderBanner();
  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(screen.queryByTestId("broadcasts-max-pricing-banner")).not.toBeInTheDocument();
});
