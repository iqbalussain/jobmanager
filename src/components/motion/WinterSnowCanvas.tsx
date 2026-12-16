import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import { useDocumentVisible, useLowPowerDevice, useMotionOK } from "@/lib/motion";

export interface WinterSnowCanvasHandle {
  /** Emit a burst of golden stardust particles at viewport coordinates (x, y). */
  emitStardust: (x: number, y: number, count?: number, spread?: number) => void;
  /** Emit a golden comet arc across two viewport coordinates (e.g. Sign In transition). */
  emitCometArc: (x0: number, y0: number, x1: number, y1: number) => void;
}

export interface WinterSnowCanvasProps {
  /** Base number of snowflakes (automatically reduced by 60% on low-power/mobile). */
  density?: number;
  /** Snow tint color (white for dark backgrounds, soft ice-blue/white for light dashboards). */
  flakeColor?: string;
  /** Subtle shadow tint for visibility on light surfaces. */
  flakeShadow?: string;
  /** Show crisp 6-pointed crystal flakes mixed with soft bokeh dots. */
  includeCrystals?: boolean;
  className?: string;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  depth: number; // 0.35 (far) to 1.0 (near)
  phase: number;
  crystal: boolean;
  rot: number;
  rotSpeed: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
}

/**
 * High-performance Canvas 2D multi-depth snowfall + golden stardust particle layer.
 * Respects `prefers-reduced-motion`, pauses when hidden, and caps DPR at 1.5.
 */
export const WinterSnowCanvas = forwardRef<WinterSnowCanvasHandle, WinterSnowCanvasProps>(
  function WinterSnowCanvas(
    {
      density = 64,
      flakeColor = "rgba(255, 255, 255, 0.9)",
      flakeShadow = "rgba(148, 163, 184, 0.25)",
      includeCrystals = true,
      className = "pointer-events-none fixed inset-0 z-20",
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const sparksRef = useRef<Spark[]>([]);
    const motionOk = useMotionOK();
    const visible = useDocumentVisible();
    const lowPower = useLowPowerDevice();

    useImperativeHandle(ref, () => ({
      emitStardust(x: number, y: number, count = 22, spread = 1.6) {
        if (!motionOk.current) return;
        const cap = lowPower ? Math.ceil(count * 0.5) : count;
        for (let i = 0; i < cap; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (0.4 + Math.random() * 2.4) * spread;
          sparksRef.current.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.6,
            life: 0,
            maxLife: 28 + Math.random() * 26,
            size: 1.5 + Math.random() * 3.2,
            hue: 38 + Math.random() * 18, // warm gold
          });
        }
      },
      emitCometArc(x0: number, y0: number, x1: number, y1: number) {
        if (!motionOk.current) return;
        const steps = lowPower ? 24 : 46;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const cx = (x0 + x1) * 0.5;
          const cy = Math.min(y0, y1) - 70;
          const inv = 1 - t;
          const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
          const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
          for (let j = 0; j < 2; j++) {
            sparksRef.current.push({
              x: px + (Math.random() - 0.5) * 14,
              y: py + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 1.4,
              vy: (Math.random() - 0.5) * 1.4 - 0.3,
              life: -i * 0.45, // staggered ignition along the comet arc
              maxLife: 32 + Math.random() * 22,
              size: 2 + Math.random() * 3.8,
              hue: 40 + Math.random() * 16,
            });
          }
        }
      },
    }), [lowPower, motionOk]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas || !motionOk.current || !visible) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      let width = 0;
      let height = 0;
      let rafId = 0;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        width = rect.width || window.innerWidth;
        height = rect.height || window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      window.addEventListener("resize", resize, { passive: true });

      const count = lowPower ? Math.max(18, Math.floor(density * 0.4)) : density;
      const flakes: Flake[] = Array.from({ length: count }, (_, idx) => {
        const depth = 0.35 + Math.random() * 0.65;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: (1.2 + Math.random() * 2.8) * depth,
          vx: (Math.random() - 0.35) * 0.45 * depth,
          vy: (0.45 + Math.random() * 0.95) * depth,
          alpha: 0.32 + depth * 0.55,
          depth,
          phase: Math.random() * Math.PI * 2,
          crystal: includeCrystals && idx % 6 === 0 && depth > 0.65,
          rot: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 0.014,
        };
      });

      const drawCrystal = (f: Flake) => {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.strokeStyle = flakeColor;
        ctx.globalAlpha = f.alpha * 0.85;
        ctx.lineWidth = 1;
        const arm = f.r * 2.1;
        for (let i = 0; i < 3; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-arm, 0);
          ctx.lineTo(arm, 0);
          ctx.stroke();
        }
        ctx.restore();
      };

      const drawStar = (x: number, y: number, size: number, alpha: number, hue: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `hsl(${hue}, 96%, 72%)`;
        ctx.shadowColor = `hsla(${hue}, 100%, 65%, 0.85)`;
        ctx.shadowBlur = size * 3;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const angle = (i * Math.PI) / 2;
          ctx.lineTo(Math.cos(angle) * size * 1.9, Math.sin(angle) * size * 1.9);
          ctx.lineTo(
            Math.cos(angle + Math.PI / 4) * size * 0.45,
            Math.sin(angle + Math.PI / 4) * size * 0.45
          );
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      let tick = 0;
      const frame = () => {
        tick += 0.012;
        ctx.clearRect(0, 0, width, height);

        // Draw layered snowfall
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.x += f.vx + Math.sin(tick + f.phase) * 0.35 * f.depth;
          f.y += f.vy;
          f.rot += f.rotSpeed;

          if (f.y > height + 12) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 12) f.x = -10;
          if (f.x < -12) f.x = width + 10;

          if (f.crystal) {
            drawCrystal(f);
          } else {
            ctx.save();
            ctx.globalAlpha = f.alpha;
            ctx.fillStyle = flakeColor;
            ctx.shadowColor = flakeShadow;
            ctx.shadowBlur = f.r * 1.6;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Draw golden stardust sparks
        const sparks = sparksRef.current;
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life += 1;
          if (s.life < 0) continue;
          if (s.life >= s.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= 0.97;
          s.vy = s.vy * 0.97 + 0.025;
          const progress = s.life / s.maxLife;
          const alpha = Math.sin(progress * Math.PI);
          drawStar(s.x, s.y, s.size * (1 - progress * 0.4), alpha, s.hue);
        }

        rafId = window.requestAnimationFrame(frame);
      };

      rafId = window.requestAnimationFrame(frame);

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
      };
    }, [density, flakeColor, flakeShadow, includeCrystals, lowPower, motionOk, visible]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`select-none ${className}`}
      />
    );
  }
);
