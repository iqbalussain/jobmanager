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
import { TransparentVideoOverlay } from "@/components/motion/TransparentVideoOverlay";
import { AmbientDepthCanvas } from "@/components/motion/AmbientDepthCanvas";
import { TiltCard } from "@/components/motion/TiltCard";
import { triggerElementSparkle, triggerSparkleBurst } from "@/components/motion/SparkleBurstLayer";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import jobflowLaunchAsset from "@/assets/videos/jobflow-launch.mp4.asset.json";

const HERO_STAGES = [
  { icon: Sparkles, label: "Job Brief & Quote", badge: "Step 1", tone: "text-violet-300 border-violet-400/30 bg-violet-500/15" },
  { icon: Layers, label: "Design & Approvals", badge: "Step 2", tone: "text-sky-300 border-sky-400/30 bg-sky-500/15" },
  { icon: CheckCircle2, label: "Production Ready", badge: "Step 3", tone: "text-emerald-300 border-emerald-400/30 bg-emerald-500/15" },
  { icon: Receipt, label: "Invoiced & Delivered", badge: "Step 4", tone: "text-amber-300 border-amber-400/30 bg-amber-500/15" },
];

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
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
    },
    { scope: heroRef }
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
    <div className="login-shell grid min-h-[100dvh] lg:grid-cols-2">
      <aside ref={heroRef} className="relative hidden overflow-hidden bg-gradient-to-br from-[#100D16] via-[#1D1A24] to-[#250356] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <TransparentVideoOverlay
          src={jobflowLaunchAsset.url}
          fallbackSrc={jobflowLaunchAsset.url}
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-screen"
        />
        <AmbientDepthCanvas mode="b2b" density={1.3} className="absolute inset-0 h-full w-full" />
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full bg-violet-500/35 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -start-24 h-96 w-96 rounded-full bg-indigo-500/25 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <JobFlowMark className="h-10 w-10" />
          <div>
            <p className="text-sm font-bold tracking-tight text-white">JobFlow</p>
            <p className="text-[11px] text-violet-200/75">Production Command Center</p>
          </div>
        </div>

        {/* 3D floating workflow cards echoing the depth scene in the reference video */}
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

        <div className="relative z-10 max-w-md space-y-2.5">
          <h2 className="text-h1 text-white">Every job, from quote to invoice, in one calm place.</h2>
          <p className="text-sm text-violet-100/80">Approvals, designers, production and billing, all in step.</p>
        </div>
      </aside>
      <div className="relative flex min-h-[100dvh] items-center justify-center bg-background p-4 sm:p-8 lg:min-h-0">
      <TiltCard maxTilt={3} className="w-full max-w-md rounded-2xl">
      <Card ref={cardRef} className="login-card w-full border-primary/20 bg-card/95 shadow-2xl backdrop-blur-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="flex justify-center mb-4">
              <JobFlowMark className="h-12 w-12" />
            </div>
          </div>
          <CardTitle className="text-2xl">JobFlow</CardTitle>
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
                    onFocus={(e) => triggerElementSparkle(e.currentTarget, "brand", 12)}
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
                    onFocus={(e) => triggerElementSparkle(e.currentTarget, "brand", 12)}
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
                  className="shimmer-sweep w-full"
                  disabled={isLoading}
                  onClick={(e) => triggerSparkleBurst(e.clientX, e.clientY, "gold", 20)}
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
                  <Input id="signup-name" name="fullName" type="text" placeholder="Enter your full name" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input id="signup-email" name="email" type="email" placeholder="Enter your email" required />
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
                  className="shimmer-sweep w-full"
                  disabled={isLoading}
                  onClick={(e) => triggerSparkleBurst(e.clientX, e.clientY, "gold", 20)}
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
    </div>
  );
}
