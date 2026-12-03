"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
const statuses = ["Proposed", "Accepted", "Deprecated", "Superseded"] as const;
type Status = (typeof statuses)[number];
interface Project { id: string; name: string; }
interface Decision {
  id: string;
  projectId: string;
  title: string;
  context: string;
  decision: string;
  rationale: string;
  consequences: string;
  tags: string[];
  status: Status;
  history: { action: string; occurredAt: string; status: Status }[];
  ai?: {
    categories?: string[];
    tags?: string[];
    summary?: string;
  };
  updatedAt: string;
}

interface ContradictionConflict {
  conflictingDecisionId: string;
  conflictingDecisionTitle: string;
  severity: "low" | "medium" | "high";
  explanation: string;
  recommendation: string;
}

interface ContradictionResult {
  hasContradictions: boolean;
  conflicts: ContradictionConflict[];
}

interface SemanticSearchResult {
  decision: Decision;
  similarity: number;
}

export default function DecisionsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [status, setStatus] = useState<"" | Status>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [searchMode, setSearchMode] = useState<"standard" | "semantic">("standard");
  const [semanticResults, setSemanticResults] = useState<SemanticSearchResult[] | null>(null);
  const [isSearchingSemantic, setIsSearchingSemantic] = useState(false);
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [checkingContradictionsId, setCheckingContradictionsId] = useState<string | null>(null);
  const [contradictionsMap, setContradictionsMap] = useState<Record<string, ContradictionResult>>({});

  const loadData = useCallback(async () => {
    try {
      const [projectResponse, decisionResponse] = await Promise.all([
        fetch(`${apiBaseUrl}/projects`, { credentials: "include" }),
        fetch(`${apiBaseUrl}/decisions`, { credentials: "include" })
      ]);
      if (!projectResponse.ok || !decisionResponse.ok) throw new Error("Sign in to manage your decisions.");
      const projectPayload = (await projectResponse.json()) as { data: { projects: Project[] } };
      const decisionPayload = (await decisionResponse.json()) as { data: { decisions: Decision[] } };
      setProjects(projectPayload.data.projects);
      setDecisions(decisionPayload.data.decisions);
    } catch (caughtError) { setError(caughtError instanceof Error ? caughtError.message : "Unable to load decisions."); }
    finally { setIsLoading(false); }
  }, []);
  useEffect(() => { void loadData(); }, [loadData]);

  async function createDecision(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault(); setError(undefined); setIsCreating(true);
    const form = event.currentTarget; const formData = new FormData(form);
    const body: Record<string, unknown> = Object.fromEntries(formData.entries());
    body.tags = String(formData.get("tags") ?? "").split(",").map((tag) => tag.trim()).filter(Boolean);
    try {
      const response = await fetch(`${apiBaseUrl}/decisions`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error("Unable to create this decision.");
      form.reset(); await loadData();
    } catch (caughtError) { setError(caughtError instanceof Error ? caughtError.message : "Unable to create this decision."); }
    finally { setIsCreating(false); }
  }

  async function updateStatus(decisionId: string, newStatus: Status): Promise<void> {
    try {
      const response = await fetch(`${apiBaseUrl}/decisions/${decisionId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (!response.ok) throw new Error("Unable to update decision status.");
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update status.");
    }
  }

  async function triggerAiAnalysis(decisionId: string): Promise<void> {
    setAnalyzingId(decisionId);
    setError(undefined);
    try {
      const response = await fetch(`${apiBaseUrl}/decisions/${decisionId}/analyze`, {
        method: "POST",
        credentials: "include"
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(payload?.error?.message ?? "Unable to analyze decision with Gemini.");
      }
      await loadData();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to analyze decision.");
    } finally {
      setAnalyzingId(null);
    }
  }

  async function checkContradictions(decisionId: string): Promise<void> {
    setCheckingContradictionsId(decisionId);
    setError(undefined);
    try {
      const response = await fetch(`${apiBaseUrl}/decisions/${decisionId}/contradictions`, {
        method: "POST",
        credentials: "include"
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(payload?.error?.message ?? "Unable to check contradictions.");
      }
      const data = (await response.json()) as { data: { contradictions: ContradictionResult } };
      setContradictionsMap((prev) => ({ ...prev, [decisionId]: data.data.contradictions }));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to check contradictions.");
    } finally {
      setCheckingContradictionsId(null);
    }
  }

  const runSemanticSearch = useCallback(async () => {
    if (!search.trim()) {
      setSemanticResults(null);
      return;
    }
    setIsSearchingSemantic(true);
    setError(undefined);
    try {
      const url = new URL(`${apiBaseUrl}/decisions/search/semantic`);
      url.searchParams.set("q", search.trim());
      if (selectedProjectId) url.searchParams.set("projectId", selectedProjectId);
      const response = await fetch(url.toString(), { credentials: "include" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(payload?.error?.message ?? "Semantic search failed.");
      }
      const payload = (await response.json()) as { data: { results: SemanticSearchResult[] } };
      setSemanticResults(payload.data.results);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Semantic search failed.");
    } finally {
      setIsSearchingSemantic(false);
    }
  }, [search, selectedProjectId]);

  useEffect(() => {
    if (searchMode === "semantic") {
      const timer = setTimeout(() => {
        void runSemanticSearch();
      }, 400);
      return () => clearTimeout(timer);
    } else {
      setSemanticResults(null);
    }
  }, [searchMode, runSemanticSearch]);

  const displayedDecisions: { decision: Decision; similarity?: number }[] =
    searchMode === "semantic" && semanticResults
      ? semanticResults
      : decisions
          .filter(
            (item) =>
              (!selectedProjectId || item.projectId === selectedProjectId) &&
              (!status || item.status === status) &&
              (!search || `${item.title} ${item.tags.join(" ")}`.toLowerCase().includes(search.toLowerCase()))
          )
          .map((decision) => ({ decision }));

  return <main className="mx-auto max-w-6xl px-6 py-12">
    <nav className="flex items-center justify-between">
      <Link className="text-sm font-semibold tracking-[0.2em] text-sky-700" href="/">RATIONALE</Link>
      <div className="flex items-center gap-4 text-sm font-semibold text-sky-700">
        <Link href="/projects" className="hover:underline">Projects</Link>
        <Link href="/dashboard" className="hover:underline">Dashboard</Link>
      </div>
    </nav>
    <div className="mt-8 grid gap-10 lg:grid-cols-[23rem_1fr]"><section><h1 className="text-3xl font-bold">Architecture decisions</h1><p className="mt-2 text-slate-600">Record why a technical choice was made.</p>
      {projects.length === 0 && !isLoading ? <p className="mt-6 rounded bg-amber-50 p-4 text-amber-800">Create a project first before recording a decision.</p> : <form className="mt-6 space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm" onSubmit={createDecision}>
        <select className="w-full rounded border border-slate-300 px-3 py-2" name="projectId" required defaultValue=""><option disabled value="">Select project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select>
        <input className="w-full rounded border border-slate-300 px-3 py-2" name="title" placeholder="Decision title" required />
        <textarea className="min-h-20 w-full rounded border border-slate-300 px-3 py-2" name="context" placeholder="Context" required />
        <textarea className="min-h-20 w-full rounded border border-slate-300 px-3 py-2" name="decision" placeholder="Decision" required />
        <textarea className="min-h-20 w-full rounded border border-slate-300 px-3 py-2" name="rationale" placeholder="Rationale" required />
        <textarea className="min-h-20 w-full rounded border border-slate-300 px-3 py-2" name="consequences" placeholder="Consequences" required />
        <input className="w-full rounded border border-slate-300 px-3 py-2" name="tags" placeholder="database, performance" />
        <select className="w-full rounded border border-slate-300 px-3 py-2" name="status" defaultValue="Proposed">{statuses.map((item) => <option key={item}>{item}</option>)}</select>
        <button className="rounded bg-sky-700 px-4 py-2 font-semibold text-white disabled:opacity-60" disabled={isCreating}>{isCreating ? "Saving…" : "Record decision"}</button>
      </form>}</section>
      <section>
        <div className="mb-5 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-md border border-slate-300 p-0.5 bg-slate-100 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSearchMode("standard")}
                className={`px-3 py-1.5 rounded transition ${searchMode === "standard" ? "bg-white text-slate-800 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
              >
                Standard Search
              </button>
              <button
                type="button"
                onClick={() => setSearchMode("semantic")}
                className={`px-3 py-1.5 rounded transition flex items-center gap-1 ${searchMode === "semantic" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
              >
                <span>✨ Semantic AI Search</span>
              </button>
            </div>
            <select
              className="rounded border border-slate-300 px-3 py-1.5 text-sm"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {searchMode === "standard" && (
              <select
                className="rounded border border-slate-300 px-3 py-1.5 text-sm"
                onChange={(event) => setStatus(event.target.value as "" | Status)}
                value={status}
              >
                <option value="">All statuses</option>
                {statuses.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            )}
          </div>
          <div className="relative">
            <input
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400"
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchMode === "semantic" ? "Search by concept or architectural intent (e.g., 'eventual consistency', 'session store')..." : "Search title or tag..."}
              value={search}
            />
            {isSearchingSemantic && (
              <span className="absolute right-3 top-2.5 text-xs text-indigo-600 animate-pulse font-medium">
                Searching vector embeddings…
              </span>
            )}
          </div>
        </div>
        {error && <p className="mb-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}
        {isLoading ? (
          <p className="text-slate-600">Loading decisions…</p>
        ) : displayedDecisions.length === 0 ? (
          <p className="rounded border border-dashed border-slate-300 p-6 text-slate-600">
            {searchMode === "semantic" && search.trim() ? "No semantically similar decisions found." : "No decisions match these filters."}
          </p>
        ) : (
          <div className="space-y-4">
            {displayedDecisions.map(({ decision: item, similarity }) => (
              <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm" key={item.id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-semibold">{item.title}</h2>
                    {similarity !== undefined && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800">
                        {Math.round(similarity * 100)}% match
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void checkContradictions(item.id)}
                      disabled={checkingContradictionsId === item.id}
                      className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      title="Check architectural contradictions with other decisions in this project"
                    >
                      {checkingContradictionsId === item.id ? "Checking…" : "⚠️ Check Contradictions"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void triggerAiAnalysis(item.id)}
                      disabled={analyzingId === item.id}
                      className="inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {analyzingId === item.id ? "Analyzing…" : item.ai?.summary ? "✨ Re-analyze AI" : "✨ Analyze with Gemini"}
                    </button>
                    <select
                      className="h-fit rounded border border-slate-300 bg-slate-50 px-2 py-1 text-sm font-medium text-slate-700"
                      value={item.status}
                      onChange={(e) => void updateStatus(item.id, e.target.value as Status)}
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {contradictionsMap[item.id] && (
                  <div className={`mt-4 rounded-md p-3.5 text-xs ${contradictionsMap[item.id].hasContradictions ? "bg-amber-50/90 border border-amber-300 text-amber-950" : "bg-emerald-50 border border-emerald-300 text-emerald-950"}`}>
                    <div className="font-semibold text-sm flex items-center gap-1.5 mb-1">
                      {contradictionsMap[item.id].hasContradictions ? (
                        <span>⚠️ Potential Architectural Contradictions Detected</span>
                      ) : (
                        <span>✓ Architectural Alignment Verified</span>
                      )}
                    </div>
                    {contradictionsMap[item.id].hasContradictions ? (
                      <div className="space-y-2 mt-2">
                        {contradictionsMap[item.id].conflicts.map((conflict, i) => (
                          <div key={i} className="rounded bg-white p-2.5 border border-amber-200 shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-slate-900">Conflicts with: {conflict.conflictingDecisionTitle}</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${conflict.severity === "high" ? "bg-red-100 text-red-800" : conflict.severity === "medium" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"}`}>
                                {conflict.severity} severity
                              </span>
                            </div>
                            <p className="mt-1 text-slate-700 leading-relaxed">{conflict.explanation}</p>
                            <p className="mt-1.5 text-slate-800 font-medium bg-amber-50/60 p-1.5 rounded">
                              <span className="font-semibold text-amber-900">Recommendation:</span> {conflict.recommendation}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-emerald-800">This decision aligns with sibling decisions in this project.</p>
                    )}
                  </div>
                )}

                {item.ai && (item.ai.summary || (item.ai.categories && item.ai.categories.length > 0)) && (
                  <div className="mt-4 rounded-md border border-indigo-200 bg-indigo-50/60 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-800">
                      <span className="inline-block h-2 w-2 rounded-full bg-indigo-600"></span>
                      Gemini AI Insights
                    </div>
                    {item.ai.summary && (
                      <p className="mt-2 text-sm text-indigo-950 font-medium leading-relaxed">
                        {item.ai.summary}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2 items-center">
                      {item.ai.categories?.map((cat) => (
                        <span key={cat} className="rounded-full bg-indigo-200/80 px-2.5 py-0.5 text-xs font-semibold text-indigo-900">
                          {cat}
                        </span>
                      ))}
                      {item.ai.tags?.map((tag) => (
                        <span key={tag} className="rounded-full bg-white border border-indigo-200 px-2.5 py-0.5 text-xs text-indigo-700">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <div><span className="font-semibold text-slate-800">Context: </span>{item.context}</div>
                  <div><span className="font-semibold text-slate-800">Decision: </span>{item.decision}</div>
                  <div><span className="font-semibold text-slate-800">Rationale: </span>{item.rationale}</div>
                  <div><span className="font-semibold text-slate-800">Consequences: </span>{item.consequences}</div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <span className="rounded bg-sky-50 px-2 py-1 text-sm text-sky-800" key={tag}>
                      #{tag}
                    </span>
                  ))}
                </div>
                <ol className="mt-4 border-l border-slate-200 pl-4 text-sm text-slate-500">
                  {item.history.map((entry, index) => (
                    <li key={`${entry.occurredAt}-${index}`}>
                      {entry.action.replace("_", " ")} · {entry.status} · {new Date(entry.occurredAt).toLocaleDateString()}
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  </main>;
}
