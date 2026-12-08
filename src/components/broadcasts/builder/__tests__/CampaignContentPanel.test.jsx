import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import CampaignContentPanel from "../CampaignContentPanel";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";
import { WHATSAPP_CATALOG_TEMPLATES, mapCatalogTemplateToDraft } from "../templateCatalog";

const useStore = useBroadcastBuilderStore;

function Panel() {
  const step = useStore((s) => s.sequence[0]);
  return <CampaignContentPanel step={step} />;
}

beforeEach(() => {
  useStore.getState().reset();
});

describe("CampaignContentPanel", () => {
  it("shows NO TEMPLATE SELECTED for a non-WhatsApp channel", () => {
    useStore.getState().addPrimaryStep("sms");
    render(<Panel />);
    expect(screen.getByText("NO TEMPLATE SELECTED")).toBeInTheDocument();
  });

  it("is reserved for the preview: no inline template list, an empty preview with Select template", () => {
    useStore.getState().addPrimaryStep("whatsapp");
    render(<Panel />);
    expect(screen.queryByTestId("template-gallery-panel")).not.toBeInTheDocument();
    expect(screen.getByTestId("template-preview-empty")).toBeInTheDocument();
  });

  it("Select template opens the gallery modal; picking + Confirm shows the preview", () => {
    useStore.getState().addPrimaryStep("whatsapp");
    render(<Panel />);
    fireEvent.click(screen.getByTestId("select-template-btn"));
    expect(screen.getByPlaceholderText("Search templates…")).toBeInTheDocument();
    fireEvent.click(screen.getAllByText("order_shipped_utility")[0]);
    fireEvent.click(screen.getByTestId("setup-confirm"));

    expect(useStore.getState().sequence[0].channel_config.template.name).toBe("order_shipped_utility");
    expect(screen.getByTestId("template-preview-mode")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Search templates…")).not.toBeInTheDocument();
  });

  it("Change reopens the gallery and keeps the current template until a new one is confirmed", () => {
    useStore.getState().addPrimaryStep("whatsapp");
    const id = useStore.getState().sequence[0].id;
    useStore.getState().updateStepChannelConfig(id, { template: mapCatalogTemplateToDraft(WHATSAPP_CATALOG_TEMPLATES[0]) });
    render(<Panel />);
    fireEvent.click(screen.getByTestId("change-template-btn"));
    expect(screen.getByPlaceholderText("Search templates…")).toBeInTheDocument();
    expect(useStore.getState().sequence[0].channel_config.template.name).toBe(WHATSAPP_CATALOG_TEMPLATES[0].name);
  });

  it("Edit opens UnifiedTemplateModal pre-filled, and Save writes the edited draft", () => {
    useStore.getState().addPrimaryStep("whatsapp");
    const id = useStore.getState().sequence[0].id;
    const first = WHATSAPP_CATALOG_TEMPLATES[0];
    useStore.getState().updateStepChannelConfig(id, { template: mapCatalogTemplateToDraft(first) });
    render(<Panel />);
    fireEvent.click(screen.getByTestId("edit-template-btn"));

    expect(screen.getByDisplayValue(first.name)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Save"));
    expect(useStore.getState().sequence[0].channel_config.template.name).toBe(first.name);
    expect(useStore.getState().templatePicker).toBeNull();
  });
});
