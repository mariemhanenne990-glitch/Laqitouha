/** Mirrors public.normalize_name() in supabase.sql. */
export function normalizeName(t: string): string {
  const from = "أإآٱىةؤئéèêëàâäîïôöûüç";
  const to = "اااايهويeeeeaaaiioouuc";
  let s = (t || "").toLowerCase();
  s = Array.from(s)
    .map((c) => {
      const i = from.indexOf(c);
      return i >= 0 ? to[i] : c;
    })
    .join("");
  return s.replace(/[ً-ْـ]/g, "").replace(/\s+/g, " ").trim();
}

function trigrams(s: string): Set<string> {
  const out = new Set<string>();
  for (const w of s.split(" ").filter(Boolean)) {
    const p = `  ${w} `;
    for (let i = 0; i < p.length - 2; i++) out.add(p.slice(i, i + 3));
  }
  return out;
}

/** Approximation of pg_trgm similarity / word_similarity, used in demo mode. */
export function nameScore(a: string, b: string): number {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  const A = trigrams(na);
  const B = trigrams(nb);
  let inter = 0;
  A.forEach((g) => B.has(g) && inter++);
  const sim = inter / (A.size + B.size - inter || 1);
  const ta = new Set(na.split(" "));
  const tb = nb.split(" ");
  const shared = tb.filter((w) => ta.has(w)).length;
  const tokens = shared / Math.max(ta.size, tb.length);
  return Math.max(sim, tokens);
}

const COMPOUND_PREFIXES = new Set(["عبد", "abd", "abdel", "abdou", "abdoul", "abdul"]);

/** Public first name: "عبد الرحمن ولد محمود" → "عبد الرحمن", "محمد ولد أحمد" → "محمد". Mirrors public.first_name_of(). */
export function firstNameOf(full: string): string {
  const parts = full.trim().split(/\s+/);
  if (parts.length > 1 && COMPOUND_PREFIXES.has(parts[0].toLowerCase())) return `${parts[0]} ${parts[1]}`;
  return parts[0] ?? "";
}
