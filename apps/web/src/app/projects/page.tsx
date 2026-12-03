"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

interface Project {
  id: string;
  name: string;
  description: string;
  technologyStack: string[];
  updatedAt: string;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  const loadProjects = useCallback(async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/projects`, { credentials: "include" });
      if (!response.ok) throw new Error(response.status === 401 ? "Sign in to view your projects." : "Unable to load projects.");
      const payload = (await response.json()) as { data: { projects: Project[] } };
      setProjects(payload.data.projects);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load projects.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void loadProjects(); }, [loadProjects]);

  async function createProject(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(undefined);
    setIsCreating(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const technologyStack = String(formData.get("technologyStack") ?? "").split(",").map((item) => item.trim()).filter(Boolean);

    try {
      const response = await fetch(`${apiBaseUrl}/projects`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: formData.get("name"), description: formData.get("description"), technologyStack })
      });
      if (!response.ok) throw new Error("Unable to create project.");
      form.reset();
      await loadProjects();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to create project.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <nav className="flex items-center justify-between">
        <Link className="text-sm font-semibold tracking-[0.2em] text-sky-700" href="/">RATIONALE</Link>
        <div className="flex items-center gap-4 text-sm font-semibold text-sky-700">
          <Link href="/decisions" className="hover:underline">Decisions</Link>
          <Link href="/dashboard" className="hover:underline">Dashboard</Link>
        </div>
      </nav>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <section><h1 className="text-3xl font-bold">Your projects</h1><p className="mt-2 text-slate-600">Group architecture decisions by product or system.</p>
          <form className="mt-6 space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm" onSubmit={createProject}>
            <input className="w-full rounded border border-slate-300 px-3 py-2" name="name" placeholder="Project name" minLength={2} required />
            <textarea className="min-h-28 w-full rounded border border-slate-300 px-3 py-2" name="description" placeholder="What is this project?" required />
            <input className="w-full rounded border border-slate-300 px-3 py-2" name="technologyStack" placeholder="Next.js, MongoDB, Express" />
            <button className="rounded bg-sky-700 px-4 py-2 font-semibold text-white disabled:opacity-60" disabled={isCreating}>{isCreating ? "Creating…" : "Create project"}</button>
          </form>
        </section>
        <section className="space-y-4">
          {error && <p className="rounded bg-red-50 p-3 text-red-700">{error}</p>}
          {isLoading ? <p className="text-slate-600">Loading projects…</p> : projects.length === 0 ? <p className="rounded border border-dashed border-slate-300 p-6 text-slate-600">No projects yet. Create your first one.</p> : projects.map((project) => <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm" key={project.id}><h2 className="text-xl font-semibold">{project.name}</h2><p className="mt-2 text-slate-600">{project.description}</p><div className="mt-4 flex flex-wrap gap-2">{project.technologyStack.map((technology) => <span className="rounded bg-slate-100 px-2 py-1 text-sm" key={technology}>{technology}</span>)}</div></article>)}
        </section>
      </div>
    </main>
  );
}
