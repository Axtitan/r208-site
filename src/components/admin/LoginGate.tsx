"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/admin/Logo";

export default function LoginGate() {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [askCode, setAskCode] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    let data: { error?: string; code?: boolean } = {};
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, code }),
      });
      if (res.ok) return router.refresh();
      // Show the server's reason: wrong password, locked out, or unavailable.
      data = await res.json().catch(() => ({}));
    } catch {
      data = { error: "No connection. Check your internet and try again." };
    }
    setBusy(false);
    if (data.code) {
      // The first time it only asks for the code; that is not a mistake.
      if (askCode) setError(data.error || "");
      setAskCode(true);
      setCode("");
    } else setError(data.error || "Login failed. Try again.");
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
        <label htmlFor="password" className="mb-2 block text-sm font-semibold">
          Password
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          autoComplete="current-password"
          className="mb-4 field w-full"
          placeholder="••••••••"
        />
        {askCode && (
          <>
            <label htmlFor="code" className="mb-2 block text-sm font-semibold">
              6-digit code from your authenticator app
            </label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
              className="mb-4 field w-full"
              placeholder="123456"
            />
          </>
        )}
        {error && <p role="alert" className="mb-4 text-sm text-bad">{error}</p>}
        <button
          type="submit"
          disabled={busy || !password || (askCode && code.replace(/\s/g, "").length !== 6)}
          className="cap cap-go w-full"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="mt-4 text-xs text-mute">
          Forgotten it? Change <code>ADMIN_PASSWORD</code> in Vercel under Settings, Environment Variables, then redeploy.
          Five wrong tries lock this device out for 15 minutes.
        </p>
      </form>
    </div>
  );
}
