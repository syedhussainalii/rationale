import { getApiHealth } from "@/lib/api";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let apiStatus = "unavailable";

  try {
    const health = await getApiHealth();
    apiStatus = health.data.status;
  } catch {
    // The page remains usable when the separately deployed API is unavailable.
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-semibold tracking-[0.2em] text-sky-700">RATIONALE</p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Architecture decisions, explained.</h1>
      <p className="max-w-xl text-lg leading-8 text-slate-600">
        Capture the context behind your technical choices and make future decisions with confidence.
      </p>
      <p className="w-fit rounded-full bg-slate-200 px-4 py-2 text-sm text-slate-700">
        API status: <span className="font-semibold">{apiStatus}</span>
      </p>
      <div className="flex gap-3">
        <Link className="rounded-md bg-sky-700 px-4 py-2 font-semibold text-white" href="/register">Create account</Link>
        <Link className="rounded-md border border-slate-300 px-4 py-2 font-semibold" href="/login">Sign in</Link>
        <Link className="rounded-md border border-slate-300 px-4 py-2 font-semibold" href="/projects">Projects</Link>
        <Link className="rounded-md border border-slate-300 px-4 py-2 font-semibold" href="/decisions">Decisions</Link>
        <Link className="rounded-md border border-slate-300 px-4 py-2 font-semibold" href="/dashboard">Dashboard</Link>
      </div>
    </main>
  );
}
