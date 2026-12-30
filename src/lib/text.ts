/* Text typed by a visitor, made safe to keep: accents and emoji stay exactly as written (one form for each, NFC), control
   characters that only confuse emails and logs go, and the limit never cuts a character in half. */
export function clean(v: unknown, max: number, lines = false): string {
  if (typeof v !== "string") return "";
  const t = v
    .slice(0, max * 4)
    .toWellFormed()
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(lines ? /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g : /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ")
    .trim();
  return Array.from(t).slice(0, max).join("").trim();
}
