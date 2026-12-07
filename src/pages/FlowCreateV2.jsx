import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, MessageCircle, Mail,
  MessageSquare, Bell, Phone, ChevronRight, ArrowLeft,
} from "lucide-react";
import { useConversationStore } from "@/store/uiStore";
import JourneyStartSection from "@/components/flows/JourneyStartSection";

// ── brand tokens ──────────────────────────────────────────────────────────────
const PRIMARY = "#6C3AE8";

const CHANNEL_ICONS = {
  whatsapp: { Icon: MessageCircle, color: "#25D366", label: "WhatsApp" },
  email:    { Icon: Mail,          color: "#3B82F6", label: "Email"    },
  sms:      { Icon: MessageSquare, color: "#F59E0B", label: "SMS"      },
  push:     { Icon: Bell,          color: "#8B5CF6", label: "Push"     },
  phone:    { Icon: Phone,         color: "#64748B", label: "Phone"    },
};


function ChannelIcon({ type }) {
  const meta = CHANNEL_ICONS[type];
  if (!meta) return null;
  const { Icon, color } = meta;
  return (
    <span
      className="w-7 h-7 rounded-full flex items-center justify-center"
      style={{ backgroundColor: color + "18" }}
      title={meta.label}
    >
      <Icon className="w-3.5 h-3.5" style={{ color }} />
    </span>
  );
}

// ── AI-recommended templates ──────────────────────────────────────────────────
const AI_RECO = [
  {
    id: "r1",
    name: "Cart Recovery",
    desc: "Bring back users who abandoned their cart in the last 24 hours.",
    badge: "High conversion potential",
    channels: ["whatsapp", "email"],
  },
  {
    id: "r2",
    name: "Winback — 60 Day Lapsed",
    desc: "Re-engage customers who haven't ordered in 60+ days.",
    badge: "3.2x ROI expected",
    channels: ["whatsapp", "push"],
  },
  {
    id: "r3",
    name: "Welcome Series",
    desc: "Warm-up journey for first-time signups across channels.",
    badge: "Boosts activation by 24%",
    channels: ["email", "whatsapp"],
  },
];

// ── AI Flow Assist chips ──────────────────────────────────────────────────────
const ASSIST_CHIPS = [
  "Re-Engage Inactive Users — Multi-Channel",
  "Feedback Collection Post-Purchase",
  "Abandoned Cart Reminder — Multi-Channel",
  "Upsell to Recent Buyers — Multi-Channel",
  "Browse Abandonment — Multi-Channel",
  "Post-Delivery Review Request",
  "Win-Back Lapsed VIPs",
];


// ── sub-components ────────────────────────────────────────────────────────────
function AIRecoCard({ tpl, onUse }) {
  return (
    <div className="bg-white border border-border rounded-lg p-4 flex flex-col hover:shadow-sm transition-shadow">
      <h3 className="text-[13px] font-semibold text-text-primary mb-1">{tpl.name}</h3>
      <p className="text-[12px] text-text-secondary flex-1 mb-3 leading-relaxed">{tpl.desc}</p>
      <div className="flex items-center gap-1 mb-3">
        <Sparkles className="w-3 h-3 text-primary" />
        <span className="text-[11px] text-primary font-medium">{tpl.badge}</span>
      </div>
      <div className="flex items-center gap-1.5 mb-4">
        {tpl.channels.map((c) => <ChannelIcon key={c} type={c} />)}
      </div>
      <button
        type="button"
        onClick={() => onUse(tpl)}
        className="w-full px-3 py-1.5 rounded-md border border-primary text-primary text-[12px] font-medium hover:bg-primary-tint flex items-center justify-center gap-1"
      >
        Use Template <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────
export default function FlowCreateV2Page() {
  const navigate = useNavigate();
  const openWith = useConversationStore((s) => s.openWith);
  const [prompt, setPrompt] = useState("");
  const chipsRef = useRef(null);

  const handleAssistSubmit = () => {
    const text = prompt.trim();
    if (!text) return;
    openWith({
      seedMessage: `${text}\n\nBuild me a complete flow for this. Design the full sequence — trigger, channels, timing — and show me the flow preview.`,
      pinnedAgent: "dev",
      source: "flow_assist",
    });
    setPrompt("");
  };


  return (
    <div className="space-y-8 animate-fade-in-up max-w-[1200px] mx-auto" data-testid="page-flow-create-v2">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={() => navigate("/flows-v2")}
          className="inline-flex items-center gap-1 text-[12px] text-text-muted hover:text-text-secondary mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Flows
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-[28px] tracking-tight text-text-primary">
              Create{" "}
              <span className="font-bold">
                Flows
              </span>
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              Start with a template or build from scratch
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => navigate("/flows-v2/builder/new")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-border bg-surface text-text-primary text-sm font-medium hover:bg-slate-50"
            >
              Create from Scratch
            </button>
          </div>
        </div>
      </div>

      <JourneyStartSection builderPath="/flows-v2/builder/new" />
    </div>
  );
}
