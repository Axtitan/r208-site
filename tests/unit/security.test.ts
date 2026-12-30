import assert from "node:assert/strict";
import { test } from "node:test";
import { idList, rowId } from "../../src/lib/ids.ts";
import { clean } from "../../src/lib/text.ts";
import { codeAt, fromBase32, matchCode, totpKey } from "../../src/lib/totp.ts";
import { checkUpload, safeFilename, sniffType } from "../../src/lib/uploads.ts";
import { esc, isPreviewUrl, isSafeUrl, markdown } from "../../src/site/site.ts";

test("two-step codes match the published examples (RFC 6238)", () => {
  const key = Buffer.from("12345678901234567890");
  for (const [seconds, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [2000000000, "279037"]] as const)
    assert.equal(codeAt(key, Math.floor(seconds / 30)), code);
  assert.deepEqual(fromBase32("GEZD GNBV-GY3TQOJQGEZDGNBVGY3TQOJQ"), key);
  assert.equal(fromBase32("not base32!"), null);
});

test("a two-step code works a little early or late, and no longer than that", () => {
  const key = Buffer.from("12345678901234567890"), now = 1_800_000_015_000, step = Math.floor(now / 30_000);
  for (const d of [-1, 0, 1]) assert.equal(matchCode(key, codeAt(key, step + d), now), step + d);
  for (const d of [-2, 2]) assert.equal(matchCode(key, codeAt(key, step + d), now), 0);
  for (const bad of ["", "12345", "1234567", "abcdef", "١٢٣٤٥٦"]) assert.equal(matchCode(key, bad, now), 0);
});

test("a two-step key that can't be used locks the door instead of opening it", () => {
  const set = (v?: string) => (v === undefined ? delete process.env.ADMIN_TOTP_SECRET : (process.env.ADMIN_TOTP_SECRET = v));
  set(); assert.equal(totpKey().state, "off");
  set("short"); assert.equal(totpKey().state, "broken");
  set("0189"); assert.equal(totpKey().state, "broken");
  set("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"); assert.equal(totpKey().state, "on");
  set();
});

test("names in any language are kept as they are", () => {
  for (const name of ["Adébáyọ̀ Ọláwálé", "Ngọc Ánh", "José Ñandú", "李小龍", "محمد علي", "Zoë 👩🏽‍💻"]) assert.equal(clean(name, 120), name.normalize("NFC"));
  assert.equal(clean("e\u0301", 10), "é");
});

test("text is cut and cleaned without breaking characters", () => {
  assert.equal(clean("👍".repeat(10), 3), "👍👍👍");
  assert.equal(clean("a\ud83d", 10), "a\ufffd");
  assert.equal(clean("Bob\r\nBcc: someone", 50), "Bob Bcc: someone");
  assert.equal(clean("one\r\ntwo", 50, true), "one\ntwo");
  assert.equal(clean("abc\u202egnp.exe", 50), "abc gnp.exe");
  assert.equal(clean({ toString: () => "x" }, 5), "");
});

test("only plain whole numbers count as a row", () => {
  assert.equal(rowId("12"), 12);
  for (const bad of ["0", "-1", "1.5", "1e3", "abc", "", "1 or 1=1", "0x10", "99999999999", " 1"]) assert.equal(rowId(bad), 0, bad);
  assert.deepEqual(idList([3, 1, 2]), [3, 1, 2]);
  for (const bad of [null, "1,2", [1, 1], [1, "2"], [0], [1.5], Array(501).fill(1)]) assert.equal(idList(bad), null);
});

test("uploads are judged by what is in them, not by their name", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  assert.equal(sniffType(png), "image/png");
  assert.ok("mimeType" in checkUpload(png, "image"));
  for (const bad of ["<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>", "<!doctype html><script>1</script>", "MZ", ""])
    for (const kind of ["image", "hero", "file"] as const) assert.ok("error" in checkUpload(Buffer.from(bad), kind));
  assert.ok("error" in checkUpload(Buffer.from("%PDF-1.7"), "image"));
  assert.ok("mimeType" in checkUpload(Buffer.from("%PDF-1.7"), "file"));
  assert.equal(safeFilename('a"\r\nSet-Cookie: x/../é.png'), "aSet-Cookie: x.._.png");
});

test("addresses that could run something are refused", () => {
  for (const ok of ["", "/journal/x", "https://a.com/b"]) assert.ok(isSafeUrl(ok), ok);
  for (const bad of ["javascript:alert(1)", " JaVaScRiPt:x", "data:text/html,x", "//evil.com", "/\\evil.com", "vbscript:x", "mailto:a@b.c"]) assert.ok(!isSafeUrl(bad), bad);
  assert.ok(isSafeUrl("mailto:a@b.c", { allowMailto: true }));
  assert.ok(isPreviewUrl("/previews/blood-donor/index.html"));
  for (const bad of ["/previews/../admin", "https://a.com/previews/x/", "/previews/a/../../api"]) assert.ok(!isPreviewUrl(bad), bad);
});

test("a journal post can't bring its own HTML", () => {
  const out = markdown('# Hi\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1)) **b** <img src=x onerror=alert(1)>\n\n[ok](https://a.com)');
  assert.doesNotMatch(out, /<script|<img|href="javascript/i);
  assert.match(out, /href="https:\/\/a\.com"/);
  assert.equal(esc(`<a href="x">'&`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
});
