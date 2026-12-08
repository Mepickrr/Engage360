import React from "react";
import { useNavigate } from "react-router-dom";
import { Mail, FileText, SlidersHorizontal, Send, ChevronRight, CheckCircle2, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

// Mini visuals for each step, echoing what the seller will see in the product.
const TemplateVisual = () => (
  <div className="rounded-md border border-slate-200 bg-white p-2 text-[10px]">
    <div className="mb-1 text-slate-500">Pricing</div>
    <div className="flex items-center justify-between rounded border border-violet-500 bg-violet-50 px-1.5 py-1">
      <span className="font-medium text-violet-800">Max price</span>
      <span className="font-semibold text-violet-800">₹1.00</span>
    </div>
  </div>
);

const MultiplierVisual = () => (
  <div className="rounded-md border border-slate-200 bg-white p-2 text-[10px]">
    <div className="mb-1 flex items-center justify-between text-slate-500">
      <span>Bid multiplier</span>
      <span className="font-semibold text-violet-700">1.5×</span>
    </div>
    <div className="relative h-1.5 rounded-full bg-slate-200">
      <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-violet-600" />
      <div className="absolute -top-[3px] left-[37%] h-3 w-3 rounded-full border-2 border-white bg-violet-600 shadow" />
    </div>
    <div className="mt-1.5 text-right text-slate-600">₹1.00 × 1.5 = <strong className="text-slate-900">₹1.50</strong></div>
  </div>
);

const RunVisual = () => (
  <div className="space-y-1 rounded-md border border-slate-200 bg-white p-2 text-[10px]">
    <div className="ml-auto w-fit rounded-md bg-emerald-50 px-1.5 py-1 text-emerald-900">Hi Priya, our sale is live!</div>
    <div className="flex items-center justify-end gap-1 text-emerald-700">
      <CheckCircle2 size={11} /> Delivered · charged ≤ ₹1.50
    </div>
  </div>
);

const STEPS = [
  {
    icon: FileText,
    title: "Create a max price template",
    text: "When creating a Marketing template, choose Max price and set the most Meta can charge per delivery.",
    visual: TemplateVisual,
  },
  {
    icon: SlidersHorizontal,
    title: "Set the bid multiplier",
    text: "In a broadcast, campaign or journey, turn on Advanced pricing to scale the max price for that send.",
    visual: MultiplierVisual,
  },
  {
    icon: Send,
    title: "Run your broadcast or journey",
    text: "Meta charges your max price or lower, only for messages that are delivered.",
    visual: RunVisual,
  },
];

export default function MaxPricingActivateModal({ open, onOpenChange, onConfirm, pending = false }) {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[760px] gap-0 overflow-hidden p-0" data-testid="max-pricing-modal">
        <div className="border-b border-slate-100 px-6 pb-4 pt-5">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-600">
            <Zap size={12} className="fill-violet-600" /> Max pricing
          </div>
          <DialogTitle className="text-[18px] font-semibold text-slate-900">
            {pending ? "Finish activating Max pricing" : "Activate Max pricing"}
          </DialogTitle>
          <DialogDescription className="mt-1 text-[13px] text-slate-500">
            Takes one confirmation from you, then you&apos;re ready to set max prices on marketing templates.
          </DialogDescription>
        </div>

        <div className="space-y-5 px-6 py-5">
          {/* Meta's email confirmation */}
          <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5" data-testid="max-pricing-email-notice">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-amber-600 ring-1 ring-amber-200">
              <Mail size={16} />
            </span>
            <div className="text-[12.5px] leading-relaxed text-amber-900">
              <div className="font-semibold">Meta will send you an email to confirm</div>
              {pending ? "We've sent the request. " : "After you request activation, "}
              Meta emails the admin of your WhatsApp Business account. <strong>Open that email and accept the Max pricing terms</strong>.
              Max pricing switches on only after you accept.
            </div>
          </div>

          {/* How it works, once active */}
          <div>
            <div className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-slate-500">Once active, here&apos;s how it works</div>
            <ol className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch" data-testid="max-pricing-steps">
              {STEPS.map(({ icon: Icon, title, text, visual: Visual }, i) => (
                <React.Fragment key={title}>
                  <li className="flex flex-col rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-600 text-[11px] font-semibold text-white">{i + 1}</span>
                      <Icon size={14} className="text-violet-600" />
                    </div>
                    <div className="text-[13px] font-semibold text-slate-900">{title}</div>
                    <p className="mb-3 mt-0.5 flex-1 text-[11.5px] leading-snug text-slate-500">{text}</p>
                    <Visual />
                  </li>
                  {i < STEPS.length - 1 && (
                    <li aria-hidden="true" className="hidden items-center text-slate-300 md:flex">
                      <ChevronRight size={18} />
                    </li>
                  )}
                </React.Fragment>
              ))}
            </ol>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          {pending ? (
            <button
              type="button"
              onClick={() => { onOpenChange(false); navigate("/templates/new/whatsapp"); }}
              className="text-[12.5px] font-medium text-violet-700 hover:underline"
            >
              Create a max price template →
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:bg-slate-100"
            >
              {pending ? "Close" : "Not now"}
            </button>
            {!pending && (
              <button
                type="button"
                onClick={onConfirm}
                data-testid="max-pricing-confirm"
                className="rounded-md bg-violet-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-violet-700"
              >
                Request activation
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
