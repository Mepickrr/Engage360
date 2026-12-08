import React, { useState } from "react";
import { Zap, Users, BadgeCheck, SlidersHorizontal, X, Mail, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import MaxPricingActivateModal from "./MaxPricingActivateModal";
import { useMaxPricingStatus } from "./maxPricingStatus";

const BENEFITS = [
  { icon: Users, title: "Reach more customers", text: "A higher max price can lift delivery rate and reach on big sale days." },
  { icon: BadgeCheck, title: "Pay only for delivered", text: "Meta charges your max price or lower, and only when a message is delivered." },
  { icon: SlidersHorizontal, title: "Control spend per send", text: "Fine-tune each broadcast or journey with a bid multiplier. The template stays as it is." },
];

// Header image: a delivery-rate chart lifting as the max price goes up.
function HeroVisual() {
  const bars = [
    { h: 34, label: "0.75×" },
    { h: 52, label: "1×" },
    { h: 70, label: "1.5×" },
    { h: 88, label: "2×", hot: true },
  ];
  return (
    <div className="relative hidden w-[210px] shrink-0 lg:block" aria-hidden="true">
      <div className="rounded-xl border border-white/60 bg-white/80 p-3 shadow-sm backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Delivery rate</span>
          <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">▲ higher</span>
        </div>
        <div className="flex h-[92px] items-end gap-2.5 border-b border-slate-200 px-1">
          {bars.map((b) => (
            <div key={b.label} className="flex flex-1 flex-col items-center justify-end">
              <div className={`w-full rounded-t-md ${b.hot ? "bg-violet-600" : "bg-violet-200"}`} style={{ height: b.h }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-2.5 px-1">
          {bars.map((b) => (
            <span key={b.label} className="flex-1 text-center text-[9.5px] text-slate-500">{b.label}</span>
          ))}
        </div>
      </div>
      <div className="absolute -left-4 -top-3 flex items-center gap-1 rounded-full border border-violet-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-violet-700 shadow-sm">
        <Zap size={11} className="fill-violet-600 text-violet-600" /> Max ₹1.50 / msg
      </div>
    </div>
  );
}

export default function MaxPricingBanner({ testIdPrefix = "page", className = "mb-6" }) {
  const { status, dismissed, setStatus, dismiss } = useMaxPricingStatus();
  const [open, setOpen] = useState(false);

  const requestActivation = () => {
    setStatus("pending");
    setOpen(false);
    toast.success("Activation requested. Check your inbox for Meta's email.");
  };

  const modal = <MaxPricingActivateModal open={open} onOpenChange={setOpen} onConfirm={requestActivation} pending={status === "pending"} />;

  // Requested, waiting for the seller to accept Meta's email.
  if (status === "pending") {
    return (
      <>
        <div
          className={`${className} flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5`}
          data-testid={`${testIdPrefix}-max-pricing-pending`}
        >
          <Mail size={16} className="shrink-0 text-amber-600" />
          <p className="min-w-0 flex-1 text-[13px] text-amber-900">
            <strong>Max pricing is almost ready.</strong> Accept the terms in the email Meta sent to your WhatsApp Business account admin to finish activation.
          </p>
          <button type="button" onClick={() => setOpen(true)} className="text-[12.5px] font-medium text-amber-800 underline-offset-2 hover:underline">
            How it works
          </button>
          <button
            type="button"
            onClick={() => toast("We've asked Meta to resend the email.")}
            className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[12.5px] font-medium text-amber-800 hover:bg-amber-100"
          >
            Resend email
          </button>
        </div>
        {modal}
      </>
    );
  }

  if (dismissed) return null;

  return (
    <>
      <section
        className={`${className} relative overflow-hidden rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-indigo-50 px-5 py-4`}
        data-testid={`${testIdPrefix}-max-pricing-banner`}
        aria-label="Boost delivery with Max pricing"
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="absolute right-2.5 top-2.5 rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600"
        >
          <X size={14} />
        </button>

        <div className="flex items-center gap-8">
          <div className="min-w-0 flex-1">
            <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              <Zap size={10} className="fill-white" /> New · WhatsApp marketing
            </span>
            <h2 className="text-[17px] font-semibold text-slate-900">Boost delivery with Max pricing</h2>
            <p className="mt-0.5 max-w-2xl text-[13px] text-slate-600">
              Maximum price is the most that you&apos;re willing to pay to deliver a message to a customer. Setting a maximum price can help you drive higher ROI and have more control over your marketing spend.
            </p>

            <ul className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-3">
              {BENEFITS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-2">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-violet-600 shadow-sm ring-1 ring-violet-100">
                    <Icon size={13} />
                  </span>
                  <span>
                    <span className="block text-[12.5px] font-semibold text-slate-900">{title}</span>
                    <span className="block text-[11.5px] leading-snug text-slate-500">{text}</span>
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => setOpen(true)}
              data-testid={`${testIdPrefix}-max-pricing-activate`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-violet-600 px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-violet-700"
            >
              Activate now <ArrowRight size={14} />
            </button>
          </div>
          <HeroVisual />
        </div>
      </section>
      {modal}
    </>
  );
}
