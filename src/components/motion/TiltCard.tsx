import { useRef, type ReactNode } from "react";
import { gsap, useLowPowerDevice, useMotionOK } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees (subtle B2B range: 2.5–5). */
  maxTilt?: number;
}

/**
 * 60fps GSAP-driven 3D perspective tilt card with pointer-tracking violet specular sheen.
 * Automatically disables 3D tilt on touch/low-power devices and under `prefers-reduced-motion: reduce`.
 */
export function TiltCard({ children, className, maxTilt = 3.5 }: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const motionOk = useMotionOK();
  const lowPower = useLowPowerDevice();

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!motionOk.current || lowPower || e.pointerType !== "mouse") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);

    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    el.style.setProperty("--spot-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--spot-y", `${(py * 100).toFixed(1)}%`);

    gsap.to(el, {
      rotateX: rotX,
      rotateY: rotY,
      transformPerspective: 900,
      duration: 0.28,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.45,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("tilt-card-surface", className)}
    >
      {children}
    </div>
  );
}
