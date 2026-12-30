import type { ReactNode } from "react";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import LoginGate from "@/components/admin/LoginGate";
import LogoutButton from "@/components/admin/LogoutButton";
import Logo from "@/components/admin/Logo";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/posts", label: "Journal" },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/security", label: "Security" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const authed = await isAdmin();
  if (!authed) return <LoginGate />;

  return (
    <div className="min-h-screen">
      <header className="z-20 sm:sticky sm:top-0 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b-2 border-line bg-ground px-6 py-4">
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/admin" className="flex items-center gap-3">
            <Logo />
            <span className="sr-only">Admin home</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold text-mute">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="hover:text-ink">
                {n.label}
              </Link>
            ))}
            <a href="/" target="_blank" className="hover:text-ink">
              View site
            </a>
          </nav>
        </div>
        <LogoutButton />
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
