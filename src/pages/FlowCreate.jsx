import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, MessageCircle, Mail,
  MessageSquare, Bell, Phone, ChevronRight, ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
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
export default function FlowCreatePage() {
  const navigate = useNavigate();
  const openWith = useConversationStore((s) => s.openWith);
  const [prompt, setPrompt] = useState("");
  const chipsRef = useRef(null);

  const handleUseTemplate = (tpl) => {
    if (tpl.blank) {
      navigate("/flows/builder/new");
      return;
    }
    toast.success(`Loading "${tpl.name}" template…`);
    navigate("/flows/builder/new");
  };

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
    <div className="space-y-8 animate-fade-in-up max-w-[1200px] mx-auto" data-testid="page-flow-create">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={() => navigate("/flows")}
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
              data-testid="flows-build-ai-btn"
              onClick={() =>
                openWith({
                  seedMessage: "I want to build a new flow. Help me find the best opportunity and design it.",
                  pinnedAgent: "aryan",
                  source: "flows_header",
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-white text-sm font-medium hover:opacity-90"
              style={{ backgroundColor: PRIMARY }}
            >
              <Sparkles className="w-4 h-4" />
              Build with AI
            </button>
            <button
              type="button"
              onClick={() => navigate("/flows/builder/new")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-border bg-surface text-text-primary text-sm font-medium hover:bg-slate-50"
            >
              Create from Scratch
            </button>
          </div>
        </div>
      </div>

      {/* Section 1 — AI Recommendations */}
      <div className="bg-white border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ backgroundColor: PRIMARY + "18" }}
          >
            <Sparkles className="w-4 h-4" style={{ color: PRIMARY }} />
          </span>
          <div>
            <div className="text-[14px] font-semibold text-text-primary">AI Recommendation</div>
            <div className="text-[11px] text-text-muted">Curated by AI Team. Based on your store performance</div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AI_RECO.map((tpl) => (
            <AIRecoCard key={tpl.id} tpl={tpl} onUse={handleUseTemplate} />
          ))}
        </div>
      </div>

      {/* Section 2 — AI Flow Assist */}
      <div
        className="rounded-xl p-6 border border-border"
        style={{
          background: "linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 40%, #FAF5FF 100%)",
        }}
      >
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[16px] font-medium text-text-secondary">Create using</span>
            <span className="text-[16px] font-semibold text-text-primary flex items-center gap-1">
              AI Flow Assist
              <Sparkles className="w-4 h-4" style={{ color: PRIMARY }} />
            </span>
          </div>
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleAssistSubmit();
            }
          }}
          rows={3}
          placeholder="Enter your prompt. Example: Send a policy renewal reminder flow for insurance customers whose policy expires in 15 days."
          className="w-full px-4 py-3 rounded-lg border border-border bg-white text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary/60 resize-none"
        />

        {prompt.trim() && (
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={handleAssistSubmit}
              className="px-4 py-1.5 rounded-md text-white text-[12px] font-medium hover:opacity-90"
              style={{ backgroundColor: PRIMARY }}
            >
              Build with AI →
            </button>
          </div>
        )}

        {/* Scrollable chips */}
        <div className="mt-3 relative">
          <div
            ref={chipsRef}
            className="flex gap-2 overflow-x-auto no-scrollbar pb-1"
          >
            {ASSIST_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setPrompt(chip)}
                className="flex-shrink-0 px-3 py-1.5 rounded-full border border-border bg-white text-[11px] text-text-secondary hover:border-primary/50 hover:text-primary hover:bg-white transition-colors whitespace-nowrap"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </div>

      <JourneyStartSection builderPath="/flows/builder/new" />
    </div>
  );
}
