"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function signOut(everywhere: boolean) {
    if (everywhere && !confirm("Sign out on every device, including this one?")) return;
    await fetch("/api/admin/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ everywhere }),
    });
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => signOut(true)}
        className="text-sm text-mute hover:text-ink"
      >
        All devices
      </button>
      <button
        onClick={() => signOut(false)}
        className="cap"
      >
        Sign out
      </button>
    </div>
  );
}
