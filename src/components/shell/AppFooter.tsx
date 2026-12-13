import { CHRISTMAS_SETTINGS } from "@/lib/christmasSeason";

export function AppFooter({ christmasActive }: { christmasActive: boolean }) {
  return (
    <footer className={`app-footer relative flex h-9 shrink-0 items-center justify-center overflow-hidden px-3 text-center text-[10px] text-muted-foreground sm:h-10${christmasActive ? " christmas-footer" : ""}`}>
      <span className="relative z-10 rounded-full bg-background/80 px-2 py-0.5">
        Design &amp; Developed by{" "}
        <a href="https://amitynode.com" target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
          Seyed Ussain Iqbal
        </a>
      </span>
      {christmasActive && CHRISTMAS_SETTINGS.sleighFooter && (
        <span className="christmas-sleigh-track" aria-hidden="true">
          <span className="christmas-footer-scene">✦ · 🎄 · ✦ · 🎄 · ✦</span>
          <span className="christmas-sleigh">✦ 🦌🦌🦌 🛷</span>
        </span>
      )}
    </footer>
  );
}
