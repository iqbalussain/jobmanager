import { useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Sparkles, Layers, CheckCircle2, Receipt } from "lucide-react";
import { JobFlowMark } from "@/components/brand/JobFlowMark";
import { AmbientDepthCanvas } from "@/components/motion/AmbientDepthCanvas";
import { WinterSnowCanvas } from "@/components/motion/WinterSnowCanvas";
import { TiltCard } from "@/components/motion/TiltCard";
import { triggerElementSparkle, triggerSparkleBurst } from "@/components/motion/SparkleBurstLayer";
import { useSeasonalOverlayEnabled } from "@/components/motion/SeasonalOverlayLayer";
import { TopFestiveGarland, LoginCardHollyFrame } from "@/components/motion/WinterDecorations";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import villageDioramaImg from "@/assets/winter/village-diorama.webp";
import santaSleighImg from "@/assets/winter/santa-sleigh-reindeer.webp";
import sleighParkingImg from "@/assets/winter/sleigh-parking-pad.webp";

const HERO_STAGES = [
  { icon: Sparkles, label: "Job Brief & Quote", badge: "Step 1", tone: "text-violet-300 border-violet-400/30 bg-violet-500/15" },
  { icon: Layers, label: "Design & Approvals", badge: "Step 2", tone: "text-sky-300 border-sky-400/30 bg-sky-500/15" },
  { icon: CheckCircle2, label: "Production Ready", badge: "Step 3", tone: "text-emerald-300 border-emerald-400/30 bg-emerald-500/15" },
  { icon: Receipt, label: "Invoiced & Delivered", badge: "Step 4", tone: "text-amber-300 border-amber-400/30 bg-amber-500/15" },
];

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [seasonalEnabled] = useSeasonalOverlayEnabled();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const sleighRef = useRef<HTMLImageElement>(null);
  const motionOk = useMotionOK();

  useGSAP(
    () => {
      if (!motionOk.current || !cardRef.current) return;
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 18, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: MOTION_EASE.out }
      );
    },
    { scope: cardRef }
  );

  useGSAP(
    () => {
      if (!motionOk.current || !heroRef.current) return;
      if (seasonalEnabled) {
        gsap.fromTo(
          ".village-diorama",
          { opacity: 0, y: 20, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: MOTION_EASE.out }
        );
      } else {
        gsap.fromTo(
          ".hero-float-card",
          { opacity: 0, y: 20, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.1, ease: MOTION_EASE.out }
        );
        gsap.to(".hero-float-card", {
          y: -7,
          duration: 2.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: { each: 0.35, from: "start" },
        });
      }
    },
    { scope: heroRef, dependencies: [seasonalEnabled] }
  );

  useGSAP(
    () => {
      if (!motionOk.current || !seasonalEnabled || !sleighRef.current) return;
      gsap.to(sleighRef.current, {
        y: -5,
        rotation: 1.2,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    },
    { dependencies: [seasonalEnabled] }
  );

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const { error } = await signIn(email, password);

    if (error) {
      setError(error.message);
    }

    setIsLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setMessage("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const fullName = formData.get("fullName") as string;

    const { error } = await signUp(email, password, fullName);

    if (error) {
      setError(error.message);
    } else {
      setMessage("Check your email for verification link!");
    }

    setIsLoading(false);
  };

  return (
    <div className="login-shell relative grid min-h-[100dvh] overflow-hidden lg:grid-cols-2">
      {/* Full-width festive pine garland & ornaments across the top edge */}
      {seasonalEnabled && (
        <>
          <TopFestiveGarland className="fixed inset-x-0 top-0 z-30 max-h-28 sm:max-h-36" />
          <WinterSnowCanvas density={58} className="pointer-events-none fixed inset-0 z-20" />
        </>
      )}

      {/* Left Deep Purple Hero Panel */}
      <aside
        ref={heroRef}
        className="relative hidden overflow-hidden bg-gradient-to-br from-[#10072A] via-[#210D54] to-[#341570] text-white lg:flex lg:flex-col lg:justify-end lg:px-12 lg:pb-12 lg:pt-28"
      >
        <AmbientDepthCanvas mode="b2b" density={1.1} className="absolute inset-0 h-full w-full opacity-80" />
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full bg-violet-500/35 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -start-24 h-96 w-96 rounded-full bg-indigo-500/25 blur-3xl" />

        {seasonalEnabled ? (
          <div className="relative z-10 my-auto flex flex-col items-center justify-center py-4">
            <img
              src={villageDioramaImg}
              alt="JobFlow Winter Village"
              className="village-diorama w-full max-w-[460px] object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.45)]"
            />
          </div>
        ) : (
          <div className="relative z-10 my-auto grid max-w-md grid-cols-2 gap-3 py-8">
            {HERO_STAGES.map(({ icon: Icon, label, badge, tone }) => (
              <div
                key={label}
                className="hero-float-card rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 shadow-2xl backdrop-blur-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${tone}`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-violet-200/70">{badge}</span>
                </div>
                <p className="mt-2.5 text-xs font-semibold text-white/95">{label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="relative z-10 max-w-md space-y-2.5">
          <JobFlowMark className="h-11 w-11" />
          <h2 className="text-h1 text-white">Every job, from quote to invoice, in one calm place.</h2>
          <p className="text-sm text-violet-100/80">Approvals, designers, production and billing, all in step.</p>
        </div>
      </aside>

      {/* Right Login Card Panel */}
      <div
        className={`relative flex min-h-[100dvh] flex-col items-center justify-center p-4 sm:p-8 lg:min-h-0 ${
          seasonalEnabled
            ? "bg-gradient-to-b from-white via-[#FAF9FE] to-[#EDF1FA] dark:from-[#15121B] dark:via-[#1B1726] dark:to-[#100D16] pt-24 pb-36"
            : "bg-background"
        }`}
      >
        <div className="relative z-10 w-full max-w-md">
          {seasonalEnabled && <LoginCardHollyFrame />}
          <TiltCard maxTilt={2.5} className="w-full rounded-2xl">
            <Card
              ref={cardRef}
              className="login-card w-full rounded-2xl border-primary/20 bg-card/95 shadow-[0_20px_50px_rgba(37,3,86,0.12)] backdrop-blur-md"
            >
              <CardHeader className="text-center pb-4">
                <div className="mb-3 flex justify-center">
                  <JobFlowMark className="h-12 w-12" />
                </div>
                <CardTitle className="text-2xl font-bold">JobFlow</CardTitle>
                <CardDescription>Job order management for print shops</CardDescription>
              </CardHeader>

              <CardContent>
                <Tabs defaultValue="signin" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="signin">Sign In</TabsTrigger>
                    <TabsTrigger value="signup">Sign Up</TabsTrigger>
                  </TabsList>

                  <TabsContent value="signin" className="space-y-4">
                    <form onSubmit={handleSignIn} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="signin-email">Email</Label>
                        <Input
                          id="signin-email"
                          name="email"
                          type="email"
                          placeholder="Enter your email"
                          required
                          onFocus={(e) => triggerElementSparkle(e.currentTarget, "brand", 14)}
                          className="transition-shadow focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.25)]"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="signin-password">Password</Label>
                        <Input
                          id="signin-password"
                          name="password"
                          type="password"
                          placeholder="Enter your password"
                          required
                          onFocus={(e) => triggerElementSparkle(e.currentTarget, "brand", 14)}
                          className="transition-shadow focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.25)]"
                        />
                      </div>

                      {error && (
                        <Alert variant="destructive">
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      )}

                      <Button
                        type="submit"
                        className="shimmer-sweep w-full bg-[#6D28D9] text-white hover:bg-[#5B21B6]"
                        disabled={isLoading}
                        onClick={(e) => triggerSparkleBurst(e.clientX, e.clientY, "gold", 22)}
                      >
                        {isLoading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                        Sign In
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="signup" className="space-y-4">
                    <form onSubmit={handleSignUp} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="signup-name">Full Name</Label>
                        <Input
                          id="signup-name"
                          name="fullName"
                          type="text"
                          placeholder="Enter your full name"
                          required
                          onFocus={(e) => triggerElementSparkle(e.currentTarget, "brand", 12)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="signup-email">Email</Label>
                        <Input
                          id="signup-email"
                          name="email"
                          type="email"
                          placeholder="Enter your email"
                          required
                          onFocus={(e) => triggerElementSparkle(e.currentTarget, "brand", 12)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="signup-password">Password</Label>
                        <Input
                          id="signup-password"
                          name="password"
                          type="password"
                          placeholder="Create a password"
                          required
                          minLength={6}
                          onFocus={(e) => triggerElementSparkle(e.currentTarget, "brand", 12)}
                        />
                      </div>

                      {error && (
                        <Alert variant="destructive">
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      )}

                      {message && (
                        <Alert>
                          <AlertDescription>{message}</AlertDescription>
                        </Alert>
                      )}

                      <Button
                        type="submit"
                        className="shimmer-sweep w-full bg-[#6D28D9] text-white hover:bg-[#5B21B6]"
                        disabled={isLoading}
                        onClick={(e) => triggerSparkleBurst(e.clientX, e.clientY, "gold", 22)}
                      >
                        {isLoading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                        Sign Up
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TiltCard>
        </div>

        {/* Snowy bottom foreground with Santa's Sleigh & Parking Pad (matching Image 2) */}
        {seasonalEnabled && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 overflow-hidden">
            <svg viewBox="0 0 800 110" preserveAspectRatio="none" className="block h-20 w-full">
              <path
                d="M0 64 Q 180 18, 410 52 T 800 38 L 800 110 L 0 110 Z"
                className="fill-[#E8EEF9] dark:fill-[#1F1A2E]"
              />
              <path
                d="M0 78 Q 220 34, 460 64 T 800 50 L 800 110 L 0 110 Z"
                className="fill-white/95 dark:fill-[#15121B]"
              />
            </svg>
            <img
              ref={sleighRef}
              src={santaSleighImg}
              alt=""
              className="absolute bottom-3 start-6 h-24 w-auto object-contain drop-shadow-[0_10px_18px_rgba(15,23,42,0.22)] sm:start-12 sm:h-28"
            />
            <img
              src={sleighParkingImg}
              alt=""
              className="absolute bottom-2 end-4 h-24 w-auto object-contain drop-shadow-[0_8px_16px_rgba(15,23,42,0.18)] sm:end-8 sm:h-28"
            />
          </div>
        )}
      </div>
    </div>
  );
}
