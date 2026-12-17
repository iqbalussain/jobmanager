import { useEffect, useRef } from "react";
import { gsap, useMotionOK, useDocumentVisible, useLowPowerDevice } from "@/lib/motion";
import { triggerSparkleBurst } from "@/components/motion/SparkleBurstLayer";

const SESSION_PLAYED_KEY = "jobflow:dashboard-sweep-played";

interface TrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

/**
 * Translates Video 2's (`demo_vd_1.mp4`) signature 3D-perspective sweeping flyover
 * across the Dashboard into a sleek B2B luminous violet-and-gold comet ribbon with
 * shimmering stardust particles that concludes in a soft sparkle burst near the right panel.
 *
 * Strictly `pointer-events-none`, plays once per session (and never blocks clicks or scrolls).
 */
export function DashboardMotionStage({ active = true }: { active?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cometRef = useRef<HTMLDivElement>(null);
  const motionOk = useMotionOK();
  const visible = useDocumentVisible();
  const lowPower = useLowPowerDevice();

  useEffect(() => {
    if (!active || !visible || !motionOk.current || lowPower) return;
    try {
      if (sessionStorage.getItem(SESSION_PLAYED_KEY) === "1") return;
      sessionStorage.setItem(SESSION_PLAYED_KEY, "1");
    } catch {
      // ignore storage errors
    }

    const canvas = canvasRef.current;
    const comet = cometRef.current;
    if (!canvas || !comet) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sparks: TrailSpark[] = [];
    const colors = ["#A78BFA", "#D8B4FE", "#7C3AED", "#FCD34D", "#FFFFFF"];
    const head = { x: w * 0.08, y: h * 0.78, scale: 0.75, opacity: 0 };
    let running = true;
    let rafId = 0;

    const spawnTrail = (x: number, y: number) => {
      for (let i = 0; i < 3; i++) {
        sparks.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 1.1,
          vy: 0.25 + Math.random() * 0.9,
          size: 1.8 + Math.random() * 3.4,
          alpha: 0.85,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    };

    const drawLoop = () => {
      ctx.clearRect(0, 0, w, h);

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= 0.022;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (running || sparks.length > 0) {
        rafId = requestAnimationFrame(drawLoop);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    rafId = requestAnimationFrame(drawLoop);

    const tl = gsap.timeline({
      delay: 0.35,
      onUpdate: () => {
        gsap.set(comet, {
          x: head.x,
          y: head.y,
          scale: head.scale,
          opacity: head.opacity,
        });
        if (head.opacity > 0.2) {
          spawnTrail(head.x, head.y);
        }
      },
      onComplete: () => {
        running = false;
        triggerSparkleBurst(w * 0.82, h * 0.44, "brand", 22);
      },
    });

    tl.to(head, { opacity: 1, duration: 0.35, ease: "power2.out" }, 0)
      .to(
        head,
        {
          duration: 2.35,
          ease: "power2.inOut",
          motionPath: {
            path: [
              { x: w * 0.08, y: h * 0.78 },
              { x: w * 0.34, y: h * 0.24 },
              { x: w * 0.58, y: h * 0.56 },
              { x: w * 0.82, y: h * 0.44 },
            ],
            curviness: 1.4,
          },
          scale: 1.25,
        },
        0.1
      )
      .to(head, { opacity: 0, scale: 0.5, duration: 0.35, ease: "power2.in" }, 2.15);

    return () => {
      running = false;
      tl.kill();
      cancelAnimationFrame(rafId);
    };
  }, [active, lowPower, motionOk, visible]);

  if (!active || !motionOk.current || lowPower) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div
        ref={cometRef}
        className="absolute left-0 top-0 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
        style={{
          background: "radial-gradient(circle, #FFFFFF 0%, #D8B4FE 40%, #7C3AED 75%, transparent 100%)",
          boxShadow: "0 0 24px 8px rgba(167, 139, 250, 0.75), 0 0 42px 14px rgba(252, 211, 77, 0.35)",
        }}
      />
    </div>
  );
}
