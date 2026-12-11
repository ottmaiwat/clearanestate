// Words that claim something we can't check. The admin editor warns about them, and a
// submission that contains any of them is never approved automatically.
const CLAIM_WORDS =
  /\b(best|leading|premier|top[- ]rated|#1|number one|trusted|verified|certified|licensed|insured|bonded|guaranteed?|award[- ]winning)\b/gi;

export function findClaimWords(text: string): string[] {
  return Array.from(new Set((text.match(CLAIM_WORDS) || []).map((w) => w.toLowerCase())));
}
