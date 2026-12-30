/* The number at the end of an API address. Anything that isn't a plain positive whole number becomes 0, which no row has,
   so a made-up address gets "Not found" and never reaches the database as an error. */
export function rowId(id: string): number {
  return /^[1-9]\d{0,8}$/.test(id) ? Number(id) : 0;
}

/* The list sent when rows are dragged into a new order. */
export function idList(v: unknown): number[] | null {
  return Array.isArray(v) && v.length <= 500 && v.every((n) => Number.isInteger(n) && n > 0 && n < 1e9) && new Set(v).size === v.length ? v : null;
}
