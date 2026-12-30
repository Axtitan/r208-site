"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/admin-api";

export default function LogoutButton() {
  const router = useRouter();

  async function signOut(everywhere: boolean) {
    if (everywhere && !confirm("Sign out on every device, including this one?")) return;
    const res = await api("/api/admin/logout", "POST", { everywhere });
    if (!res.ok) return alert(res.error);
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
