import { headers } from "next/headers";
import { totpKey } from "@/lib/totp";
import SecurityPanel from "@/components/admin/SecurityPanel";

export const dynamic = "force-dynamic";

/* The layout around this page has already checked that somebody is signed in. */
export default async function SecurityPage() {
  const host = (await headers()).get("host") || "r208tech.com";
  return <SecurityPanel twoStep={totpKey().state === "on"} host={host} />;
}
