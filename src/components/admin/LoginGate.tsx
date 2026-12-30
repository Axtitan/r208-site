"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/admin/Logo";

export default function LoginGate() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (res.ok) {
      router.refresh();
    } else {
      // Show the server's reason: wrong password, locked out, or unavailable.
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Login failed. Try again.");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-sm panel p-8">
        <div className="mb-6 flex items-center gap-3">
          <Logo />
          <span className="disp text-lg font-bold">Admin</span>
        </div>
        <p className="mb-6 text-sm text-mute">
          Enter the admin password to edit the website.
        </p>
        <label className="mb-2 block text-sm font-semibold">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          autoComplete="current-password"
          className="mb-4 field w-full"
          placeholder="••••••••"
        />
        {error && <p className="mb-4 text-sm text-bad">{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          className="cap cap-go w-full"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="mt-4 text-xs text-mute">
          Set via the <code className="text-mute">ADMIN_PASSWORD</code> environment variable.
          Too many failed attempts locks this device out for 15 minutes.
        </p>
      </form>
    </div>
  );
}
