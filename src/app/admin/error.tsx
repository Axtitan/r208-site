"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert">
      <h1 className="disp text-3xl font-extrabold">This page stopped working</h1>
      <p className="mt-3 max-w-xl text-mute">
        What you saved before is safe. Try again, and if it keeps happening, check the status page.
        {error.digest && ` Error ${error.digest}.`}
      </p>
      <div className="mt-6 flex gap-3">
        <button onClick={reset} className="cap cap-go">
          Try again
        </button>
        <Link href="/status" className="cap" prefetch={false}>
          Status
        </Link>
      </div>
    </div>
  );
}
