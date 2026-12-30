import { SYMBOLS } from "@/site/marks";

/* The four keys of the R208 logo, drawn from the same shapes as on the site. */
export default function Logo({ height = 34 }: { height?: number }) {
  const keys = SYMBOLS.replace(/^<svg[^>]*>|<\/svg>$/g, "");
  const row = ["R", "2", "0", "8"].map((k, i) => `<use href="#k${k}" x="${i * 114}" width="100" height="110"/>`).join("");
  return (
    <svg viewBox="0 0 442 110" height={height} width={(height * 442) / 110} role="img" aria-label="R208" dangerouslySetInnerHTML={{ __html: keys + row }} />
  );
}
