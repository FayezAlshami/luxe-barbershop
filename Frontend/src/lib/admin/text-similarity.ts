/** Lightweight, dependency-free heuristics to flag "this looks untranslated". */

export function normalizeForCompare(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function bigrams(s: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
  return out;
}

/** Dice's coefficient over character bigrams — cheap, no dependencies, good enough
 *  to catch near-duplicate text (e.g. source text pasted into another locale). */
export function similarityRatio(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;
  const a2 = bigrams(a);
  const b2 = bigrams(b);
  if (!a2.length || !b2.length) return a === b ? 1 : 0;
  const bCounts = new Map<string, number>();
  for (const bg of b2) bCounts.set(bg, (bCounts.get(bg) ?? 0) + 1);
  let matches = 0;
  for (const bg of a2) {
    const count = bCounts.get(bg) ?? 0;
    if (count > 0) {
      matches++;
      bCounts.set(bg, count - 1);
    }
  }
  return (2 * matches) / (a2.length + b2.length);
}

const SUSPICIOUS_THRESHOLD = 0.8;

/** True when `value` looks like it was never translated from `sourceValue`
 *  (empty, or an exact/near-exact copy of the source-language text). */
export function looksUntranslated(value: string, sourceValue: string): boolean {
  const cur = normalizeForCompare(value ?? "");
  const ref = normalizeForCompare(sourceValue ?? "");
  if (!ref) return false;
  if (!cur) return true;
  return similarityRatio(cur, ref) >= SUSPICIOUS_THRESHOLD;
}
