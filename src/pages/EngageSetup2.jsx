import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Store } from "lucide-react";
import SetupProgressBar from "@/components/engage2/setup/SetupProgressBar";
import SelectRecapStep from "@/components/engage2/setup/SelectRecapStep";
import VerifyStoreStep from "@/components/engage2/setup/VerifyStoreStep";
import FundWalletStep from "@/components/engage2/setup/FundWalletStep";
import WhatsAppSetupStep from "@/components/engage2/setup/WhatsAppSetupStep";

const STEP_SELECT = 0;
const STEP_STORE = 1;
const STEP_WALLET = 2;
const STEP_WHATSAPP = 3;

export default function EngageSetupPage() {
  const navigate = useNavigate();
  // Arriving here means Continue was already clicked on the listing page —
  // step 0 (select) is "done" the moment you land here, so start on the
  // store-verification step; step 0 stays reachable via the progress bar as a recap.
  const [step, setStep] = useState(STEP_STORE);
  const [furthestStep, setFurthestStep] = useState(STEP_STORE);
  // The Shopify store the Engage account was created for (null until confirmed).
  const [linkedAccount, setLinkedAccount] = useState(null);

  function goToStep(next) {
    // Wallet/WhatsApp are tied to the store, so they stay locked until one is confirmed.
    if (next > STEP_STORE && !linkedAccount) return;
    setStep(next);
    setFurthestStep((f) => Math.max(f, next));
  }

  function handleChangeStore() {
    setLinkedAccount(null);
    setStep(STEP_STORE);
    setFurthestStep(STEP_STORE);
  }

  function handleWhatsAppConfirm() {
    navigate("/engage-2/meta-embedded-signup");
  }

  return (
    <div className="min-h-screen bg-app-bg" data-testid="page-engage-setup">
      <div className="max-w-[900px] mx-auto px-6 py-10">
        <SetupProgressBar currentStep={step} furthestStep={furthestStep} onStepClick={goToStep} />
        {linkedAccount && step > STEP_STORE && (
          <div
            className="flex items-center gap-2 -mt-6 mb-6 text-xs text-text-secondary"
            data-testid="setup-linked-store-chip"
          >
            <Store className="w-3.5 h-3.5 text-primary" />
            Setting up for
            <strong className="text-text-primary">{linkedAccount.domain}</strong>·
            {linkedAccount.cid}
            <button
              type="button"
              onClick={() => setStep(STEP_STORE)}
              className="font-medium text-primary hover:text-primary-hover"
            >
              View
            </button>
          </div>
        )}
        {step === STEP_SELECT && <SelectRecapStep />}
        {step === STEP_STORE && (
          <VerifyStoreStep
            linkedAccount={linkedAccount}
            onLinked={setLinkedAccount}
            onChange={handleChangeStore}
            onDone={() => goToStep(STEP_WALLET)}
          />
        )}
        {step === STEP_WALLET && (
          <FundWalletStep onDone={() => goToStep(STEP_WHATSAPP)} onSkip={() => goToStep(STEP_WHATSAPP)} />
        )}
        {step === STEP_WHATSAPP && <WhatsAppSetupStep onConfirm={handleWhatsAppConfirm} />}
      </div>
    </div>
  );
}
