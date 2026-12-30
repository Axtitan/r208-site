"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { COLLECTIONS } from "@/lib/collection-config";
import { EXAMPLE_QUOTES } from "@/site/content";

type Row = Record<string, any>;

export default function CollectionList({ collection }: { collection: string }) {
  const cfg = COLLECTIONS[collection];
  const [rows, setRows] = useState<Row[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(cfg.apiPath);
    if (res.ok) setRows(await res.json());
    else setError(`Failed to load ${cfg.title.toLowerCase()}.`);
  }, [cfg]);

  useEffect(() => {
    load();
  }, [load]);

  async function createItem() {
    setCreating(true);
    const res = await fetch(cfg.apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [cfg.titleField]: `Untitled ${cfg.singular}` }),
    });
    setCreating(false);
    if (res.ok) {
      const row = await res.json();
      window.location.href = `${cfg.adminPath}/${row.id}`;
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to create.");
    }
  }

  async function move(idx: number, dir: -1 | 1) {
    if (!rows || !cfg.reorderable) return;
    const next = [...rows];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setRows(next);
    await fetch(cfg.apiPath, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: next.map((r) => r.id) }),
    });
  }

  async function togglePublished(row: Row) {
    const res = await fetch(`${cfg.apiPath}/${row.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !row.published }),
    });
    if (res.ok) load();
  }

  async function remove(row: Row) {
    if (!confirm(`Delete "${row[cfg.titleField]}"? This cannot be undone.`)) return;
    await fetch(`${cfg.apiPath}/${row.id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="disp text-3xl font-extrabold">{cfg.title}</h1>
          <p className="mt-2 max-w-xl text-sm text-mute">{cfg.description}</p>
        </div>
        <button
          onClick={createItem}
          disabled={creating}
          className="cap cap-go"
        >
          {creating ? "Creating…" : cfg.createLabel}
        </button>
      </div>

      {error && <p className="text-bad">{error}</p>}
      {!rows && !error && <p className="text-mute">Loading…</p>}

      {rows && (
        <div className="list">
          {rows.map((row, i) => (
            <div key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
              {cfg.reorderable && (
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="px-1 text-xs text-mute hover:text-ink disabled:opacity-25"
                    aria-label="Move up"
                  >
                    ▲
                  </button>
                  <button
                    onClick={() => move(i, 1)}
                    disabled={i === rows.length - 1}
                    className="px-1 text-xs text-mute hover:text-ink disabled:opacity-25"
                    aria-label="Move down"
                  >
                    ▼
                  </button>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <Link
                  href={`${cfg.adminPath}/${row.id}`}
                  className="font-semibold hover:underline underline-offset-4"
                >
                  {row[cfg.titleField]}
                </Link>
                <p className="truncate text-xs text-mute">
                  {cfg.metaFields.map((k) => String(row[k] || "")).filter(Boolean).join(" · ")}
                  {collection === "testimonials" && EXAMPLE_QUOTES.some((x) => row.role?.includes(x)) && " · Example, never shown"}
                </p>
              </div>
              <button
                onClick={() => togglePublished(row)}
                className={`cap ${row.published ? "is-on" : ""}`}
                aria-pressed={!!row.published}
              >
                {row.published ? "Published" : "Draft"}
              </button>
              {cfg.viewPath && (
                <a
                  href={cfg.viewPath(row)}
                  target="_blank"
                  className="cap"
                >
                  View
                </a>
              )}
              <Link
                href={`${cfg.adminPath}/${row.id}`}
                className="cap"
              >
                Edit
              </Link>
              <button
                onClick={() => remove(row)}
                className="cap cap-bad"
              >
                Delete
              </button>
            </div>
          ))}
          {rows.length === 0 && (
            <p className="px-4 py-10 text-center text-mute">
              Nothing here yet. Create the first one.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
