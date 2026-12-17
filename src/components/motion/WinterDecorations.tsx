import { useEffect, useRef } from "react";
import { gsap, useGSAP, useMotionOK, useDocumentVisible, useLowPowerDevice } from "@/lib/motion";
import { triggerSparkleBurst } from "@/components/motion/SparkleBurstLayer";
import type { Tone } from "@/components/ui/tones";
import topGarlandImg from "@/assets/winter/top-garland.webp";
import santaSleighImg from "@/assets/winter/santa-sleigh-reindeer.webp";
import sleighParkingImg from "@/assets/winter/sleigh-parking-pad.webp";

/**
 * Full-width top pine garland with red velvet bow, golden bells, candy canes, and baubles.
 * Strictly `pointer-events-none` so it never blocks tabs, search, or buttons.
 */
export function TopFestiveGarland({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const motionOk = useMotionOK();

  useGSAP(
    () => {
      if (!motionOk.current || !wrapRef.current) return;
      gsap.fromTo(
        wrapRef.current,
        { opacity: 0, y: -14 },
        { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }
      );
      gsap.to(".garland-sway", {
        y: 2.5,
        rotation: 0.35,
        duration: 3.4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    },
    { scope: wrapRef }
  );

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <img
        src={topGarlandImg}
        alt=""
        className="garland-sway mx-auto block w-full max-w-[1680px] object-cover object-top drop-shadow-[0_6px_14px_rgba(15,23,42,0.18)]"
      />
    </div>
  );
}

/**
 * Corner festive accent SVG tucked in the bottom-right corner of each KPI card,
 * matching the reference dashboard screenshot (holly + candy cane / berries / bell / snowflake).
 */
export function KpiCornerFestiveAccent({ tone }: { tone: Tone }) {
  if (tone === "rose") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        className="pointer-events-none absolute bottom-1.5 end-2 h-8 w-8 opacity-85"
      >
        <g stroke="#60A5FA" strokeWidth="1.8" strokeLinecap="round" fill="none">
          <line x1="22" y1="6" x2="22" y2="38" />
          <line x1="8" y1="14" x2="36" y2="30" />
          <line x1="36" y1="14" x2="8" y2="30" />
          <path d="M18 10 L22 14 L26 10 M18 34 L22 30 L26 34" />
          <path d="M11 19 L15 18 L14 13 M33 25 L29 26 L30 31" />
          <path d="M33 19 L29 18 L30 13 M11 25 L15 26 L14 31" />
        </g>
        <circle cx="22" cy="22" r="2.5" fill="#93C5FD" />
      </svg>
    );
  }

  const showCane = tone === "lavender" || tone === "sky";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 56 44"
      className="pointer-events-none absolute bottom-1 end-1.5 h-9 w-11 opacity-95 drop-shadow-sm"
    >
      {showCane && (
        <g transform="translate(26, 4) rotate(12)">
          <path
            d="M10 30 L10 10 C10 3, 2 3, 2 10"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M10 30 L10 10 C10 3, 2 3, 2 10"
            fill="none"
            stroke="#DC2626"
            strokeWidth="5.5"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
        </g>
      )}
      {/* Holly leaves */}
      <path d="M8 35 C12 24, 21 23, 26 29 C20 34, 15 38, 8 35 Z" fill="#15803D" />
      <path d="M24 31 C30 22, 39 23, 44 31 C37 36, 31 37, 24 31 Z" fill="#166534" />
      <path d="M18 22 C20 14, 27 12, 31 18 C27 24, 23 26, 18 22 Z" fill="#16A34A" />
      {/* Berries */}
      <circle cx="23" cy="30" r="3.4" fill="#DC2626" />
      <circle cx="28" cy="33" r="3.2" fill="#EF4444" />
      <circle cx="26" cy="27" r="2.8" fill="#B91C1C" />
      <circle cx="22.2" cy="29" r="0.9" fill="#FECACA" />
      {tone === "sky" && (
        <g transform="translate(8, 12)">
          <path d="M8 2 C4 2, 2 6, 2 11 L14 11 C14 6, 12 2, 8 2 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
          <circle cx="8" cy="12" r="2" fill="#D97706" />
        </g>
      )}
    </svg>
  );
}

/**
 * Draped 3D-style red satin ribbon bow positioned on the top-right corner of the Selected Job card.
 */
export function SelectedJobRibbonBow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 72 64"
      className="pointer-events-none absolute -end-3 -top-3 z-10 h-14 w-16 drop-shadow-[0_4px_8px_rgba(127,29,29,0.35)]"
    >
      <defs>
        <linearGradient id="jf-bow-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="55%" stopColor="#B91C1C" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </linearGradient>
      </defs>
      {/* Ribbon tails */}
      <path d="M36 28 L20 56 L30 51 L35 58 L40 31 Z" fill="#991B1B" />
      <path d="M40 28 L57 54 L48 49 L44 58 L36 31 Z" fill="url(#jf-bow-red)" />
      {/* Left & right bow loops */}
      <path d="M36 24 C22 8, 6 14, 12 27 C17 36, 30 32, 36 27 Z" fill="url(#jf-bow-red)" />
      <path d="M39 24 C53 8, 68 15, 62 28 C57 37, 45 32, 39 27 Z" fill="url(#jf-bow-red)" />
      {/* Center knot */}
      <rect x="32" y="19" width="11" height="12" rx="4" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
      <ellipse cx="36.5" cy="23" rx="3" ry="1.5" fill="#FCA5A5" opacity="0.55" />
    </svg>
  );
}

/**
 * Twinkling warm fairy-light wire & holly leaf accents framing the Login card.
 */
export function LoginCardHollyFrame() {
  return (
    <>
      {/* Top-left holly + berries */}
      <svg aria-hidden="true" viewBox="0 0 64 64" className="pointer-events-none absolute -start-4 -top-4 z-20 h-14 w-14 drop-shadow-sm">
        <path d="M12 36 C10 20, 22 10, 36 16 C28 24, 24 30, 12 36 Z" fill="#15803D" />
        <path d="M14 48 C18 32, 30 24, 42 32 C32 38, 26 44, 14 48 Z" fill="#166534" />
        <circle cx="20" cy="24" r="4" fill="#DC2626" />
        <circle cx="26" cy="20" r="3.6" fill="#EF4444" />
        <circle cx="25" cy="27" r="3.4" fill="#B91C1C" />
        <circle cx="38" cy="14" r="2.6" fill="#FDE047" />
      </svg>
      {/* Top-right holly + berries */}
      <svg aria-hidden="true" viewBox="0 0 64 64" className="pointer-events-none absolute -end-4 -top-4 z-20 h-14 w-14 -scale-x-100 drop-shadow-sm">
        <path d="M12 36 C10 20, 22 10, 36 16 C28 24, 24 30, 12 36 Z" fill="#15803D" />
        <path d="M14 48 C18 32, 30 24, 42 32 C32 38, 26 44, 14 48 Z" fill="#166534" />
        <circle cx="20" cy="24" r="4" fill="#DC2626" />
        <circle cx="26" cy="20" r="3.6" fill="#EF4444" />
        <circle cx="25" cy="27" r="3.4" fill="#B91C1C" />
        <circle cx="38" cy="14" r="2.6" fill="#FDE047" />
      </svg>
      {/* Bottom-right holly accent */}
      <svg aria-hidden="true" viewBox="0 0 64 64" className="pointer-events-none absolute -bottom-3 -end-4 z-20 h-12 w-12 rotate-180 drop-shadow-sm">
        <path d="M12 36 C10 20, 22 10, 36 16 C28 24, 24 30, 12 36 Z" fill="#15803D" />
        <circle cx="21" cy="24" r="3.6" fill="#DC2626" />
        <circle cx="26" cy="21" r="3.2" fill="#EF4444" />
      </svg>
      {/* Subtle twinkling warm fairy bulbs along card top edge */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 -top-1.5 z-20 flex justify-between">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <span
            key={i}
            className="h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_10px_3px_rgba(252,211,77,0.85)] motion-safe:animate-pulse"
            style={{ animationDelay: `${i * 0.28}s` }}
          />
        ))}
      </div>
    </>
  );
}

/**
 * Dashboard "Santa Sleigh Parking" diorama resting cleanly below Revenue overview,
 * matching Image 1 (`media_1797479982620_5cb8444f.jpg`).
 */
export function DashboardSleighParkingPad({ onReplayFlyover }: { onReplayFlyover?: () => void }) {
  return (
    <div className="relative flex items-end justify-start gap-2 px-2 pt-1 select-none">
      <img
        src={sleighParkingImg}
        alt="Santa Sleigh Parking"
        className="h-28 w-auto object-contain drop-shadow-[0_8px_16px_rgba(15,23,42,0.16)] sm:h-32"
      />
      <button
        type="button"
        onClick={onReplayFlyover}
        title="Replay Santa's Sleigh flyover"
        className="group relative -ms-6 mb-1 transition-transform duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
      >
        <img
          src={santaSleighImg}
          alt="Santa's Sleigh with Reindeer"
          className="h-24 w-auto object-contain drop-shadow-[0_10px_18px_rgba(15,23,42,0.2)] sm:h-28"
        />
      </button>
    </div>
  );
}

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
 * Video 2 (`demo_vd_1.mp4`) signature hero animation:
 * Santa's 3D sleigh pulled by reindeer (`santa-sleigh-reindeer.webp`) glides across the Dashboard
 * on a curved GSAP MotionPath arc scattering golden & violet stardust, then bursts into sparkles
 * over the Selected Job panel! Strictly `pointer-events-none`.
 */
export function SantaSleighFlyover({
  active = true,
  replayKey = 0,
}: {
  active?: boolean;
  replayKey?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sleighRef = useRef<HTMLImageElement>(null);
  const motionOk = useMotionOK();
  const visible = useDocumentVisible();
  const lowPower = useLowPowerDevice();

  useEffect(() => {
    if (!active || !visible || !motionOk.current || lowPower) return;

    const canvas = canvasRef.current;
    const sleigh = sleighRef.current;
    if (!canvas || !sleigh) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sparks: TrailSpark[] = [];
    const colors = ["#FCD34D", "#FDE047", "#FFFFFF", "#D8B4FE", "#F59E0B"];
    const state = { x: w * 0.12, y: h * 0.72, scale: 0.65, opacity: 0, rot: -8 };
    let running = true;
    let rafId = 0;

    const spawnDust = (x: number, y: number) => {
      for (let i = 0; i < 4; i++) {
        sparks.push({
          x: x - 60 + (Math.random() - 0.5) * 32,
          y: y + 10 + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.7) * 1.4,
          vy: 0.3 + Math.random() * 1.1,
          size: 2 + Math.random() * 3.8,
          alpha: 0.92,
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
        s.alpha -= 0.018;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.shadowBlur = 12;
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
      delay: replayKey > 0 ? 0.05 : 0.45,
      onUpdate: () => {
        gsap.set(sleigh, {
          x: state.x,
          y: state.y,
          scale: state.scale,
          rotation: state.rot,
          opacity: state.opacity,
        });
        if (state.opacity > 0.25) {
          spawnDust(state.x, state.y);
        }
      },
      onComplete: () => {
        running = false;
        triggerSparkleBurst(w * 0.84, h * 0.42, "gold", 28);
      },
    });

    tl.to(state, { opacity: 1, scale: 0.92, duration: 0.45, ease: "power2.out" }, 0)
      .to(
        state,
        {
          duration: 4.8,
          ease: "power1.inOut",
          motionPath: {
            path: [
              { x: w * 0.14, y: h * 0.72 },
              { x: w * 0.36, y: h * 0.26 },
              { x: w * 0.68, y: h * 0.48 },
              { x: w * 0.48, y: h * 0.72 },
              { x: w * 0.22, y: h * 0.52 },
              { x: w * 0.84, y: h * 0.42 },
            ],
            curviness: 1.35,
          },
          scale: 1.05,
          rot: 4,
        },
        0.15
      )
      .to(state, { opacity: 0, scale: 0.5, duration: 0.5, ease: "power2.in" }, 4.55);

    return () => {
      running = false;
      tl.kill();
      cancelAnimationFrame(rafId);
    };
  }, [active, lowPower, motionOk, replayKey, visible]);

  if (!active || !motionOk.current || lowPower) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <canvas ref={canvasRef} className="h-full w-full" />
      <img
        ref={sleighRef}
        src={santaSleighImg}
        alt=""
        className="absolute left-0 top-0 h-32 w-auto -translate-x-1/2 -translate-y-1/2 opacity-0 drop-shadow-[0_14px_26px_rgba(15,23,42,0.3)] sm:h-40"
      />
    </div>
  );
}
