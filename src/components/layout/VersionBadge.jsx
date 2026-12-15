import React from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Which version of the prototype is live. Values are injected by craco.config.js at start/build:
// version from package.json, commit from git. AI assistants: never change or bump the version.
const fmt = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export function versionInfo(env = process.env) {
  return {
    version: env.REACT_APP_VERSION || "dev",
    commit: env.REACT_APP_COMMIT || "",
    commitDate: fmt(env.REACT_APP_COMMIT_DATE),
    subject: env.REACT_APP_COMMIT_SUBJECT || "",
    dirty: env.REACT_APP_COMMIT_DIRTY === "true",
    builtAt: fmt(env.REACT_APP_BUILD_TIME),
  };
}

export default function VersionBadge({ env }) {
  const v = versionInfo(env);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          data-testid="version-badge"
          tabIndex={0}
          className="mb-2 max-w-[52px] cursor-default truncate rounded px-1 text-center text-[9px] font-medium leading-tight text-slate-400 tabular-nums"
        >
          v{v.version}
          {v.commit && <span className="block font-mono text-[8.5px] text-slate-300">{v.commit}{v.dirty ? "*" : ""}</span>}
        </span>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8} className="max-w-[260px]">
        <div data-testid="version-details" className="space-y-0.5 text-[11.5px]">
          <div className="font-semibold">Version {v.version}</div>
          {v.commit && (
            <div>
              Commit <span className="font-mono">{v.commit}</span>
              {v.commitDate && ` · ${v.commitDate}`}
            </div>
          )}
          {v.subject && <div className="truncate opacity-80">“{v.subject}”</div>}
          {v.dirty && <div className="text-amber-300">Includes uncommitted local changes</div>}
          {v.builtAt && <div className="opacity-70">Loaded build: {v.builtAt}</div>}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
