import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import GrowthStrip from "@/components/flows/growth/GrowthStrip";
import GrowthMapDrawer from "@/components/flows/growth/GrowthMapDrawer";
import Celebrations from "@/components/flows/growth/Celebrations";
import { useGrowthMap } from "@/components/flows/growth/useGrowthMap";
import { track } from "@/components/flows/growth/analytics";
import FlowTemplateLibrary from "@/components/flows/templateLibrary/FlowTemplateLibrary";
import { FLOW_TEMPLATES } from "@/components/flows/templateLibrary/flowTemplates";

/**
 * Growth Map strip + "Jumpstart using templates" library, shared by
 * /flows/create (v1) and /flows-v2/create (v2). `builderPath` is the only
 * difference between the two pages.
 */
export default function JourneyStartSection({ builderPath }) {
  const navigate = useNavigate();
  const gm = useGrowthMap();
  const [mapOpen, setMapOpen] = useState(false);
  const [badgeId, setBadgeId] = useState(null);

  const openMap = () => { setBadgeId(null); setMapOpen(true); track("growth_map_opened", { persona: gm.personaId }); };
  const openBadge = (id) => { setBadgeId(id); setMapOpen(true); };

  const startFromTemplate = (templateId, meta = {}) => {
    const tpl = FLOW_TEMPLATES.find((t) => t.id === templateId);
    track("template_used", { templateId, ...meta });
    if (meta.enableIdentify) toast.info("Fastrr Identify setup opens with this journey.");
    toast.success(`Loading "${tpl?.name || "journey"}" template…`);
    navigate(builderPath, { state: { templateId, ...meta } });
  };

  return (
    <div className="space-y-6">
      <GrowthStrip gm={gm} onUseTemplate={startFromTemplate} onOpenMap={openMap} onOpenBadge={openBadge} />
      <FlowTemplateLibrary gm={gm} onUseTemplate={startFromTemplate} onBlank={() => navigate(builderPath)} />
      <GrowthMapDrawer
        open={mapOpen}
        onOpenChange={setMapOpen}
        gm={gm}
        selectedBadgeId={badgeId}
        onSelectBadge={setBadgeId}
        onUseTemplate={startFromTemplate}
      />
      <Celebrations gm={gm} onOpenBadge={openBadge} />
    </div>
  );
}
