import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { FastrrSignalsModalHost } from "@/components/signals/FastrrSignalsModal";

import "@/App.css";

import AppShell from "@/components/layout/AppShell";
import CampaignsPage from "@/pages/Campaigns";
import BroadcastsPage from "@/pages/Broadcasts";
import CampaignBuilderPage from "@/pages/CampaignBuilderPage";
import BroadcastBuilderPage from "@/pages/BroadcastBuilderPage";
import PushPage from "@/pages/Push";
import FastrrEngagePage from "@/pages/FastrrEngage";
import FastrrEngagePanel from "@/components/engage/FastrrEngagePanel";
import EngageAccountSetupPage from "@/pages/EngageAccountSetup";
import MetaEmbeddedSignup from "@/pages/MetaEmbeddedSignup";
import FastrrJourneyPage from "@/pages/FastrrJourney";
import FastrrEngagePage2 from "@/pages/FastrrEngage2";
import FastrrEngagePanel2 from "@/components/engage2/FastrrEngagePanel2";
import EngageSetupPage2 from "@/pages/EngageSetup2";
import MetaEmbeddedSignup2 from "@/pages/MetaEmbeddedSignup2";
import FastrrJourneyPage2 from "@/pages/FastrrJourney2";
import FlowsPage from "@/pages/Flows";
import FlowBuilder from "@/pages/FlowBuilder";
import FlowCreatePage from "@/pages/FlowCreate";
import FlowsV2Page from "@/pages/FlowsV2";
import FlowBuilderV2 from "@/pages/FlowBuilderV2";
import FlowCreateV2Page from "@/pages/FlowCreateV2";
import FlowAnalyticsV2 from "@/pages/FlowAnalyticsV2";
import InstagramPage from "@/pages/Instagram";
import SegmentsPage from "@/pages/Segments";
import SegmentBuilderPage from "@/pages/SegmentBuilderPage";
import AudiencePage from "@/pages/Audience";
import AgentsPage from "@/pages/Agents";
import HomeV2Page from "@/pages/HomeV2";
import HomeV3Page from "@/pages/HomeV3";
import HomeV4Page from "@/pages/HomeV4";
import HomeV5Page from "@/pages/HomeV5";
import HomeV6Page from "@/pages/HomeV6";
import AnalyticsPage from "@/pages/Analytics";
import FlowAnalytics from "@/pages/FlowAnalytics";
import TemplatesPage from "@/pages/Templates";
import WhatsAppTemplateCreatePage from "@/pages/WhatsAppTemplateCreate";
import SettingsPage from "@/pages/Settings";
import NotFoundPage from "@/pages/NotFound";
import ConversationPanel from "@/components/conversation/ConversationPanel";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 60 * 1000,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            {/* Home V6 is the default home page. /agents kept as the AI Agents surface. */}
            <Route path="/" element={<HomeV6Page />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="/home-v6" element={<HomeV6Page />} />
            <Route path="/home-v2" element={<HomeV2Page />} />
            <Route path="/home-v3" element={<HomeV3Page />} />
            <Route path="/home-v4" element={<HomeV4Page />} />
            <Route path="/home-v5" element={<HomeV5Page />} />
            <Route path="/campaigns" element={<CampaignsPage />} />
            <Route path="/fastrr/broadcasts" element={<BroadcastsPage />} />
            <Route path="/fastrr/broadcasts/builder/new" element={<BroadcastBuilderPage />} />
            <Route path="/fastrr/broadcasts/builder/:id" element={<BroadcastBuilderPage />} />
            <Route path="/campaigns/builder/new" element={<CampaignBuilderPage />} />
            <Route path="/campaigns/builder/:id" element={<CampaignBuilderPage />} />
            <Route path="/push" element={<PushPage />} />
            <Route path="/flows" element={<FlowsPage />} />
            <Route path="/flows/create" element={<FlowCreatePage />} />
            <Route path="/flows/builder/new" element={<FlowBuilder />} />
            <Route path="/flows/builder/:id" element={<FlowBuilder />} />
            <Route path="/flows/builder/:id/analytics" element={<FlowAnalytics />} />
            <Route path="/flows-v2" element={<FlowsV2Page />} />
            <Route path="/flows-v2/create" element={<FlowCreateV2Page />} />
            <Route path="/flows-v2/builder/new" element={<FlowBuilderV2 />} />
            <Route path="/flows-v2/builder/:id" element={<FlowBuilderV2 />} />
            <Route path="/flows-v2/builder/:id/analytics" element={<FlowAnalyticsV2 />} />
            <Route path="/instagram" element={<InstagramPage />} />
            <Route path="/segments" element={<SegmentsPage />} />
            <Route path="/segments/builder/new" element={<SegmentBuilderPage />} />
            <Route path="/segments/builder/:id" element={<SegmentBuilderPage />} />
            <Route path="/audience" element={<AudiencePage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/templates/new/whatsapp" element={<WhatsAppTemplateCreatePage />} />
            <Route path="/analytics" element={<Navigate to="/analytics/overview" replace />} />
            <Route path="/analytics/:tab" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/fastrr-engage" element={<FastrrEngagePage />} />
            <Route path="/fastrr-engage-2" element={<FastrrEngagePage2 />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="/engage/account-setup" element={<EngageAccountSetupPage />} />
          <Route path="/engage/meta-embedded-signup" element={<MetaEmbeddedSignup />} />
          <Route path="/fastrr-journey" element={<FastrrJourneyPage />} />
          <Route path="/engage-2/setup" element={<EngageSetupPage2 />} />
          <Route path="/engage-2/meta-embedded-signup" element={<MetaEmbeddedSignup2 />} />
          <Route path="/fastrr-journey-2" element={<FastrrJourneyPage2 />} />
        </Routes>
        <ConversationPanel />
        <FastrrEngagePanel />
        <FastrrEngagePanel2 />
        <Toaster richColors position="top-right" />
        <FastrrSignalsModalHost />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
