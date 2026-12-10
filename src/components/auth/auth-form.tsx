"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, signupSchema } from "@/lib/validations/auth";

interface AuthFormProps {
  mode: "login" | "signup";
  supabaseConfigured: boolean;
  initialError?: string;
}

export function AuthForm({
  mode,
  supabaseConfigured,
  initialError,
}: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(
    initialError ?? null
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSuccessMessage(null);

    if (!supabaseConfigured) {
      setFormError(
        "Supabase environment variables are not configured in .env.local."
      );
      return;
    }

    const parsed = isSignup
      ? signupSchema.safeParse({ email, password, confirmPassword })
      : loginSchema.safeParse({ email, password });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();

      if (isSignup) {
        const emailRedirectTo = `${window.location.origin}/auth/callback`;
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo },
        });

        if (error) {
          setFormError(error.message);
          return;
        }

        // Do not assume authenticated unless Supabase returned an active session.
        if (data.session) {
          setSuccessMessage("Account created. Redirecting to your dashboard...");
          router.push("/dashboard");
          router.refresh();
          return;
        }

        setSuccessMessage(
          "Registration successful. Please check your email inbox to confirm your account before signing in."
        );
        setPassword("");
        setConfirmPassword("");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });

        if (error) {
          setFormError(error.message);
          return;
        }

        setSuccessMessage("Signed in. Redirecting to your dashboard...");
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setFormError("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full rounded-2xl border border-[var(--line)] bg-[var(--paper-bright)] p-6 text-[var(--ink)] shadow-[0_24px_48px_-42px_rgba(59,37,35,0.55)] sm:p-8">
      <div className="grid grid-cols-2 gap-1 rounded-full border border-[var(--line)] bg-[#f3ead9] p-1 text-center">
        <Link
          href="/login"
          aria-current={!isSignup ? "page" : undefined}
          className={`rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${
            !isSignup
              ? "bg-[var(--paper-bright)] text-[var(--brown)] shadow-sm"
              : "text-[var(--ink-soft)] hover:text-[var(--brown)]"
          }`}
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          aria-current={isSignup ? "page" : undefined}
          className={`rounded-full px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${
            isSignup
              ? "bg-[var(--paper-bright)] text-[var(--brown)] shadow-sm"
              : "text-[var(--ink-soft)] hover:text-[var(--brown)]"
          }`}
        >
          Create account
        </Link>
      </div>

      <div className="mb-7 mt-8">
        <p className="eyebrow">{isSignup ? "New reader" : "Welcome back"}</p>
        <h1 className="mt-3 font-heading text-[2rem] leading-tight text-[var(--brown)]">
          {isSignup ? "Begin your ledger." : "Return to the ledger."}
        </h1>
        <p className="script mt-1.5 text-sm">
          {isSignup
            ? "Open an account and start recording your quality story."
            : "Sign in to pick up your test suites and release notes."}
        </p>
      </div>

      {!supabaseConfigured && (
        <div
          role="alert"
          className="tone-warning mb-4 flex items-start gap-2.5 rounded-lg border border-[#c28a43]/25 p-3 text-xs"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Supabase credentials are not configured yet. Add{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="font-mono">.env.local</code>.
          </span>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="tone-critical mb-4 flex items-start gap-2.5 rounded-lg border border-[#a64d45]/25 p-3 text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="tone-success mb-4 flex items-start gap-2.5 rounded-lg border border-[#647b59]/25 p-3 text-sm"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.email)}
            className="flex h-11 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:cursor-not-allowed disabled:opacity-50"
          />
          {fieldErrors.email && (
            <p className="text-xs text-[#8f3d36]">{fieldErrors.email}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? "At least 8 characters" : "Enter password"}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.password)}
              className="flex h-11 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3.5 py-2 pr-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-[var(--ink-soft)] hover:text-[var(--brown)]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="text-xs text-[#8f3d36]">{fieldErrors.password}</p>
          )}
        </div>

        {isSignup && (
          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                className="flex h-11 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-bright)] px-3.5 py-2 pr-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus-visible:border-[var(--gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/35 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                className="absolute inset-y-0 right-0 flex items-center px-3 text-[var(--ink-soft)] hover:text-[var(--brown)]"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-[#8f3d36]">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>
        )}

        <Button
          type="submit"
          className="w-full bg-[var(--terracotta)] text-[#fffdf7] shadow-none hover:bg-[#a86d59] focus-visible:ring-[var(--gold)]/50"
          size="lg"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {isSignup ? "Creating account..." : "Signing in..."}
            </>
          ) : isSignup ? (
            "Create Account"
          ) : (
            "Sign In"
          )}
        </Button>
      </form>

      <div className="double-rule mt-8 mb-4" aria-hidden />
      <p className="text-center text-[11px] uppercase tracking-[0.16em] text-[var(--ink-soft)]">
        Secured by Supabase Auth
      </p>
    </div>
  );
}
