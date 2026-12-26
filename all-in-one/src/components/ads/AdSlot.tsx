export type AdSlotPosition =
  | "homepage-below-hero"
  | "homepage-mid"
  | "directory-mid"
  | "tool-below-intro"
  | "tool-below-content"
  | "footer-banner";

interface AdSlotProps {
  position: AdSlotPosition;
  enabled?: boolean;
  className?: string;
}

/**
 * Policy-safe advertisement container.
 * Renders nothing while ads are globally disabled (default before AdSense approval).
 * Never place this component beside upload/download buttons, previews, or error messages.
 */
export function AdSlot({ position, enabled = false, className = "" }: AdSlotProps) {
  if (!enabled) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={position}
      className={`mx-auto my-6 w-full max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400 ${className}`}
    >
      <span className="sr-only">Advertisement</span>
      {/* AdSense script injection wired in Phase 6 after approval */}
    </aside>
  );
}
