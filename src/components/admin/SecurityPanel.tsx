"use client";

import { useState } from "react";

/* A new 160-bit key, made in this browser and shown here only. */
function newKey(): string {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => letters[b & 31]).join("");
}

export default function SecurityPanel({ twoStep, host }: { twoStep: boolean; host: string }) {
  const [key, setKey] = useState("");
  return (
    <div>
      <h1 className="disp text-3xl font-extrabold">Security and backup</h1>

      <section className="mt-8 panel p-6">
        <h2 className="disp text-lg font-bold">Two-step sign-in is {twoStep ? "on" : "off"}</h2>
        <p className="mt-2 max-w-xl text-mute">
          {twoStep
            ? "Signing in needs the password and a code from your authenticator app. To turn it off, or if the phone is lost, delete ADMIN_TOTP_SECRET in Vercel under Settings, Environment Variables, then redeploy."
            : "With this on, somebody who finds out the password still can’t sign in without your phone."}
        </p>
        {!twoStep && !key && (
          <button onClick={() => setKey(newKey())} className="cap cap-go mt-5">
            Set it up
          </button>
        )}
        {key && (
          <ol className="mt-5 grid max-w-xl list-decimal gap-4 pl-5">
            <li>
              In an authenticator app, add an account by typing in this key. Choose “time based”.
              <code className="mt-2 block rounded-xl bg-sink p-4 font-semibold break-words">{key.match(/.{4}/g)!.join(" ")}</code>
              <a className="mt-2 inline-block underline" href={`otpauth://totp/R208%20Admin?secret=${key}&issuer=${encodeURIComponent(host)}`}>
                On this phone? Add it to the app directly
              </a>
            </li>
            <li>
              In Vercel, open Settings, then Environment Variables. Add <b>ADMIN_TOTP_SECRET</b> with the same key, for Production only.
            </li>
            <li>Redeploy the site. The next sign-in will ask for a code.</li>
            <li>Keep the key somewhere safe. This page won’t show it again.</li>
          </ol>
        )}
      </section>

      <section className="mt-8 panel p-6">
        <h2 className="disp text-lg font-bold">Backup</h2>
        <p className="mt-2 max-w-xl text-mute">
          One file with every project, service, testimonial, journal post, message and uploaded picture. It holds the names and email addresses of people who
          wrote to you, so keep it private.
        </p>
        <a href="/api/admin/backup" download className="cap mt-5">
          Download a backup
        </a>
      </section>
    </div>
  );
}
