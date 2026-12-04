"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import AuthPageShell, {
  AuthHeading,
  authButtonClassName,
  authInputClassName,
  authOutlineButtonClassName,
} from "@/components/AuthPageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RequiredMark } from "@/components/required-mark";
import { Label } from "@/components/ui/label";
import { onLoginSuccess } from "@/lib/auth/on-login-success";
import { WRONG_PORTAL_GENERIC_MESSAGE, wrongPortalMessage } from "@/lib/auth/constants";
import { checkPatientEmail } from "@/lib/actions/patient-auth";
import { createClient } from "@/lib/supabase/client";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams.get("error");
    if (error === "wrong_portal") {
      toast.error(WRONG_PORTAL_GENERIC_MESSAGE, { duration: 8000 });
    } else if (error === "auth_callback") {
      toast.error("Could not complete sign-in. Please try again.");
    }
  }, [searchParams]);

  return (
    <AuthPageShell>
      <AuthHeading
        title="Welcome Back"
        description="Sign to manage your care and track progress."
      />

      <LoginForm />

      <div className="mt-5 space-y-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/otp-login")}
          className={authOutlineButtonClassName}
        >
          Login with OTP
        </Button>

        <p className="text-center text-sm text-[#152A51]/80">
          New to Body Inc?{" "}
          <Link href="/onboarding/goal" className="font-medium text-[#152A51] hover:underline">
            Get started
          </Link>
        </p>
      </div>
    </AuthPageShell>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center" />}>
      <AuthPageContent />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (error) {
        // Supabase returns the same generic error for a wrong password and a
        // non-existent email. Classify the email so new visitors are sent to Get started.
        const check = await checkPatientEmail(parsed.data.email);
        if (check.status === "new") {
          toast.error("No account exists with this email.", {
            description: "Use Get started below to begin.",
            duration: 8000,
          });
          return;
        }
        if (check.status === "wrong_portal") {
          toast.error(wrongPortalMessage(check.role), { duration: 8000 });
          return;
        }
        toast.error("Incorrect email or password.");
        return;
      }

      await onLoginSuccess(router);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 sm:space-y-7">
      <div className="space-y-2">
        <Label htmlFor="login-email" className="text-[14px] font-semibold leading-5 text-[#152A51]">
          Email Address <RequiredMark />
        </Label>

        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@company.com"
          className={authInputClassName}
          required
        />
      </div>

      <div className="space-y-2">
        <Label
          htmlFor="login-password"
          className="text-[14px] font-semibold leading-5 text-[#152A51]"
        >
          Password <RequiredMark />
        </Label>

        <div className="relative">
          <Input
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={`${authInputClassName} pr-12`}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#152A51]/55 transition-colors hover:text-[#152A51] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#152A51]/30"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" aria-hidden />
            ) : (
              <Eye className="h-5 w-5" aria-hidden />
            )}
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-[14px] text-[#6D7890]">
            <input type="checkbox" className="h-4 w-4 rounded border-[#E5E5E5]" />
            Remember Me
          </label>

          <Link
            href="/forgot-password"
            className="text-[14px] font-medium text-[#152A51] hover:underline"
          >
            Forgot Password?
          </Link>
        </div>
      </div>

      <Button type="submit" className={authButtonClassName} disabled={busy}>
        {busy ? "Signing in..." : "Login →"}
      </Button>
    </form>
  );
}
