"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/admin-api";

type Enquiry = {
  id: number;
  name: string;
  email: string;
  company: string;
  service: string;
  budget: string;
  message: string;
  read: boolean;
  createdAt: string;
};

function fmt(d: string): string {
  // In the time zone of whoever is reading.
  return new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EnquiryList() {
  const [rows, setRows] = useState<Enquiry[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  const [more, setMore] = useState(false);
  const [unread, setUnread] = useState(0);
  const [busy, setBusy] = useState(false);

  /* Without a number: the newest messages. With one: the messages below it. */
  const load = useCallback(async (before?: number) => {
    setBusy(true);
    const res = await api<{ rows: Enquiry[]; more: boolean; unread: number }>("/api/admin/enquiries" + (before ? `?before=${before}` : ""));
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setError("");
    setRows((old) => (before && old ? [...old, ...res.data.rows.filter((r) => !old.some((o) => o.id === r.id))] : res.data.rows));
    setMore(res.data.more);
    setUnread(res.data.unread);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setRead(row: Enquiry, read: boolean) {
    const put = (v: boolean) => setRows((rs) => rs && rs.map((r) => (r.id === row.id ? { ...r, read: v } : r)));
    put(read);
    setUnread((n) => Math.max(0, n + (read ? -1 : 1)));
    const res = await api(`/api/admin/enquiries/${row.id}`, "PATCH", { read });
    if (res.ok) return;
    put(!read);
    setUnread((n) => Math.max(0, n + (read ? 1 : -1)));
    setError(res.error);
  }

  function toggle(row: Enquiry) {
    const opening = open !== row.id;
    setOpen(opening ? row.id : null);
    if (opening && !row.read) setRead(row, true);
  }

  async function remove(row: Enquiry) {
    if (!confirm(`Delete the enquiry from ${row.name}? This cannot be undone.`)) return;
    const res = await api(`/api/admin/enquiries/${row.id}`, "DELETE");
    if (!res.ok) return setError(res.error);
    setRows((rs) => rs && rs.filter((r) => r.id !== row.id));
    if (!row.read) setUnread((n) => Math.max(0, n - 1));
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="disp text-3xl font-extrabold">Enquiries</h1>
        <p className="mt-2 max-w-xl text-sm text-mute">
          Messages sent through the contact forms on the website.{" "}
          {rows && (unread ? `${unread} unread.` : "You have read them all.")}
        </p>
      </div>

      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}
      {!rows && !error && <p className="text-mute">Loading…</p>}

      {rows && (
        <div className="list">
          {rows.map((row) => (
            <div key={row.id} className="row">
              <div className="flex items-center gap-4 px-4 py-3">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${row.read ? "bg-transparent" : "bg-coral"}`}
                  aria-label={row.read ? "Read" : "Unread"}
                />
                <button onClick={() => toggle(row)} className="min-w-0 flex-1 text-left">
                  <span className={`block ${row.read ? "" : "font-semibold"} hover:underline underline-offset-4`}>
                    {row.name}
                    {row.company && <span className="text-mute"> · {row.company}</span>}
                  </span>
                  <span className="block truncate text-xs text-mute">
                    {fmt(row.createdAt)} · {[row.service, row.budget].filter(Boolean).join(" · ")}
                  </span>
                </button>
                <a
                  href={`mailto:${row.email}`}
                  className="cap"
                >
                  Reply
                </a>
                <button
                  onClick={() => setRead(row, !row.read)}
                  className="cap"
                >
                  {row.read ? "Mark unread" : "Mark read"}
                </button>
                <button
                  onClick={() => remove(row)}
                  className="cap cap-bad"
                >
                  Delete
                </button>
              </div>
              {open === row.id && (
                <div className="border-t-2 border-line px-10 py-5 text-base">
                  <p className="mb-3 text-mute">{row.email}</p>
                  <p className="whitespace-pre-wrap leading-relaxed">{row.message}</p>
                </div>
              )}
            </div>
          ))}
          {rows.length === 0 && (
            <p className="px-4 py-10 text-center text-mute">
              No enquiries yet. They&apos;ll appear here when someone uses the contact form.
            </p>
          )}
        </div>
      )}
      {more && rows && (
        <button onClick={() => load(rows[rows.length - 1].id)} disabled={busy} className="cap mt-8">
          {busy ? "Loading…" : "Show older messages"}
        </button>
      )}
    </div>
  );
}
