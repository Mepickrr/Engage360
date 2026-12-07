import React from "react";
import { SYSTEM_VARIABLES } from "./templateUtils";

// One row per {{$n}}: map to a customer/order attribute + a fallback sent when the attribute is empty.
export default function VariableMapping({ vars, variables, onChange }) {
  if (!vars.length) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-[12px] text-slate-400">
        Use <span className="font-medium text-slate-600">Add variable</span> to personalise the message, e.g. the customer&apos;s name or order ID.
      </div>
    );
  }
  const update = (v, patch) => onChange({ ...variables, [v]: { attribute: "", fallback: "", ...variables[v], ...patch } });

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200" data-testid="variable-mapping">
      <div className="grid grid-cols-[70px_1fr_1fr] gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        <span>Variable</span><span>Attribute</span><span>Fallback value</span>
      </div>
      {vars.map((v) => {
        const row = variables[v] || {};
        return (
          <div key={v} className="grid grid-cols-[70px_1fr_1fr] items-center gap-3 border-b border-slate-100 px-3 py-2 last:border-b-0">
            <span className="w-fit rounded bg-violet-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#6C3AE8]">{`{{${v}}}`}</span>
            <select
              aria-label={`Attribute for ${v}`}
              value={row.attribute || ""}
              onChange={(e) => update(v, { attribute: e.target.value })}
              className={`w-full rounded-md border bg-white px-2 py-1.5 text-[12px] outline-none focus:border-[#6C3AE8] ${row.attribute ? "border-slate-200 text-slate-800" : "border-amber-300 text-slate-400"}`}
            >
              <option value="">Select attribute…</option>
              {Object.entries(SYSTEM_VARIABLES).map(([group, items]) => (
                <optgroup key={group} label={group}>
                  {items.map((a) => <option key={a.key} value={a.key}>{`${a.label} · ${a.example}`}</option>)}
                </optgroup>
              ))}
            </select>
            <input
              aria-label={`Fallback for ${v}`}
              value={row.fallback || ""}
              onChange={(e) => update(v, { fallback: e.target.value })}
              placeholder="e.g. there"
              className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-[12px] outline-none focus:border-[#6C3AE8]"
            />
          </div>
        );
      })}
    </div>
  );
}
