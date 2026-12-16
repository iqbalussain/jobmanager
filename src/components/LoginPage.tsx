import { useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";
import { JobFlowMark } from "@/components/brand/JobFlowMark";
import { TransparentVideoOverlay } from "@/components/motion/TransparentVideoOverlay";
import { gsap, useGSAP, useMotionOK, MOTION_EASE } from "@/lib/motion";
import jobflowLaunchAsset from "@/assets/videos/jobflow-launch.mp4.asset.json";

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const motionOk = useMotionOK();

  useGSAP(
    () => {
      if (!motionOk.current || !cardRef.current) return;
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 16, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: MOTION_EASE.out }
      );
    },
    { scope: cardRef }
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
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#100D16] via-[#1D1A24] to-[#250356] text-white lg:flex lg:flex-col lg:justify-end lg:p-12">
        <TransparentVideoOverlay
          src={jobflowLaunchAsset.url}
          fallbackSrc={jobflowLaunchAsset.url}
          className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-screen"
        />
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full bg-violet-500/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -start-24 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="relative max-w-md space-y-3">
          <JobFlowMark className="h-12 w-12" />
          <h2 className="text-h1 text-white">Every job, from quote to invoice, in one calm place.</h2>
          <p className="text-white/80">Approvals, designers, production and billing, all in step.</p>
        </div>
      </aside>
      <div className="flex min-h-[100dvh] items-center justify-center bg-background/70 p-4 sm:p-8 lg:min-h-0">
      <Card ref={cardRef} className="login-card w-full max-w-md shadow-xl">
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
                  <Input id="signin-email" name="email" type="email" placeholder="Enter your email" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <Input
                    id="signin-password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    required
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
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

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
                  Sign Up
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
