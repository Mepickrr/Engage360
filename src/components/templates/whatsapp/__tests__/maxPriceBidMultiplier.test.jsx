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

  test("off by default uses the template max; turning advanced configuration on reveals a ₹ max price box; only the final price is shown", () => {
    render(<Harness />);
    expect(screen.getByTestId("max-price-header")).toHaveTextContent("Pay only for delivered messages, never more than your max price.");
    expect(screen.getByTestId("advanced-pricing-toggle")).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByTestId("bid-multiplier-controls")).not.toBeInTheDocument();
    expect(screen.getByTestId("bid-effective-price")).toHaveTextContent("₹1.50");
    expect(screen.getByTestId("bid-multiplier")).not.toHaveTextContent("×");
    expect(screen.queryByTestId("bid-breakdown")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("bid-summary-toggle"));
    expect(screen.getByTestId("bid-breakdown")).toHaveTextContent("Max price (template)");
    expect(screen.getByTestId("bid-meta-price")).toHaveTextContent("₹1.00");
    expect(screen.getByTestId("engage-markup-fee")).toHaveTextContent("+ ₹0.50");

    fireEvent.click(screen.getByTestId("advanced-pricing-toggle"));
    expect(screen.getByTestId("bid-multiplier-controls")).toHaveTextContent("Broadcast max price per message");
    const input = screen.getByTestId("bid-multiplier-input");
    expect(input).toHaveValue("1.00");
    fireEvent.change(input, { target: { value: "1.5" } });
    fireEvent.blur(input);
    expect(screen.getByTestId("bid-effective-price")).toHaveTextContent("₹2.00");
    expect(screen.getByTestId("bid-breakdown")).toHaveTextContent("Max price (set for this broadcast)");
    expect(screen.getByTestId("bid-meta-price")).toHaveTextContent("₹1.50");
    fireEvent.change(input, { target: { value: "0" } });
    fireEvent.blur(input);
    expect(input).toHaveValue("1.50");

    fireEvent.click(screen.getByTestId("advanced-pricing-toggle"));
    expect(screen.queryByTestId("bid-multiplier-controls")).not.toBeInTheDocument();
    expect(screen.getByTestId("bid-effective-price")).toHaveTextContent("₹1.50");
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
  ["broadcast", BroadcastCenterConfig, () => require("@/components/broadcasts/builder/CampaignContentPanel").default, useBroadcastBuilderStore, "Broadcast"],
  ["campaign", CampaignCenterConfig, () => require("@/components/campaigns/builder/CampaignContentPanel").default, useCampaignBuilderStore, "Campaign"],
])("%s builder — template picked in the gallery modal", (_, ConfigPanel, getContent, useStore, label) => {
  beforeEach(() => useStore.getState().reset());

  function Builder() {
    const ContentPanel = getContent();
    const step = useStore((s) => s.sequence[0]);
    return (
      <>
        <ConfigPanel step={step} />
        <ContentPanel step={step} />
      </>
    );
  }

  test("right panel is preview-only; config 'Select template' opens the gallery; max-price: setup → Next → pricing → Confirm", () => {
    useStore.getState().addPrimaryStep("whatsapp");
    render(<Builder />);
    expect(screen.queryByTestId("template-gallery-panel")).not.toBeInTheDocument();
    expect(screen.getByTestId("template-preview-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("bid-multiplier")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("config-select-template-btn"));
    expect(screen.getByPlaceholderText("Search templates…")).toBeInTheDocument();
    fireEvent.click(screen.getAllByText(MAX_PRICE_FLOW_TEMPLATES[1].name)[0]);
    expect(screen.getByTestId("template-setup")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setup-next"));
    fireEvent.click(screen.getByTestId("advanced-pricing-toggle"));
    expect(screen.getByTestId("bid-multiplier-controls")).toHaveTextContent(`${label} max price per message`);
    fireEvent.change(screen.getByTestId("bid-multiplier-input"), { target: { value: "1.20" } });
    fireEvent.blur(screen.getByTestId("bid-multiplier-input"));
    fireEvent.click(screen.getByTestId("setup-confirm"));

    const cc = useStore.getState().sequence[0].channel_config;
    expect(cc.template.name).toBe(MAX_PRICE_FLOW_TEMPLATES[1].name);
    expect(cc.bidMultiplier).toBeCloseTo(1.5);
    expect(cc.variableMap.$2).toEqual(["product.name"]);
    expect(screen.queryByTestId("template-setup")).not.toBeInTheDocument();
    expect(screen.getByTestId("template-summary")).toHaveTextContent(MAX_PRICE_FLOW_TEMPLATES[1].name);
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Custom max price ₹1.20");
    expect(screen.getByTestId("estimated-results")).toBeInTheDocument();
    // config page carries no pricing controls
    expect(within(screen.getByTestId("center-config-panel")).queryByTestId("advanced-pricing-toggle")).not.toBeInTheDocument();

    // Edit max pricing reopens the modal on the pricing step with the saved multiplier.
    fireEvent.click(screen.getByTestId("edit-max-pricing"));
    expect(screen.getByTestId("setup-pricing")).toBeInTheDocument();
    expect(screen.getByTestId("bid-multiplier-input")).toHaveValue("1.20");
  });

  test("regular template: Back / Confirm, no pricing; Change reopens the gallery", () => {
    useStore.getState().addPrimaryStep("whatsapp");
    render(<Builder />);
    fireEvent.click(screen.getByTestId("select-template-btn"));
    fireEvent.click(screen.getAllByText("order_shipped_utility")[0]);
    expect(screen.queryByTestId("setup-next")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setup-confirm"));

    const cc = useStore.getState().sequence[0].channel_config;
    expect(cc.template.name).toBe("order_shipped_utility");
    expect(cc.bidMultiplier).toBeUndefined();
    expect(screen.queryByTestId("edit-max-pricing")).not.toBeInTheDocument();
    expect(screen.queryByTestId("estimated-results")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("change-template-btn"));
    expect(screen.getByPlaceholderText("Search templates…")).toBeInTheDocument();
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

  test("node panel shows a max price summary (not the full control) with links back into the setup modal", () => {
    renderStateful({ templateStyle: "standard", wabaNumberId: "waba_1", template: MAX_PRICE_FLOW_TEMPLATES[0], bidMultiplier: 1.5 });
    expect(screen.getByTestId("mini-max-price")).toHaveTextContent("Max: ₹1");
    expect(screen.queryByTestId("bid-multiplier")).not.toBeInTheDocument();
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Final ₹2.00");
    fireEvent.click(screen.getByTestId("edit-max-pricing"));
    expect(screen.getByTestId("setup-pricing")).toBeInTheDocument();
    expect(screen.getByTestId("advanced-pricing-toggle")).toHaveAttribute("aria-checked", "true");
  });

  test("picking a max-price template: personalise → Next → max pricing (toggle, breakdown, estimates) → Confirm", () => {
    const getData = renderStateful({ templateStyle: "standard", wabaNumberId: "waba_1", template: null });
    fireEvent.click(screen.getByText("Create New"));
    fireEvent.click(screen.getAllByText(MAX_PRICE_FLOW_TEMPLATES[1].name)[0]);

    expect(screen.getByTestId("template-setup")).toBeInTheDocument();
    expect(screen.getByTestId("setup-variables")).toBeInTheDocument();
    expect(screen.getByTestId("setup-button-links")).toHaveTextContent("Buy now");
    expect(screen.queryByTestId("setup-confirm")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setup-next"));

    expect(screen.getByTestId("setup-pricing")).toBeInTheDocument();
    expect(screen.getByTestId("estimated-results")).toBeInTheDocument();
    expect(screen.getByTestId("estimate-window")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("advanced-pricing-toggle"));
    fireEvent.change(screen.getByTestId("bid-multiplier-input"), { target: { value: "1.60" } });
    fireEvent.blur(screen.getByTestId("bid-multiplier-input"));
    expect(screen.getByTestId("estimate-caption")).toHaveTextContent("For a custom max of ₹1.60 per message");
    fireEvent.click(screen.getByTestId("setup-confirm"));

    expect(screen.queryByTestId("template-setup")).not.toBeInTheDocument();
    expect(getData().template.name).toBe(MAX_PRICE_FLOW_TEMPLATES[1].name);
    expect(getData().bidMultiplier).toBeCloseTo(2);
    expect(getData().variableMap.$2).toEqual(["product.name"]);
  });

  test("picking a regular template: mapping required, then Back / Confirm (no Next, no pricing)", () => {
    const getData = renderStateful({ templateStyle: "standard", wabaNumberId: "waba_1", template: null });
    fireEvent.click(screen.getByText("Create New"));
    fireEvent.click(screen.getAllByText("order_address_confirm")[0]);

    expect(screen.queryByTestId("setup-next")).not.toBeInTheDocument();
    expect(screen.queryByTestId("setup-steps")).not.toBeInTheDocument();
    expect(screen.getByTestId("setup-confirm")).toBeDisabled();
    expect(screen.getByTestId("setup-status")).toHaveTextContent("Map {{$1}}");
    ["$1", "$2", "$3", "$4", "$5"].forEach((v) => {
      fireEvent.change(screen.getByLabelText(`Attribute for ${v}`), { target: { value: "__custom" } });
      fireEvent.change(screen.getByLabelText(`Custom value for ${v}`), { target: { value: `value ${v}` } });
    });
    expect(screen.getByTestId("setup-preview")).toHaveTextContent("{{value $1}}");
    fireEvent.click(screen.getByTestId("setup-confirm"));
    expect(getData().template.name).toBe("order_address_confirm");
    expect(getData().personalization.variables.$3.custom).toBe("value $3");
    expect(getData().bidMultiplier).toBeUndefined();
  });

  test("Back from the setup step returns to the gallery", () => {
    renderStateful({ templateStyle: "standard", wabaNumberId: "waba_1", template: null });
    fireEvent.click(screen.getByText("Create New"));
    fireEvent.click(screen.getAllByText("order_address_confirm")[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Back" })[1]);
    expect(screen.queryByTestId("template-setup")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search templates…")).toBeInTheDocument();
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

  test("summary shows the max price in use and the final price, without the multiplier split", () => {
    const { rerender } = render(<MaxPriceSummary maxPrice={{ perMessage: 1 }} />);
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Template max price ₹1 / msg");
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Final ₹1.50");
    rerender(<MaxPriceSummary maxPrice={{ perMessage: 1 }} multiplier={1.5} />);
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Custom max price ₹1.50 / msg");
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Final ₹2.00");
    expect(screen.getByTestId("max-price-summary")).not.toHaveTextContent("×");
  });

  test("broadcast content panel shows it under the selected max-price template", () => {
    useBroadcastBuilderStore.getState().reset();
    useBroadcastBuilderStore.getState().addPrimaryStep("whatsapp");
    const id = useBroadcastBuilderStore.getState().sequence[0].id;
    useBroadcastBuilderStore.getState().updateStepChannelConfig(id, { template: mapBroadcast(BROADCAST_CATALOG.find((t) => t.id === "mp2")), bidMultiplier: 2 });
    render(<BroadcastContent step={useBroadcastBuilderStore.getState().sequence[0]} />);
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Custom max price ₹1.60");
    expect(screen.getByTestId("max-price-summary")).toHaveTextContent("Final ₹2.10");
  });
});

describe.each([
  ["broadcast", () => require("@/components/broadcasts/builder/CampaignContentPanel").default, useBroadcastBuilderStore, mapBroadcast],
  ["campaign", () => require("@/components/campaigns/builder/CampaignContentPanel").default, useCampaignBuilderStore, mapCampaign],
])("%s content panel — estimated results", (_, getPanel, useStore, mapDraft) => {
  const setup = (templateId, bidMultiplier) => {
    useStore.getState().reset();
    useStore.getState().addPrimaryStep("whatsapp");
    const id = useStore.getState().sequence[0].id;
    const tpl = templateId ? BROADCAST_CATALOG.find((t) => t.id === templateId) : BROADCAST_CATALOG.find((t) => !t.maxPrice);
    useStore.getState().updateStepChannelConfig(id, { template: mapDraft(tpl), bidMultiplier });
    const Panel = getPanel();
    render(<Panel step={useStore.getState().sequence[0]} />);
  };

  test("shown under the preview for a max-price template, using the custom max price", () => {
    setup("mp2", 2);
    expect(screen.getByTestId("estimated-results")).toBeInTheDocument();
    expect(screen.getByTestId("estimate-caption")).toHaveTextContent("For a custom max of ₹1.60 per message");
    expect(screen.getByTestId("estimate-cost").textContent).not.toBe("—");
  });

  test("caption names the template max when no multiplier is set", () => {
    setup("mp2");
    expect(screen.getByTestId("estimate-caption")).toHaveTextContent("For the template max of ₹0.80 per message");
  });

  test("blank when the multiplied price is outside ₹0.25–₹1.60", () => {
    setup("mp1", 3);
    expect(screen.getByTestId("estimate-cost")).toHaveTextContent("—");
  });

  test("not shown for a regular template", () => {
    setup(null);
    expect(screen.queryByTestId("estimated-results")).not.toBeInTheDocument();
  });
});
