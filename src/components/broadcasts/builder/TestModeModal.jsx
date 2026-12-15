import React, { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DEFAULT_TEST_PHONE_NUMBERS } from "@/components/settings/team/constants";

const digitsOf = (v) => v.replace(/\D/g, "");
// 10-digit Indian mobile, optionally with +91 / 91 in front.
const isValidPhone = (v) => {
  const d = digitsOf(v);
  return d.length === 10 || (d.length === 12 && d.startsWith("91"));
};

// Sends a test of one template. `templateName` / `label` (e.g. "Category change · Fallback 1") are optional:
// without them it is the generic "Send a test message" modal used from the top bar.
export default function TestModeModal({ open, onClose, templateName, label }) {
  const [phone, setPhone] = useState("");
  const valid = isValidPhone(phone);
  const showError = phone.trim() !== "" && !valid;

  const close = () => { setPhone(""); onClose(); };
  const handleSend = () => {
    if (!valid) return;
    toast.success(templateName ? `Test of ${templateName} sent to ${phone}` : `Test message sent to ${phone}`);
    close();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <DialogContent data-testid="test-mode-modal" className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{templateName ? "Test this template" : "Send a test message"}</DialogTitle>
          <DialogDescription className={templateName ? "" : "sr-only"}>
            {templateName ? (
              <span data-testid="test-mode-template">
                {label && <span className="font-medium text-text-primary">{label}: </span>}
                <span className="font-mono">{templateName}</span> is sent to this number with sample values.
              </span>
            ) : (
              "Enter a phone number to receive a test message."
            )}
          </DialogDescription>
        </DialogHeader>
        <label className="block text-[12px] font-medium text-text-secondary" htmlFor="test-mode-phone">Phone number</label>
        <input
          id="test-mode-phone"
          type="tel"
          data-testid="test-mode-phone-input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleSend(); }}
          placeholder="+91 98765 43210"
          aria-invalid={showError}
          className={`w-full border rounded-md px-3 py-2 text-sm ${showError ? "border-rose-400" : "border-border"}`}
        />
        {showError && <p className="-mt-2 text-[11px] text-rose-600" data-testid="test-mode-phone-error">Enter a valid 10-digit mobile number.</p>}
        <div>
          <div className="mb-1.5 text-[11px] text-text-muted">Saved test numbers</div>
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_TEST_PHONE_NUMBERS.map((p) => (
              <button
                key={p}
                type="button"
                data-testid={`test-mode-saved-${p}`}
                onClick={() => setPhone(p)}
                className={`rounded-full border px-2.5 py-1 text-[11.5px] tabular-nums ${phone === p ? "border-primary bg-primary/5 text-primary" : "border-border text-text-secondary hover:bg-slate-50"}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          data-testid="test-mode-send-btn"
          disabled={!valid}
          onClick={handleSend}
          className="w-full px-4 py-2 rounded-md bg-primary text-white text-sm font-medium disabled:opacity-40"
        >
          Send Test
        </button>
      </DialogContent>
    </Dialog>
  );
}
