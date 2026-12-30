/* Every request the admin panel makes. It never throws: a dropped connection and an ended session come back as a message
   the page can show, so nothing that was typed is lost. */
export type Answer<T = any> = { ok: true; data: T } | { ok: false; status: number; error: string };

export async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<Answer<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      ...(body instanceof FormData
        ? { body }
        : body === undefined
          ? {}
          : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    return { ok: false, status: 0, error: "No connection. Nothing was changed. Check your internet and try again." };
  }
  const data = await res.json().catch(() => null);
  if (res.ok) return { ok: true, data };
  if (res.status === 401)
    return { ok: false, status: 401, error: "You have been signed out. Open the admin panel in a new tab, sign in, then try again here." };
  return { ok: false, status: res.status, error: data?.error || "Something went wrong. Nothing was changed. Try again in a minute." };
}
