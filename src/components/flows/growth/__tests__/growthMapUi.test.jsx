import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: "/flows-v2/create", state: null }),
}), { virtual: true });
jest.mock("sonner", () => ({ toast: { success: jest.fn(), info: jest.fn() } }));

import JourneyStartSection from "../../JourneyStartSection";
import FlowCreatePage from "@/pages/FlowCreate";
import FlowCreateV2Page from "@/pages/FlowCreateV2";
import { FLOW_TEMPLATES } from "../../templateLibrary/flowTemplates";

const setPersona = (id) => window.localStorage.setItem("engage.growthMap.v1", JSON.stringify({ persona: id }));

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  mockNavigate.mockClear();
  window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
});

describe("Growth strip", () => {
  test("new seller sees the opportunity-backed consider nudge and can use it", () => {
    setPersona("new_seller");
    render(<JourneyStartSection builderPath="/flows-v2/builder/new" />);
    const nudge = screen.getByTestId("growth-nudge");
    expect(nudge).toHaveTextContent(/312 abandoned checkouts/);
    fireEvent.click(within(nudge).getByTestId("growth-nudge-cta"));
    expect(mockNavigate).toHaveBeenCalledWith("/flows-v2/builder/new", expect.objectContaining({ state: expect.objectContaining({ templateId: "t-checkout" }) }));
  });

  test("Not now snoozes the primary nudge", () => {
    setPersona("new_seller");
    render(<JourneyStartSection builderPath="/x" />);
    const before = screen.getByTestId("growth-nudge").textContent;
    fireEvent.click(screen.getByTestId("growth-nudge-snooze"));
    expect(screen.queryByTestId("growth-nudge")?.textContent).not.toBe(before);
  });

  test("collapse toggle shrinks the strip and persists", () => {
    render(<JourneyStartSection builderPath="/x" />);
    expect(screen.getByTestId("growth-strip")).toHaveAttribute("data-collapsed", "false");
    fireEvent.click(screen.getByTestId("growth-collapse"));
    expect(screen.getByTestId("growth-strip")).toHaveAttribute("data-collapsed", "true");
    expect(JSON.parse(window.localStorage.getItem("engage.growthMap.v1")).collapsed).toBe(true);
  });

  test("empty grid cell opens the stage template", () => {
    setPersona("new_seller");
    render(<JourneyStartSection builderPath="/x" />);
    fireEvent.click(screen.getByTestId("grid-cell-convert-live"));
    expect(mockNavigate).toHaveBeenCalledWith("/x", expect.objectContaining({ state: expect.objectContaining({ templateId: "t-order-confirm" }) }));
  });

  test("View full Growth Map opens the drawer with tracks and badge detail", () => {
    setPersona("typical_seller");
    render(<JourneyStartSection builderPath="/x" />);
    fireEvent.click(screen.getByTestId("growth-open-map"));
    const drawer = screen.getByTestId("growth-map-drawer");
    expect(within(drawer).getByTestId("growth-big-grid")).toBeInTheDocument();
    expect(within(drawer).getByTestId("growth-flagship")).toBeInTheDocument();
    fireEvent.click(within(drawer).getByTestId("badge-tile-lc_consider"));
    expect(screen.getByTestId("badge-detail")).toHaveTextContent("Cart Rescuer");
    fireEvent.click(screen.getByText(/Back to Growth Map/));
    expect(screen.getByTestId("growth-big-grid")).toBeInTheDocument();
  });
});

describe("Template library", () => {
  test("tag chips filter by use case", () => {
    render(<JourneyStartSection builderPath="/x" />);
    fireEvent.click(screen.getByTestId("tag-chip-order_status"));
    const ids = FLOW_TEMPLATES.filter((t) => t.tag === "order_status").map((t) => t.id);
    ids.forEach((id) => expect(screen.getByTestId(`template-card-${id}`)).toBeInTheDocument());
    expect(screen.queryByTestId("template-card-t-cart-single")).not.toBeInTheDocument();
    expect(screen.queryByTestId("template-blank")).not.toBeInTheDocument();
  });

  test("channel dropdown offers WhatsApp/SMS/Email/RCS and filters", () => {
    render(<JourneyStartSection builderPath="/x" />);
    const select = screen.getByTestId("channel-filter");
    expect([...select.options].map((o) => o.textContent)).toEqual(["All channels", "WhatsApp", "SMS", "Email", "RCS"]);
    fireEvent.change(select, { target: { value: "sms" } });
    FLOW_TEMPLATES.forEach((t) => {
      const el = screen.queryByTestId(`template-card-${t.id}`);
      if (t.channels.includes("sms")) expect(el).toBeInTheDocument(); else expect(el).not.toBeInTheDocument();
    });
  });

  test("every card has Preview and Save; Save toggles and feeds the Saved chip", () => {
    render(<JourneyStartSection builderPath="/x" />);
    FLOW_TEMPLATES.forEach((t) => {
      expect(screen.getByTestId(`template-preview-${t.id}`)).toHaveTextContent("Preview");
      expect(screen.getByTestId(`template-save-${t.id}`)).toHaveTextContent("Save");
    });
    fireEvent.click(screen.getByTestId("template-save-t-shipped"));
    expect(screen.getByTestId("template-save-t-shipped")).toHaveTextContent("Saved");
    expect(screen.getByTestId("tag-chip-saved")).toHaveTextContent("Saved (1)");
    fireEvent.click(screen.getByTestId("tag-chip-saved"));
    expect(screen.getByTestId("template-card-t-shipped")).toBeInTheDocument();
    expect(screen.queryByTestId("template-card-t-cart-single")).not.toBeInTheDocument();
  });

  test("Preview opens the modal with steps; Use template navigates", () => {
    render(<JourneyStartSection builderPath="/flows/builder/new" />);
    fireEvent.click(screen.getByTestId("template-preview-t-cart-single"));
    const modal = screen.getByTestId("template-preview-modal");
    expect(within(modal).getByTestId("preview-steps")).toHaveTextContent("Wait 30 minutes");
    expect(mockNavigate).not.toHaveBeenCalled();
    fireEvent.click(within(modal).getByTestId("preview-use"));
    expect(mockNavigate).toHaveBeenCalledWith("/flows/builder/new", expect.objectContaining({ state: expect.objectContaining({ templateId: "t-cart-single" }) }));
  });

  test("Fills your gaps puts templates that earn badges first", () => {
    setPersona("new_seller");
    render(<JourneyStartSection builderPath="/x" />);
    const cards = screen.getAllByTestId(/^template-card-/);
    expect(within(cards[0]).getByTestId("earns-chips")).toBeInTheDocument();
  });
});

describe("Pages mount the section above the library", () => {
  test.each([[FlowCreatePage, "/flows/builder/new"], [FlowCreateV2Page, "/flows-v2/builder/new"]])("%#", (Page, path) => {
    render(<Page />);
    const strip = screen.getByTestId("growth-strip");
    const lib = screen.getByTestId("flow-template-library");
    expect(strip.compareDocumentPosition(lib) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByTestId("template-blank"));
    expect(mockNavigate).toHaveBeenCalledWith(path);
  });
});
