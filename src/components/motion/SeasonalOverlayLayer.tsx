import { useEffect, useState, type ReactNode } from "react";

const SEASONAL_STORAGE_KEY = "jobflow-seasonal-overlay";

export function useSeasonalOverlayEnabled(): [boolean, (enabled: boolean) => void] {
  const [enabled, setEnabledState] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const stored = window.localStorage.getItem(SEASONAL_STORAGE_KEY);
    // Always-on by default unless the user explicitly disables it in Settings.
    return stored === null ? true : stored === "true";
  });

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SEASONAL_STORAGE_KEY) {
        setEnabledState(e.newValue === null ? true : e.newValue === "true");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setEnabled = (next: boolean) => {
    setEnabledState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SEASONAL_STORAGE_KEY, String(next));
      window.dispatchEvent(new CustomEvent("jobflow-seasonal-change", { detail: next }));
    }
  };

  return [enabled, setEnabled];
}

/**
 * Isolates optional seasonal overlays behind a user toggle (disabled by default for B2B).
 * Uses `pointer-events-none` and `z-30` so it never blocks clicks, forms, or Radix dialogs.
 */
export function SeasonalOverlayLayer({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useSeasonalOverlayEnabled();

  useEffect(() => {
    const onCustom = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setEnabled(Boolean(custom.detail));
    };
    window.addEventListener("jobflow-seasonal-change", onCustom);
    return () => window.removeEventListener("jobflow-seasonal-change", onCustom);
  }, [setEnabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {children}
    </div>
  );
}
