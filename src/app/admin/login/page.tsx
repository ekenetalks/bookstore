"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message || "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Unable to sign in right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-lg border border-[#E7E0D5] bg-[#F3EDE2]/70 p-7 sm:p-9 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
          Author Studio
        </p>
        <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl">
          Sign In to Catalog Admin
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
          Private access for managing published titles, cover images in Supabase Storage, and
          Selar / Amazon KDP checkout links.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-[#9A3412]/40 bg-[#9A3412]/10 px-3.5 py-2.5 text-xs font-medium text-[#9A3412]"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Author Email
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="author@example.com"
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E]/60 focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]"
            >
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-md border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E]/60 focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-[#1C1917] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#292524] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {isSubmitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E7E0D5] pt-4 flex items-center justify-between text-xs text-[#57534E]">
          <span>Public signups disabled in Supabase</span>
          <Link href="/" className="font-medium text-[#1C1917] hover:text-[#9A3412]">
            ← Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}