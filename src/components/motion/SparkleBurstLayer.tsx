import { useEffect, useRef } from "react";
import { useDocumentVisible, useLowPowerDevice, useMotionOK } from "@/lib/motion";

export type SparklePalette = "brand" | "success" | "gold";

interface SparkleEventDetail {
  x: number;
  y: number;
  palette?: SparklePalette;
  count?: number;
}

const SPARKLE_EVENT = "jobflow:sparkle-burst";

/**
 * Triggers a luminous GPU particle sparkle burst at viewport coordinates (x, y).
 * Mirrors the interactive input-focus and CTA click sparkles from the reference video.
 */
export function triggerSparkleBurst(x: number, y: number, palette: SparklePalette = "brand", count = 18): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<SparkleEventDetail>(SPARKLE_EVENT, { detail: { x, y, palette, count } }));
}

/** Convenience helper to fire a burst from the center of a DOM element (e.g. on input focus). */
export function triggerElementSparkle(el: HTMLElement | null, palette: SparklePalette = "brand", count = 14): void {
  if (!el) return;
  const rect = el.getBoundingClientRect();
  triggerSparkleBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, palette, count);
}

const PALETTES: Record<SparklePalette, string[]> = {
  brand: ["#A78BFA", "#7C3AED", "#D8B4FE", "#FCD34D", "#FFFFFF"],
  success: ["#34D399", "#10B981", "#A7F3D0", "#FCD34D", "#FFFFFF"],
  gold: ["#FCD34D", "#F59E0B", "#FEF08A", "#C4B5FD", "#FFFFFF"],
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  star: boolean;
  rotation: number;
  vr: number;
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.36;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Fixed transparent GPU canvas rendering interactive violet/gold sparkle bursts.
 * Strictly `pointer-events-none`, zero idle CPU cost (RAF stops when particles finish).
 */
export function SparkleBurstLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionOk = useMotionOK();
  const visible = useDocumentVisible();
  const lowPower = useLowPowerDevice();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = [];
    let rafId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.04;
        p.rotation += p.vr;

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;

        if (p.star) {
          drawFourPointStar(ctx, p.size * (1 - progress * 0.35));
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0 && visible) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    const onBurst = (event: Event) => {
      if (!motionOk.current || !visible) return;
      const detail = (event as CustomEvent<SparkleEventDetail>).detail;
      if (!detail) return;

      const colors = PALETTES[detail.palette ?? "brand"];
      const baseCount = detail.count ?? 18;
      const count = lowPower ? Math.max(6, Math.round(baseCount * 0.5)) : baseCount;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 1.6 + Math.random() * 4.4;
        particles.push({
          x: detail.x + (Math.random() - 0.5) * 8,
          y: detail.y + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 3.5 + Math.random() * 5.5,
          life: 0,
          maxLife: 28 + Math.floor(Math.random() * 18),
          color: colors[i % colors.length],
          star: i % 2 === 0,
          rotation: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.14,
        });
      }

      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener(SPARKLE_EVENT, onBurst);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener(SPARKLE_EVENT, onBurst);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [lowPower, motionOk, visible]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
