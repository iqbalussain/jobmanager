import { useEffect, useRef } from "react";
import { useDocumentVisible, useLowPowerDevice, useMotionOK } from "@/lib/motion";

export interface AmbientDepthCanvasProps {
  /**
   * - `b2b`: Subtle floating Stitch violet/indigo/gold luminous dust with gentle mouse parallax.
   * - `seasonal`: Crisp transparent snowfall crystals + gentle top-edge festive bokeh glow.
   */
  mode?: "b2b" | "seasonal";
  /** Pause animation loop when false (e.g. inactive tab). */
  active?: boolean;
  /** Density multiplier (0.5–1.5). */
  density?: number;
  className?: string;
}

interface DriftParticle {
  x: number;
  y: number;
  z: number; // depth layer 0.3..1.0
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: string;
  sparkle: boolean;
}

const B2B_COLORS = ["#D3BBFF", "#A78BFA", "#7C3AED", "#FCD34D", "#93C5FD"];
const SEASONAL_COLORS = ["#FFFFFF", "#F8FAFC", "#E0F2FE", "#FEF3C7"];
const TOP_GARLAND_COLORS = ["#F59E0B", "#EF4444", "#10B981", "#A78BFA", "#FDE047"];

/**
 * GPU-accelerated transparent ambient particle canvas.
 * Automatically pauses when `document.hidden`, `active === false`, or `prefers-reduced-motion: reduce`.
 */
export function AmbientDepthCanvas({
  mode = "b2b",
  active = true,
  density = 1,
  className = "",
}: AmbientDepthCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionOk = useMotionOK();
  const visible = useDocumentVisible();
  const lowPower = useLowPowerDevice();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active || !visible || !motionOk.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const baseCount = mode === "seasonal" ? 68 : 42;
    const count = Math.max(14, Math.round(baseCount * density * (lowPower ? 0.5 : 1)));
    const palette = mode === "seasonal" ? SEASONAL_COLORS : B2B_COLORS;

    const particles: DriftParticle[] = Array.from({ length: count }, (_, i) => {
      const z = 0.35 + Math.random() * 0.65;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        vx: mode === "seasonal" ? (Math.random() - 0.5) * 0.45 : (Math.random() - 0.5) * 0.28 * z,
        vy: mode === "seasonal" ? 0.45 + Math.random() * 1.15 * z : -(0.12 + Math.random() * 0.25) * z,
        r: mode === "seasonal" ? 1.4 + z * 2.6 : 1.1 + z * 2.2,
        alpha: mode === "seasonal" ? 0.35 + z * 0.5 : 0.16 + z * 0.38,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.03,
        color: palette[i % palette.length],
        sparkle: i % 5 === 0,
      };
    });

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 18;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 12;
    };

    if (mode === "b2b" && !lowPower) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      // Subtle festive glowing top-border bokeh lights only in seasonal mode
      if (mode === "seasonal") {
        const bulbCount = Math.max(8, Math.floor(width / 110));
        for (let i = 0; i < bulbCount; i++) {
          const bx = ((i + 0.5) / bulbCount) * width;
          const by = 8 + Math.sin(i * 1.3) * 4;
          const pulse = 0.45 + 0.35 * Math.sin(frame * 0.035 + i * 0.9);
          const color = TOP_GARLAND_COLORS[i % TOP_GARLAND_COLORS.length];
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = color;
          ctx.shadowBlur = 16;
          ctx.shadowColor = color;
          ctx.beginPath();
          ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      for (const p of particles) {
        p.twinklePhase += p.twinkleSpeed;
        p.x += p.vx + (mode === "seasonal" ? Math.sin(p.twinklePhase * 0.6) * 0.28 : 0);
        p.y += p.vy;

        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;

        const px = p.x + (mode === "b2b" ? pointerX * p.z : 0);
        const py = p.y + (mode === "b2b" ? pointerY * p.z : 0);
        const twinkle = 0.6 + 0.4 * Math.sin(p.twinklePhase);

        ctx.save();
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;

        if (p.sparkle) {
          ctx.translate(px, py);
          ctx.beginPath();
          const r = p.r * 1.45;
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? r : r * 0.32;
            const a = (k * Math.PI) / 4;
            if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (mode === "b2b" && !lowPower) {
        window.removeEventListener("pointermove", onPointerMove);
      }
    };
  }, [active, density, lowPower, mode, motionOk, visible]);

  if (!active || !motionOk.current) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
