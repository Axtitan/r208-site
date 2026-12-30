"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/admin-api";
import { COLLECTIONS, type FieldConfig } from "@/lib/collection-config";
import { OLD_NAMES, SERVICES, UNEDITED } from "@/site/content";

type Row = Record<string, any>;

const inputCls =
  "field w-full";
const labelCls = "mb-1.5 block text-sm font-semibold";
const btnGhost =
  "cap";

/* A service that was never edited still holds the words the database was created with. Show what the website shows. */
function onSite(row: Row): Row {
  const s = SERVICES.find((x) => x.slug === row.slug);
  if (!s) return {};
  return { ...(UNEDITED.includes(row.lede) ? { lede: s.lede } : {}), ...(OLD_NAMES.includes(row.name) ? { name: s.name } : {}) };
}

function toDateInput(v: any): string {
  if (!v) return "";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function CollectionEditor({
  collection,
  id,
}: {
  collection: string;
  id: string;
}) {
  const cfg = COLLECTIONS[collection];
  const [row, setRow] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const load = useCallback(async () => {
    const res = await api(`${cfg.apiPath}/${id}`);
    if (!res.ok) return setError(res.status === 404 ? "This one no longer exists." : res.error);
    const row = res.data;
    if (collection === "services") Object.assign(row, onSite(row));
    setRow(row);
  }, [cfg, id, collection]);

  useEffect(() => {
    load();
  }, [load]);

  function patch(update: Row) {
    setRow((prev) => (prev ? { ...prev, ...update } : prev));
  }

  async function save() {
    if (!row) return;
    setSaving(true);
    setError("");
    // The date box holds this computer's own time; the site keeps UTC.
    const body = { ...row };
    for (const f of cfg.fields) if (f.type === "datetime" && body[f.key]) body[f.key] = new Date(body[f.key]).toISOString();
    const res = await api(`${cfg.apiPath}/${row.id}`, "PUT", body);
    setSaving(false);
    if (res.ok) {
      setRow(res.data);
      setSavedAt(Date.now());
      setTimeout(() => setSavedAt(null), 2500);
    } else setError(res.error);
  }

  async function remove() {
    if (!row) return;
    if (!confirm(`Delete "${row[cfg.titleField]}"? This cannot be undone.`)) return;
    const res = await api(`${cfg.apiPath}/${row.id}`, "DELETE");
    if (res.ok) window.location.assign(cfg.adminPath);
    else setError(res.error);
  }

  if (error && !row) {
    return (
      <div>
        <p className="mb-4 text-bad">{error}</p>
        <Link href={cfg.adminPath} className={btnGhost}>
          ← Back to {cfg.title.toLowerCase()}
        </Link>
      </div>
    );
  }
  if (!row) return <p className="text-mute">Loading…</p>;

  function renderField(f: FieldConfig) {
    const v = row![f.key];
    if (f.type === "checkbox") {
      return (
        <label className="panel flex items-center justify-between px-5 py-4 text-base">
          <span>{f.label}</span>
          <input
            type="checkbox"
            checked={!!v}
            onChange={(e) => patch({ [f.key]: e.target.checked })}
          />
        </label>
      );
    }
    return (
      <div>
        <label className={labelCls}>{f.label}</label>
        {f.type === "textarea" ? (
          <textarea
            className={inputCls}
            rows={f.rows || 4}
            value={v || ""}
            placeholder={f.placeholder}
            onChange={(e) => patch({ [f.key]: e.target.value })}
          />
        ) : f.type === "select" ? (
          <select
            className={inputCls}
            value={v || ""}
            onChange={(e) => patch({ [f.key]: e.target.value })}
          >
            {(f.options || []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : f.type === "datetime" ? (
          <input
            type="datetime-local"
            className={inputCls}
            value={toDateInput(v)}
            onChange={(e) =>
              patch({ [f.key]: e.target.value ? new Date(e.target.value).toISOString() : null })
            }
          />
        ) : (
          <input
            className={inputCls}
            value={v || ""}
            placeholder={f.placeholder}
            onChange={(e) => patch({ [f.key]: e.target.value })}
          />
        )}
        {f.help && <p className="mt-1 text-xs text-mute">{f.help}</p>}
      </div>
    );
  }

  return (
    <div className="pb-24">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={cfg.adminPath}
            className="text-sm font-semibold text-mute hover:text-ink"
          >
            ← {cfg.title}
          </Link>
          <h1 className="mt-1 disp text-3xl font-extrabold">{row[cfg.titleField]}</h1>
        </div>
        <div className="flex items-center gap-3">
          {savedAt && <span className="text-sm text-good">Saved ✓</span>}
          {error && <span className="text-sm text-bad">{error}</span>}
          {cfg.viewPath && (
            <a href={cfg.viewPath(row)} target="_blank" className={btnGhost}>
              Preview
            </a>
          )}
          <button
            onClick={save}
            disabled={saving}
            className="cap cap-go"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      <div className="space-y-5">
        {cfg.fields.map((f) => (
          <div key={f.key}>{renderField(f)}</div>
        ))}
      </div>

      <div className="panel mt-10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-bad">Danger zone</p>
            <p className="text-xs text-mute">Deleting a {cfg.singular} is permanent.</p>
          </div>
          <button
            onClick={remove}
            className="cap cap-bad"
          >
            Delete this {cfg.singular}
          </button>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 border-t-2 border-line bg-ground p-3 pb-5 lg:hidden">
        <button
          onClick={save}
          disabled={saving}
          className="cap cap-go w-full"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
