import React from "react";
import { useBroadcastBuilderStore } from "@/store/broadcastBuilderStore";
import TriggerConditionEditor from "./TriggerConditionEditor";
import WhatsAppBroadcastDetails from "./WhatsAppBroadcastDetails";
import WhatsAppFollowupDetails from "./WhatsAppFollowupDetails";
import BidMultiplierControl from "@/components/templates/whatsapp/BidMultiplierControl";

export default function CenterConfigPanel({ step }) {
  const meta = useBroadcastBuilderStore((s) => s.meta);
  const patchMeta = useBroadcastBuilderStore((s) => s.patchMeta);
  const updateStepChannelConfig = useBroadcastBuilderStore((s) => s.updateStepChannelConfig);

  if (!step) {
    return (
      <div className="flex-1 border-r border-border bg-white p-4" data-testid="center-config-panel">
        <p className="text-sm text-text-muted">Select a step to configure it.</p>
      </div>
    );
  }

  // Shown only when the step's WhatsApp template was created with a maximum price.
  const maxPrice = step.channel === "whatsapp" ? step.channel_config?.template?.maxPrice : null;
  const bidMultiplier = maxPrice ? (
    <BidMultiplierControl
      maxPrice={maxPrice}
      value={step.channel_config?.bidMultiplier}
      onChange={(bidMultiplier) => updateStepChannelConfig(step.id, { bidMultiplier })}
      label="Broadcast"
      className="mt-6"
    />
  ) : null;

  return (
    <div className="flex-1 border-r border-border bg-white p-4 overflow-y-auto" data-testid="center-config-panel">
      {step.is_primary ? (
        <div className="space-y-6">
          <div>
            <label className="block text-[12px] font-medium text-text-secondary mb-1">Broadcast Name</label>
            <input
              type="text"
              value={meta.name}
              onChange={(e) => patchMeta({ name: e.target.value })}
              data-testid="broadcast-name-field"
              className="w-full border border-border rounded-md px-3 py-2 text-sm"
            />
          </div>
          {step.channel === "whatsapp" && <WhatsAppBroadcastDetails step={step} />}
          {bidMultiplier}
        </div>
      ) : (
        <>
          <TriggerConditionEditor step={step} />
          {step.channel === "whatsapp" && <WhatsAppFollowupDetails step={step} />}
          {bidMultiplier}
        </>
      )}
    </div>
  );
}
