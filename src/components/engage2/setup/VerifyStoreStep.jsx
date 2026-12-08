import React, { useEffect, useRef, useState } from "react";
import { Store, CheckCircle2, Plus, ShieldCheck, ChevronDown, Check, ArrowLeft } from "lucide-react";
import { LINKED_STORE_ACCOUNTS, makeEngageAccountId } from "./storeAccounts";

const inputClass =
  "w-full h-10 px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:outline-none focus:border-primary";

// One column template shared by the header row and every account row, so
// Domain / CID / Email / Phone line up exactly.
const COLS = "grid grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,1.3fr)_minmax(0,1fr)] gap-4";
const COLUMN_LABELS = ["Domain", "CID", "Email id", "Phone number"];

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-text-secondary mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-text-muted mt-1">{hint}</span>}
    </label>
  );
}

function DetailRow({ label, value, testId }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b border-border last:border-b-0 text-sm">
      <span className="text-text-secondary">{label}</span>
      <span className="font-semibold text-text-primary text-right" data-testid={testId}>
        {value}
      </span>
    </div>
  );
}

function AccountCells({ account }) {
  return (
    <>
      <span className="flex items-center gap-2 min-w-0">
        <span className="w-6 h-6 rounded bg-slate-900 text-white flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
          {account.domain.charAt(0).toUpperCase()}
        </span>
        <span className="truncate font-medium text-text-primary">{account.domain}</span>
      </span>
      <span className="truncate font-mono text-[13px] text-text-primary">{account.cid}</span>
      <span className="truncate text-text-secondary">{account.email}</span>
      <span className="truncate text-text-secondary">{account.phone}</span>
    </>
  );
}

function AccountPicker({ accounts, selected, onSelect }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        data-testid="verify-store-picker"
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center gap-3 min-h-[48px] px-4 py-2 rounded-lg border bg-surface text-left text-sm transition-colors ${
          open ? "border-primary" : "border-border hover:border-primary/50"
        }`}
      >
        <span className="flex-1 min-w-0">
          {selected ? (
            <span className={COLS}>
              <AccountCells account={selected} />
            </span>
          ) : (
            <span className="text-text-muted">Select your Shopify account</span>
          )}
        </span>
        <ChevronDown className={`w-4 h-4 text-text-muted flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="listbox"
          data-testid="verify-store-picker-menu"
          className="absolute z-20 mt-1.5 w-full bg-surface border border-border rounded-lg shadow-lg overflow-hidden"
        >
          <div className={`${COLS} px-4 pr-11 py-2 bg-app-bg border-b border-border text-[11px] font-semibold uppercase tracking-wide text-text-muted`}>
            {COLUMN_LABELS.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          {accounts.map((a) => {
            const isSelected = selected && selected.id === a.id;
            return (
              <button
                key={a.id}
                type="button"
                role="option"
                aria-selected={!!isSelected}
                data-testid={`verify-store-option-${a.id}`}
                onClick={() => {
                  onSelect(a.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm border-b border-border last:border-b-0 ${
                  isSelected ? "bg-primary-tint/50" : "hover:bg-app-bg"
                }`}
              >
                <span className={`flex-1 min-w-0 ${COLS}`}>
                  <AccountCells account={a} />
                </span>
                <span className="w-4 flex-shrink-0">
                  {isSelected && <Check className="w-4 h-4 text-primary" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Step 2 of the Engage setup wizard. The seller does exactly one of two
 * things: picks an existing Shopify account from a single dropdown, or
 * clicks "Create new account". Then the Engage account is created and the
 * confirmation screen shows which store it's tied to.
 *
 * `linkedAccount` (owned by the page) is the confirmed mapping; when set, the
 * step shows the confirmation instead of the picker.
 */
export default function VerifyStoreStep({
  linkedAccount,
  onLinked,
  onChange,
  onDone,
  accounts = LINKED_STORE_ACCOUNTS,
}) {
  const [accountId, setAccountId] = useState(accounts.length === 1 ? accounts[0].id : "");
  const [creatingNew, setCreatingNew] = useState(accounts.length === 0);
  const [newStore, setNewStore] = useState({ domain: "", email: "", phone: "" });

  if (linkedAccount) {
    return <StoreLinkedConfirmation account={linkedAccount} onChange={onChange} onDone={onDone} />;
  }

  const selected = accounts.find((a) => a.id === accountId) || null;
  const newStoreValid =
    /^[a-z0-9-]+\.myshopify\.com$/i.test(newStore.domain.trim()) &&
    /^\S+@\S+\.\S+$/.test(newStore.email.trim()) &&
    newStore.phone.replace(/\D/g, "").length >= 10;

  function link(account, isNew) {
    const cid = isNew ? `CID-${makeEngageAccountId(account.domain).slice(4)}` : account.cid;
    onLinked({
      domain: account.domain.trim(),
      email: account.email.trim(),
      phone: account.phone.trim(),
      cid,
      isNew,
      engageAccountId: makeEngageAccountId(account.domain + cid),
    });
  }

  return (
    <div data-testid="verify-store-step">
      <div className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-2">
        Step 2 of 4
      </div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-full bg-primary-tint flex items-center justify-center flex-shrink-0">
          <Store className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-text-primary">Verify your Shopify store</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Choose the Shopify account your journeys should run on. Your Engage account will be
            created for this store.
          </p>
        </div>
      </div>

      <div className="bg-surface border border-border rounded-xl p-6">
        {!creatingNew ? (
          <div data-testid="verify-store-select-mode">
            <div className="text-sm font-semibold text-text-primary mb-2">Shopify account</div>
            <AccountPicker accounts={accounts} selected={selected} onSelect={setAccountId} />

            <button
              type="button"
              disabled={!selected}
              onClick={() => link(selected, false)}
              data-testid="verify-store-create-cta"
              className="mt-5 w-full h-11 rounded-md bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {selected ? `Create Engage account for ${selected.domain}` : "Select an account to continue"}
            </button>

            <div className="flex items-center gap-3 my-5 text-xs text-text-muted">
              <span className="flex-1 h-px bg-border" />
              Store not listed?
              <span className="flex-1 h-px bg-border" />
            </div>

            <button
              type="button"
              onClick={() => setCreatingNew(true)}
              data-testid="verify-store-create-new"
              className="w-full h-11 flex items-center justify-center gap-2 rounded-md border border-primary/30 bg-primary-tint/40 hover:bg-primary-tint/70 text-sm font-semibold text-primary transition-colors"
            >
              <Plus className="w-4 h-4" /> Create new account
            </button>
          </div>
        ) : (
          <div data-testid="verify-store-new-form">
            {accounts.length > 0 && (
              <button
                type="button"
                onClick={() => setCreatingNew(false)}
                data-testid="verify-store-back-to-list"
                className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-hover mb-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Choose an existing account instead
              </button>
            )}
            <div className="text-sm font-semibold text-text-primary">Create a new account</div>
            <p className="text-xs text-text-secondary mt-0.5 mb-4">
              A new CID will be assigned and mapped to this Shopify store.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Shopify domain" hint="e.g. mynewstore.myshopify.com">
                <input
                  className={inputClass}
                  value={newStore.domain}
                  onChange={(e) => setNewStore({ ...newStore, domain: e.target.value })}
                  placeholder="mynewstore.myshopify.com"
                  data-testid="verify-store-new-domain"
                />
              </Field>
              <Field label="Email id">
                <input
                  className={inputClass}
                  type="email"
                  value={newStore.email}
                  onChange={(e) => setNewStore({ ...newStore, email: e.target.value })}
                  placeholder="you@store.com"
                  data-testid="verify-store-new-email"
                />
              </Field>
              <Field label="Phone number">
                <input
                  className={inputClass}
                  type="tel"
                  value={newStore.phone}
                  onChange={(e) => setNewStore({ ...newStore, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  data-testid="verify-store-new-phone"
                />
              </Field>
            </div>
            <button
              type="button"
              disabled={!newStoreValid}
              onClick={() => link(newStore, true)}
              data-testid="verify-store-new-cta"
              className="mt-6 w-full h-11 rounded-md bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Create new Engage account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StoreLinkedConfirmation({ account, onChange, onDone }) {
  return (
    <div data-testid="verify-store-confirmed">
      <div className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-2">
        Step 2 of 4
      </div>
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-full bg-success-bg flex items-center justify-center mb-3">
            <CheckCircle2 className="w-8 h-8 text-success" />
          </div>
          <h2 className="text-xl font-semibold text-text-primary">Engage account created</h2>
          <p className="text-sm text-text-secondary mt-1 max-w-md">
            Your journeys will run on <strong className="text-text-primary">{account.domain}</strong>.
            Everything you set up next is linked to this account.
          </p>
        </div>

        <div className="border border-border rounded-lg px-4 py-1 mb-5">
          <DetailRow label="Engage account ID" value={account.engageAccountId} testId="verify-store-confirmed-engage-id" />
          <DetailRow label="Domain" value={account.domain} testId="verify-store-confirmed-domain" />
          <DetailRow label="CID" value={account.cid} testId="verify-store-confirmed-cid" />
          <DetailRow label="Email id" value={account.email} />
          <DetailRow label="Phone number" value={account.phone} />
        </div>

        <div className="flex items-start gap-2 text-xs text-text-secondary mb-6">
          <ShieldCheck className="w-4 h-4 text-success flex-shrink-0" />
          {account.isNew
            ? "New account created and mapped to this Shopify store."
            : "Mapped to your existing Shopify account — no data was changed on your store."}
        </div>

        <button
          type="button"
          onClick={onDone}
          data-testid="verify-store-continue"
          className="w-full h-11 rounded-md bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
        >
          Continue to Fund wallet
        </button>
        <button
          type="button"
          onClick={onChange}
          data-testid="verify-store-change"
          className="block mx-auto mt-3 text-xs font-medium text-primary hover:text-primary-hover"
        >
          Wrong store? Change it
        </button>
      </div>
    </div>
  );
}
