import React from "react";
import { Target, ScanSearch, Zap, Sparkles, MessageCircle, Trophy, Lock, Pause } from "lucide-react";
import { TRACKS } from "./growthMap.config";

// Geometric badge family: one shape per track so badges stay distinguishable
// without colour. Driven entirely by config + badge state.
const GLYPHS = { lifecycle: Target, identify: ScanSearch, signals: Zap, flagship: Sparkles, channel: MessageCircle, outcome: Trophy };

const SHAPES = {
  hexagon: "M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z",
  circle: null,
  diamond: "M50 3 L97 50 L50 97 L3 50 Z",
  shield: "M50 4 L90 16 L90 50 C90 74 72 89 50 97 C28 89 10 74 10 50 L10 16 Z",
  rounded: "M24 6 H76 A18 18 0 0 1 94 24 V76 A18 18 0 0 1 76 94 H24 A18 18 0 0 1 6 76 V24 A18 18 0 0 1 24 6 Z",
  octagon: "M32 4 H68 L96 32 V68 L68 96 H32 L4 68 V32 Z",
};

function Shape({ shape, ...props }) {
  if (shape === "circle") return <circle cx="50" cy="50" r="46" {...props} />;
  return <path d={SHAPES[shape] || SHAPES.hexagon} {...props} />;
}

export default function BadgeIcon({ badgeState, size = 36, className = "", title }) {
  const { badge, state, progress } = badgeState;
  const track = TRACKS.find((t) => t.id === badge.track) || TRACKS[0];
  const Glyph = GLYPHS[track.glyph] || Target;
  const earned = state === "earned" || state === "paused";
  const hidden = state === "hidden";
  const gradId = `g_${badge.id}`;
  const ratio = progress.total ? progress.current / progress.total : 0;
  const glyphSize = Math.round(size * 0.42);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${state === "paused" ? "opacity-40" : ""} ${className}`}
      style={{ width: size, height: size }}
      title={title}
      data-testid={`badge-icon-${badge.id}`}
      data-state={state}
      role="img"
      aria-label={hidden ? "Hidden badge" : `${badge.name}: ${state.replace("_", " ")}`}
    >
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0" aria-hidden="true">
        {track.colorTo && (
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={track.color} />
              <stop offset="100%" stopColor={track.colorTo} />
            </linearGradient>
          </defs>
        )}
        <Shape
          shape={track.shape}
          fill={earned ? (track.colorTo ? `url(#${gradId})` : track.color) : hidden ? "#F1F5F9" : "#FFFFFF"}
          stroke={earned ? "none" : hidden ? "#CBD5E1" : "#CBD5E1"}
          strokeWidth={earned ? 0 : 4}
          strokeDasharray={hidden ? "8 6" : undefined}
        />
        {state === "in_progress" && (
          <circle
            cx="50" cy="50" r="40" fill="none" stroke={track.color} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 40 * ratio} ${2 * Math.PI * 40}`} transform="rotate(-90 50 50)" opacity="0.9"
          />
        )}
      </svg>
      {hidden ? (
        <span className="relative text-[11px] font-bold text-slate-400" style={{ fontSize: size * 0.38 }}>?</span>
      ) : (
        <Glyph className="relative" size={glyphSize} strokeWidth={2.25} color={earned ? "#FFFFFF" : state === "in_progress" ? track.color : "#94A3B8"} />
      )}
      {(state === "locked" || state === "track_locked") && (
        <span className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border border-white bg-slate-400 text-white" style={{ width: size * 0.36, height: size * 0.36 }}>
          <Lock size={size * 0.2} strokeWidth={3} />
        </span>
      )}
      {state === "paused" && (
        <span className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border border-white bg-slate-600 text-white" style={{ width: size * 0.36, height: size * 0.36 }}>
          <Pause size={size * 0.2} strokeWidth={3} />
        </span>
      )}
    </span>
  );
}
