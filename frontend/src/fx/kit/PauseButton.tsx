/**
 * WCAG 2.2.2 (Pause, Stop, Hide): anything that moves on its own for more than 5 s gets this control.
 * Starts paused under reduced motion. The visible label itself says what a press does (Pause … / Play …), so no aria-pressed (it would read "Play videos, pressed").
 */
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useFx } from "./env";

export function usePausable() {
  const { reducedMotion } = useFx();
  const [paused, setPaused] = useState(reducedMotion);
  useEffect(() => setPaused(reducedMotion), [reducedMotion]);
  return { paused, setPaused, toggle: () => setPaused((p) => !p) };
}

export function PauseButton({ paused, onToggle, label = "animation", className = "" }: { paused: boolean; onToggle: () => void; label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-bg/85 px-4 text-sm font-semibold text-ink backdrop-blur-sm ${className}`}
    >
      {paused ? <Play aria-hidden="true" size={16} /> : <Pause aria-hidden="true" size={16} />}
      <span>{paused ? `Play ${label}` : `Pause ${label}`}</span>
    </button>
  );
}
