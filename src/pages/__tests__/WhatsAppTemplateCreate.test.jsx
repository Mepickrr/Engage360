import React from "react";
import { render, screen, fireEvent, act, within } from "@testing-library/react";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: "/templates", state: null }),
}), { virtual: true });
jest.mock("sonner", () => ({ toast: { success: jest.fn() } }));

import WhatsAppTemplateCreatePage from "../WhatsAppTemplateCreate";
import TemplatesPage from "../Templates";

describe("Templates → channel picker", () => {
  beforeEach(() => mockNavigate.mockClear());

  test("Create new template opens the channel modal with WhatsApp, SMS and Email", () => {
    render(<TemplatesPage />);
    fireEvent.click(screen.getByText("Create new template"));
    const modal = screen.getByTestId("channel-picker-modal");
    expect(within(modal).getByText("What channel is this template for?")).toBeInTheDocument();
    ["whatsapp", "sms", "email"].forEach((ch) => expect(screen.getByTestId(`channel-option-${ch}`)).toBeInTheDocument());
    expect(screen.queryByTestId("channel-option-push")).not.toBeInTheDocument();
  });

  test("WhatsApp routes to the creation page; SMS shows coming soon", () => {
    render(<TemplatesPage />);
    fireEvent.click(screen.getByText("Create new template"));
    fireEvent.click(screen.getByTestId("channel-option-sms"));
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Back"));
    fireEvent.click(screen.getByTestId("channel-option-whatsapp"));
    expect(mockNavigate).toHaveBeenCalledWith("/templates/new/whatsapp");
  });
});

describe("WhatsAppTemplateCreatePage", () => {
  beforeEach(() => mockNavigate.mockClear());

  test("submit is disabled until name, category and body are filled", () => {
    render(<WhatsAppTemplateCreatePage />);
    expect(screen.getByTestId("submit-template")).toBeDisabled();
    expect(screen.getByTestId("submit-hint")).toHaveTextContent("Complete the name, category, message body to submit");
  });

  test("preview updates live and variables need an attribute before submit", () => {
    jest.useFakeTimers();
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.change(screen.getByTestId("template-name"), { target: { value: "Order Shipped" } });
    expect(screen.getByTestId("template-name")).toHaveValue("order_shipped");
    fireEvent.click(screen.getByTestId("category-utility"));
    fireEvent.change(screen.getByTestId("body-editor"), { target: { value: "Hi {{$1}}, your order is on its way." } });

    const preview = screen.getByTestId("wa-phone-preview");
    expect(within(preview).getByText("{{$1}}")).toBeInTheDocument();
    expect(screen.getByTestId("submit-template")).toBeDisabled();
    expect(screen.getByTestId("submit-hint")).toHaveTextContent("variable mapping");

    fireEvent.change(screen.getByLabelText("Attribute for $1"), { target: { value: "customer.firstName" } });
    expect(within(preview).getByText("Priya")).toBeInTheDocument();
    expect(screen.getByTestId("submit-template")).toBeEnabled();

    fireEvent.click(screen.getByTestId("submit-template"));
    act(() => { jest.advanceTimersByTime(1000); });
    expect(mockNavigate).toHaveBeenCalledWith("/templates", expect.objectContaining({
      state: { createdTemplate: expect.objectContaining({ name: "order_shipped", channel: "whatsapp", type: "utility", status: "in_review" }) },
    }));
    jest.useRealTimers();
  });

  test("header text and CTA buttons render in the preview", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("header-text"));
    fireEvent.change(screen.getByLabelText("Header text"), { target: { value: "Big sale" } });
    fireEvent.click(screen.getByTestId("add-button-btn"));
    fireEvent.click(screen.getByText("Visit website"));
    fireEvent.change(screen.getByLabelText("Button text"), { target: { value: "Shop now" } });
    const preview = screen.getByTestId("wa-phone-preview");
    expect(within(preview).getByText("Big sale")).toBeInTheDocument();
    expect(within(preview).getByText("Shop now")).toBeInTheDocument();
  });

  test("copy-code buttons are removed when switching to Utility", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("category-marketing"));
    fireEvent.click(screen.getByTestId("add-button-btn"));
    fireEvent.click(screen.getByText("Copy offer code", { selector: "span" }));
    expect(screen.getByTestId("button-row-copy_code")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("category-utility"));
    expect(screen.queryByTestId("button-row-copy_code")).not.toBeInTheDocument();
  });

  test("carousel type shows the card editor and hides header/footer", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("type-carousel"));
    expect(screen.getByTestId("carousel-editor")).toBeInTheDocument();
    expect(screen.queryByTestId("header-none")).not.toBeInTheDocument();
    expect(screen.queryByTestId("template-footer")).not.toBeInTheDocument();
  });

  test("AI assist generates a suggestion that can replace the body", () => {
    jest.useFakeTimers();
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("ai-assist-btn"));
    fireEvent.click(screen.getByText("Generate"));
    act(() => { jest.advanceTimersByTime(800); });
    fireEvent.click(screen.getByText("Use this"));
    expect(screen.getByTestId("body-editor").value.length).toBeGreaterThan(10);
    jest.useRealTimers();
  });
});

describe("Pricing section", () => {
  test("message type is a carousel toggle; pricing is a max price toggle once a category is picked", () => {
    render(<WhatsAppTemplateCreatePage />);
    expect(screen.getByTestId("type-carousel")).toHaveAttribute("role", "switch");
    expect(screen.getByTestId("type-carousel")).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByTestId("type-standard")).not.toBeInTheDocument();
    expect(screen.queryByTestId("pricing-section")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("category-marketing"));
    expect(screen.getByTestId("pricing-max_price")).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByTestId("pricing-default")).not.toBeInTheDocument();
    expect(screen.getByText("Custom Max Price")).toBeInTheDocument();
    expect(screen.getByTestId("pricing-max_price-card")).toHaveTextContent("If not configured, the max price is based on the Meta rate.");
    expect(screen.queryByTestId("max-price-inputs")).not.toBeInTheDocument();
  });

  test("turning the carousel toggle off goes back to a normal message", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("type-carousel"));
    expect(screen.getByTestId("type-carousel")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("carousel-editor")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("type-carousel"));
    expect(screen.queryByTestId("carousel-editor")).not.toBeInTheDocument();
    expect(screen.getByTestId("header-none")).toBeInTheDocument();
  });

  test("max price bidding is disabled for Utility and resets when switching away from Marketing", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("category-utility"));
    expect(screen.queryByTestId("pricing-section")).not.toBeInTheDocument();
    expect(screen.queryByText("Custom Max Price")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("category-marketing"));
    fireEvent.click(screen.getByTestId("pricing-max_price"));
    expect(screen.getByTestId("max-price-inputs")).toBeInTheDocument();
    expect(screen.getByTestId("estimated-results")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("category-utility"));
    expect(screen.queryByTestId("pricing-section")).not.toBeInTheDocument();
    expect(screen.queryByTestId("max-price-inputs")).not.toBeInTheDocument();
    expect(screen.queryByTestId("estimated-results")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("category-marketing"));
    expect(screen.getByTestId("pricing-max_price")).toHaveAttribute("aria-checked", "false");
  });

  test("max price works with carousel too", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("category-marketing"));
    fireEvent.click(screen.getByTestId("type-carousel"));
    fireEvent.click(screen.getByTestId("pricing-max_price"));
    expect(screen.getByTestId("carousel-editor")).toBeInTheDocument();
    expect(screen.getByTestId("max-price-inputs")).toBeInTheDocument();
  });

  test("estimate is per message in ₹, reacts to price and lookback window", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("category-marketing"));
    fireEvent.click(screen.getByTestId("pricing-max_price"));
    expect(screen.getByTestId("max-price-country")).toHaveAttribute("title", "India rate");
    expect(screen.getByTestId("max-price-country")).toHaveTextContent("🇮🇳");
    expect(screen.queryByText(/Country with most recipients/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("estimate-cost")).toHaveTextContent("—");
    expect(screen.getByTestId("submit-hint")).toHaveTextContent("maximum price");

    fireEvent.change(screen.getByTestId("max-price-amount"), { target: { value: "0.4" } });
    const lowCost = screen.getByTestId("estimate-cost").textContent;
    const lowDelivery = screen.getByTestId("estimate-delivery").textContent;
    expect(lowCost).toMatch(/^₹0\.\d\d–₹0\.\d\d$/);

    fireEvent.change(screen.getByTestId("max-price-amount"), { target: { value: "1.5" } });
    expect(screen.getByTestId("estimate-cost").textContent).not.toBe(lowCost);
    expect(parseInt(screen.getByTestId("estimate-delivery").textContent, 10)).toBeGreaterThan(parseInt(lowDelivery, 10));

    fireEvent.click(screen.getByTestId("estimate-window"));
    fireEvent.click(screen.getByRole("option", { name: "Last 28 days" }));
    expect(screen.getByTestId("estimate-window")).toHaveTextContent("Based on the last 28 days");
  });

  test("price outside ₹0.25–₹1.60 shows no estimate but the template can still be created", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("category-marketing"));
    fireEvent.click(screen.getByTestId("pricing-max_price"));
    ["2.5", "0.1"].forEach((v) => {
      fireEvent.change(screen.getByTestId("max-price-amount"), { target: { value: v } });
      expect(screen.getByTestId("estimate-cost")).toHaveTextContent("—");
      expect(screen.getByTestId("estimate-delivery")).toHaveTextContent("—");
      expect(screen.queryByTestId("estimate-window")).not.toBeInTheDocument();
      expect(screen.getByTestId("max-price-outside-note")).toHaveTextContent("You can still create this template");
      expect(screen.getByTestId("submit-hint")).not.toHaveTextContent("maximum price");
    });
    fireEvent.change(screen.getByTestId("max-price-amount"), { target: { value: "1" } });
    expect(screen.getByTestId("estimate-cost").textContent).not.toBe("—");
    expect(screen.queryByTestId("max-price-outside-note")).not.toBeInTheDocument();
  });
});

describe("Templates page — Max Pricing", () => {
  beforeEach(() => mockNavigate.mockClear());

  test("Max Pricing filter shows only max-price templates with a Max: ₹ badge", () => {
    render(<TemplatesPage />);
    expect(screen.getAllByTestId("max-price-badge").map((b) => b.textContent)).toEqual(expect.arrayContaining(["Max: ₹1", "Max: ₹0.80"]));
    fireEvent.click(screen.getByTestId("filter-max-pricing"));
    expect(screen.getByText("festive_sale_max_price")).toBeInTheDocument();
    expect(screen.getByText("back_in_stock_max_price")).toBeInTheDocument();
    expect(screen.queryByText("Cart_Recovery_Day1")).not.toBeInTheDocument();
    expect(screen.getByTestId("page-templates")).toHaveTextContent(/Showing 2 of \d+ templates/);
  });

  test("drawer shows max price; Edit and Duplicate open the builder with the template", () => {
    render(<TemplatesPage />);
    fireEvent.click(screen.getByTestId("filter-max-pricing"));
    const card = screen.getByText("festive_sale_max_price").closest("div[style]").parentElement.parentElement;
    fireEvent.mouseEnter(card);
    fireEvent.click(within(card).getByText("View Details"));
    expect(screen.getByText("Max price / message")).toBeInTheDocument();
    expect(screen.getAllByText("₹1").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByTestId("drawer-edit-btn"));
    expect(mockNavigate).toHaveBeenCalledWith("/templates/new/whatsapp", {
      state: { mode: "edit", template: expect.objectContaining({ id: "mp1", maxPrice: expect.objectContaining({ perMessage: 1 }) }) },
    });
  });
});

describe("Save custom max price as default", () => {
  const { toast } = require("sonner");
  beforeEach(() => { window.localStorage.clear(); toast.success.mockClear(); mockNavigate.mockClear(); });

  const fillMarketingMaxPrice = (amount) => {
    fireEvent.change(screen.getByTestId("template-name"), { target: { value: "bf_sale" } });
    fireEvent.click(screen.getByTestId("category-marketing"));
    fireEvent.change(screen.getByTestId("body-editor"), { target: { value: "Black Friday is live!" } });
    fireEvent.click(screen.getByTestId("pricing-max_price"));
    if (amount) fireEvent.change(screen.getByTestId("max-price-amount"), { target: { value: amount } });
  };

  test("checkbox shows only while Custom Max Price is on, unchecked by default", () => {
    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("category-marketing"));
    expect(screen.queryByTestId("max-price-save-default")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("pricing-max_price"));
    expect(screen.getByTestId("max-price-save-default-checkbox")).not.toBeChecked();
    fireEvent.change(screen.getByTestId("max-price-amount"), { target: { value: "0.9" } });
    expect(screen.getByTestId("max-price-save-default")).toHaveTextContent("New campaigns will start with ₹0.90 per message");
  });

  test("checked: price is saved on submit and pre-fills the next template", () => {
    jest.useFakeTimers();
    const { unmount } = render(<WhatsAppTemplateCreatePage />);
    fillMarketingMaxPrice("0.9");
    fireEvent.click(screen.getByTestId("max-price-save-default-checkbox"));
    fireEvent.click(screen.getByTestId("submit-template"));
    act(() => { jest.advanceTimersByTime(1000); });
    jest.useRealTimers();
    expect(window.localStorage.getItem("bitespeed_default_max_price_v1")).toBe("0.90");
    expect(toast.success).toHaveBeenCalledWith("₹0.90 saved as your default max price for campaigns");
    unmount();

    render(<WhatsAppTemplateCreatePage />);
    fireEvent.click(screen.getByTestId("category-marketing"));
    fireEvent.click(screen.getByTestId("pricing-max_price"));
    expect(screen.getByTestId("max-price-amount")).toHaveValue("0.90");
  });

  test("unchecked: nothing is saved", () => {
    jest.useFakeTimers();
    render(<WhatsAppTemplateCreatePage />);
    fillMarketingMaxPrice("0.9");
    fireEvent.click(screen.getByTestId("submit-template"));
    act(() => { jest.advanceTimersByTime(1000); });
    jest.useRealTimers();
    expect(window.localStorage.getItem("bitespeed_default_max_price_v1")).toBeNull();
  });
});
