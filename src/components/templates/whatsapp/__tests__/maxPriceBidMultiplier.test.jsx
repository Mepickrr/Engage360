import React, { useState } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import BidMultiplierControl from "../BidMultiplierControl";
import BroadcastGallery from "@/components/broadcasts/builder/TemplateGalleryPanel";
import CampaignGallery from "@/components/campaigns/builder/TemplateGalleryPanel";
import BroadcastCenterConfig from "@/components/broadcasts/builder/CenterConfigPanel";
import CampaignCenterConfig from "@/components/campaigns/builder/CenterConfigPanel";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";
import { useCampaignBuilderStore } from "@/store/campaignBuilderStore";
import { WHATSAPP_CATALOG_TEMPLATES as BROADCAST_CATALOG, mapCatalogTemplateToDraft as mapBroadcast } from "@/components/broadcasts/builder/templateCatalog";
import { mapCatalogTemplateToDraft as mapCampaign } from "@/components/campaigns/builder/templateCatalog";
import { FlowVariantContext } from "@/components/flows/FlowVariantContext";
import WhatsAppRightPanel from "@/components/flows/builder/nodes/WhatsAppNode/WhatsAppRightPanel";
import { MAX_PRICE_FLOW_TEMPLATES } from "@/data/maxPriceSampleTemplates";

describe("BidMultiplierControl", () => {
  function Harness({ initial }) {
    const [v, setV] = useState(initial);
    return <BidMultiplierControl maxPrice={{ perMessage: 1 }} value={v} onChange={setV} />;
  }

  test("defaults to 1×; summary shows the stacked total; clicking it opens the full breakdown; values are clamped", () => {
    render(<Harness />);
    expect(screen.getByTestId("bid-multiplier")).toHaveTextContent("Broadcast bid multiplier");
    expect(screen.getByTestId("bid-multiplier-input")).toHaveValue("1");
    expect(screen.getByTestId("bid-effective-price")).toHaveTextContent("₹1.50");
    expect(screen.getByTestId("bid-summary-toggle")).toHaveTextContent("Meta max ₹1.00");
    expect(screen.getByTestId("bid-summary-toggle")).toHaveTextContent("Engage fee ₹0.50");
    expect(screen.queryByTestId("bid-breakdown")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "1.5×" }));
    fireEvent.click(screen.getByTestId("bid-summary-toggle"));
    expect(screen.getByTestId("bid-price-breakdown")).toHaveTextContent("₹1.00 × 1.5× · most Meta can charge");
    expect(screen.getByTestId("bid-meta-price")).toHaveTextContent("₹1.50");
    expect(screen.getByTestId("engage-markup-fee")).toHaveTextContent("+ ₹0.50");
    expect(screen.getByTestId("bid-effective-price")).toHaveTextContent("₹2.00");

    const input = screen.getByTestId("bid-multiplier-input");
    fireEvent.change(input, { target: { value: "9" } });
    fireEvent.blur(input);
    expect(screen.getByTestId("bid-effective-price")).toHaveTextContent("₹3.50");
    fireEvent.click(screen.getByTestId("bid-summary-toggle"));
    expect(screen.queryByTestId("bid-breakdown")).not.toBeInTheDocument();
  });

  test("renders nothing without a max price", () => {
    const { container } = render(<BidMultiplierControl maxPrice={null} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe.each([
  ["broadcast", BroadcastGallery],
  ["campaign", CampaignGallery],
])("%s template gallery", (_, Gallery) => {
  test("every card shows a WhatsApp preview; max-price templates show the Max pill and no analytics button when unsent", () => {
    render(<Gallery onSelect={() => {}} onEdit={() => {}} />);
    expect(screen.getAllByTestId("mini-template-preview")).toHaveLength(BROADCAST_CATALOG.length);
    const festive = screen.getByTestId("gallery-card-mp1");
    expect(within(festive).getByTestId("mini-max-price")).toHaveTextContent("Max: ₹1");
    expect(within(festive).getByText(/Hi Priya/)).toBeInTheDocument();
    const restock = screen.getByTestId("gallery-card-mp2");
    expect(within(restock).getByText("No send data yet")).toBeInTheDocument();
    expect(within(restock).queryByTestId("gallery-analytics-mp2")).not.toBeInTheDocument();
  });
});

describe.each([
  ["broadcast", BroadcastCenterConfig, useBroadcastBuilderStore, mapBroadcast],
  ["campaign", CampaignCenterConfig, useCampaignBuilderStore, mapCampaign],
])("%s config panel", (_, Panel, useStore, mapDraft) => {
  beforeEach(() => useStore.getState().reset());

  test("bid multiplier appears only for a max-price template and is saved to channel_config", () => {
    useStore.getState().addPrimaryStep("whatsapp");
    let step = useStore.getState().sequence[0];
    const regular = BROADCAST_CATALOG.find((t) => !t.maxPrice);
    useStore.getState().updateStepChannelConfig(step.id, { template: mapDraft(regular) });
    step = useStore.getState().sequence[0];
    const { rerender } = render(<Panel step={step} />);
    expect(screen.queryByTestId("bid-multiplier")).not.toBeInTheDocument();

    useStore.getState().updateStepChannelConfig(step.id, { template: mapDraft(BROADCAST_CATALOG.find((t) => t.id === "mp1")) });
    rerender(<Panel step={useStore.getState().sequence[0]} />);
    expect(screen.getByTestId("bid-multiplier")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "1.25×" }));
    expect(useStore.getState().sequence[0].channel_config.bidMultiplier).toBe(1.25);
  });
});

describe("flow WhatsApp node (shared by flows v1 and v2)", () => {
  function renderStateful(initialData) {
    let latest = initialData;
    function Harness() {
      const [data, setData] = useState(initialData);
      latest = data;
      return (
        <FlowVariantContext.Provider value={{ allowedTemplateStyleIds: null }}>
          <WhatsAppRightPanel node={{ id: "n1", data }} updateNodeData={(id, p) => setData((d) => ({ ...d, ...p }))} removeNode={() => {}} />
        </FlowVariantContext.Provider>
      );
    }
    render(<Harness />);
    return () => latest;
  }

  test("max-price template shows the bid multiplier and writes data.bidMultiplier", () => {
    const getData = renderStateful({ templateStyle: "standard", wabaNumberId: "waba_1", template: MAX_PRICE_FLOW_TEMPLATES[0] });
    expect(screen.getByTestId("mini-max-price")).toHaveTextContent("Max: ₹1");
    expect(screen.getByTestId("bid-multiplier")).toHaveTextContent("Journey bid multiplier");
    const input = screen.getByTestId("bid-multiplier-input");
    fireEvent.change(input, { target: { value: "2" } });
    fireEvent.blur(input);
    expect(getData().bidMultiplier).toBe(2);
    expect(screen.getByTestId("bid-effective-price")).toHaveTextContent("₹2.50");
  });

  test("regular template shows no bid multiplier", () => {
    renderStateful({ templateStyle: "standard", wabaNumberId: "waba_1", template: { id: "x", name: "plain", body: "Hello", buttons: [] } });
    expect(screen.queryByTestId("bid-multiplier")).not.toBeInTheDocument();
  });

  test("template browser shows previews with the Max pill for standard templates", () => {
    renderStateful({ templateStyle: "standard", wabaNumberId: "waba_1", template: null });
    fireEvent.click(screen.getByText("Create New"));
    expect(screen.getAllByTestId("mini-template-preview").length).toBeGreaterThanOrEqual(8);
    expect(screen.getAllByTestId("mini-max-price").map((n) => n.textContent)).toEqual(expect.arrayContaining(["Max: ₹1", "Max: ₹0.80"]));
  });
});

describe("max price shown on the template preview", () => {
  const { MaxPriceSummary } = require("../MiniTemplatePreview");
  const BroadcastContent = require("@/components/broadcasts/builder/CampaignContentPanel").default;

  test("summary shows template max, and the effective price once a multiplier is set", () => {
    const { rerender } = render(<MaxPriceSummary maxPrice={{ perMessage: 1 }} />);
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Template max price ₹1 / msg");
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("1× + fee → ₹1.50");
    rerender(<MaxPriceSummary maxPrice={{ perMessage: 1 }} multiplier={1.5} />);
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("1.5× + fee → ₹2.00");
  });

  test("broadcast content panel shows it under the selected max-price template", () => {
    useBroadcastBuilderStore.getState().reset();
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const id = useBroadcastBuilderStore.getState().sequence[0].id;
    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, { template: mapBroadcast(BROADCAST_CATALOG.find((t) => t.id === "mp2")), bidMultiplier: 2 });
    render(<BroadcastContent step={useBroadcastBuilderStore.getState().sequence[0]} />);
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("₹0.80");
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("2× + fee → ₹2.10");
  });
});
