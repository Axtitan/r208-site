"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Row = {
  id: number;
  slug: string;
  name: string;
  catLabel: string;
  year: string;
  heroImageUrl: string;
  featured: boolean;
  published: boolean;
  sortOrder: number;
};

export default function ProjectList() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/projects");
    if (res.ok) setRows(await res.json());
    else setError("Failed to load projects.");
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createProject() {
    setCreating(true);
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled project" }),
    });
    setCreating(false);
    if (res.ok) {
      const row = await res.json();
      window.location.href = `/admin/projects/${row.id}`;
    }
  }

  async function move(idx: number, dir: -1 | 1) {
    if (!rows) return;
    const next = [...rows];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setRows(next);
    await fetch("/api/admin/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: next.map((r) => r.id) }),
    });
  }

  async function toggle(row: Row, field: "published" | "featured") {
    const res = await fetch(`/api/admin/projects/${row.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !row[field] }),
    });
    if (res.ok) load();
  }

  async function remove(row: Row) {
    if (!confirm(`Delete "${row.name}"? This also deletes its uploaded images and files.`)) return;
    await fetch(`/api/admin/projects/${row.id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="disp text-3xl font-extrabold">Projects</h1>
          <p className="mt-2 max-w-xl text-sm text-mute">
            The home page shows up to six projects, featured ones first. The order here is the order
            on the website.
          </p>
        </div>
        <button
          onClick={createProject}
          disabled={creating}
          className="cap cap-go"
        >
          {creating ? "Creating…" : "+ New project"}
        </button>
      </div>

      {error && <p className="text-bad">{error}</p>}
      {!rows && !error && <p className="text-mute">Loading…</p>}

      {rows && (
        <div className="list">
          {rows.map((row, i) => (
            <div key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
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
              {row.heroImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={row.heroImageUrl}
                  alt=""
                  className="h-12 w-20 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="h-12 w-20 shrink-0 rounded-lg bg-sink" />
              )}
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/projects/${row.id}`}
                  className="font-semibold hover:underline underline-offset-4"
                >
                  {row.name}
                </Link>
                <p className="truncate text-xs text-mute">
                  /project-{row.slug}.html · {row.catLabel || "no category"} · {row.year}
                </p>
              </div>
              <button
                onClick={() => toggle(row, "featured")}
                className={`cap ${row.featured ? "is-on" : ""}`}
                aria-pressed={row.featured}
                title="Featured projects come first on the home page"
              >
                {row.featured ? "Featured" : "Not featured"}
              </button>
              <button
                onClick={() => toggle(row, "published")}
                className={`cap ${row.published ? "is-on" : ""}`}
                aria-pressed={!!row.published}
              >
                {row.published ? "Published" : "Draft"}
              </button>
              <a
                href={`/project-${row.slug}.html`}
                target="_blank"
                className="cap"
              >
                View
              </a>
              <Link
                href={`/admin/projects/${row.id}`}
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
              No projects yet. Create the first one.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
