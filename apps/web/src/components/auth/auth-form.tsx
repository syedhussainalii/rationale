"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegistration = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(undefined);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());

    try {
      const response = await fetch(`${apiBaseUrl}/auth/${isRegistration ? "register" : "login"}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = (await response.json()) as { error?: { message?: string } };

      if (!response.ok) {
        throw new Error(payload.error?.message ?? "Unable to authenticate.");
      }

      router.push("/projects");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to authenticate.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <Link className="mb-10 text-sm font-semibold tracking-[0.2em] text-sky-700" href="/">
        RATIONALE
      </Link>
      <h1 className="text-3xl font-bold">{isRegistration ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-slate-600">{isRegistration ? "Start documenting better technical decisions." : "Sign in to your decision workspace."}</p>
      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        {isRegistration && (
          <label className="block text-sm font-medium">
            Name
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="name" minLength={2} required />
          </label>
        )}
        <label className="block text-sm font-medium">
          Email
          <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="email" type="email" required />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="password" type="password" minLength={isRegistration ? 12 : 1} required />
        </label>
        {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="w-full rounded-md bg-sky-700 px-4 py-2 font-semibold text-white disabled:opacity-60" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Please wait…" : isRegistration ? "Create account" : "Sign in"}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600">
        {isRegistration ? "Already have an account?" : "Need an account?"}{" "}
        <Link className="font-semibold text-sky-700" href={isRegistration ? "/login" : "/register"}>
          {isRegistration ? "Sign in" : "Register"}
        </Link>
      </p>
    </main>
  );
}
