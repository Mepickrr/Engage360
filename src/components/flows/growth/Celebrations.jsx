import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import BadgeIcon from "./BadgeIcon";
import { diffNewlyEarned, closestToUnlock } from "./growthMapEngine";
import { track } from "./analytics";

const CAPSTONE_SESSION_KEY = "engage.growthMap.capstoneShown";

function prefersReducedMotion() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
}

/**
 * Fires celebrations for badges earned since the seller last saw the map.
 * - First ever view initialises silently (no backlog of toasts).
 * - Standard badges → toast paired with the next step.
 * - Capstone badges → modal, at most once per browser session.
 */
export default function Celebrations({ gm, onOpenBadge }) {
  const [capstone, setCapstone] = useState(null);
  const earnedIds = gm.badges.filter((b) => b.earned).map((b) => b.id);
  const earnedKey = earnedIds.join(",");

  useEffect(() => {
    if (gm.seenBadges === null) { gm.markSeen(earnedIds); return; }
    const freshIds = new Set(diffNewlyEarned(gm.seenBadges, gm.badges).map((b) => b.id));
    const fresh = gm.badges.filter((b) => freshIds.has(b.id));
    if (!fresh.length) return;
    gm.markSeen(earnedIds);

    const next = closestToUnlock(gm.badges);
    const cap = fresh.find((b) => b.badge.capstone);
    let capShown = false;
    try { capShown = window.sessionStorage.getItem(CAPSTONE_SESSION_KEY) === "1"; } catch { /* ignore */ }

    if (cap && !capShown) {
      try { window.sessionStorage.setItem(CAPSTONE_SESSION_KEY, "1"); } catch { /* ignore */ }
      setCapstone(cap);
      track("badge_earned", { id: cap.id, capstone: true });
    }
    fresh.filter((b) => b !== cap || capShown).forEach((b) => {
      track("badge_earned", { id: b.id });
      toast.success(`Badge earned: ${b.badge.name}`, {
        description: next ? `Next up: ${next.badge.name}. ${next.badge.shortDescription}.` : b.badge.valueLine,
        action: { label: "View", onClick: () => onOpenBadge(b.id) },
        duration: prefersReducedMotion() ? 8000 : 5000,
      });
    });
  }, [earnedKey, gm.personaId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!capstone) return null;
  const reduced = prefersReducedMotion();
  return (
    <Dialog open onOpenChange={(o) => !o && setCapstone(null)}>
      <DialogContent className="max-w-sm text-center" data-testid="capstone-modal">
        <div className={`mx-auto ${reduced ? "" : "animate-in zoom-in-50 duration-500"}`}>
          <BadgeIcon badgeState={capstone} size={96} />
        </div>
        <DialogTitle className="text-[18px] font-bold">{capstone.badge.name}</DialogTitle>
        <DialogDescription className="text-[13px] text-text-secondary">{capstone.badge.valueLine}</DialogDescription>
        <div className="mt-2 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => { track("share_clicked", { id: capstone.id }); toast.success("Link copied. Share it with your team."); }}
            className="flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-[12.5px] font-medium text-text-primary hover:bg-slate-50"
          >
            <Share2 size={13} /> Share with team
          </button>
          <button
            type="button"
            onClick={() => { const id = capstone.id; setCapstone(null); onOpenBadge(id); }}
            className="rounded-md bg-primary px-3 py-2 text-[12.5px] font-semibold text-white hover:opacity-90"
          >
            What's next
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
