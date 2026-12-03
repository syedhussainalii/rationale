"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

interface SessionUser {
  name: string;
}

export function SessionControl(): React.ReactNode {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    void fetch(`${apiBaseUrl}/auth/me`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = (await response.json()) as { data: { user: SessionUser } };
        setUser(payload.data.user);
      })
      .finally(() => setIsReady(true));
  }, []);

  async function logout(): Promise<void> {
    await fetch(`${apiBaseUrl}/auth/logout`, { method: "POST", credentials: "include" });
    setUser(null);
    window.location.assign("/");
  }

  if (!isReady) return <span className="text-sm text-slate-500">Checking session…</span>;

  if (!user) {
    return <Link className="text-sm font-semibold text-sky-700" href="/login">Sign in</Link>;
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-slate-600">{user.name}</span>
      <button className="text-sm font-semibold text-sky-700" onClick={() => void logout()} type="button">Sign out</button>
    </div>
  );
}
