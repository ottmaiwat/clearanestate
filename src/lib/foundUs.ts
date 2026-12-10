// "How did you find us?" on every form, so we can tell whether AI assistants (ChatGPT,
// Claude, Gemini, Perplexity) are sending people to the site. Both answers are optional.
// Shared by the forms and the server, which only accepts answers from this list.

export const FOUND_US_AI = 'An AI like ChatGPT or Claude';

export const FOUND_US_OPTIONS = [
  'Google',
  'A friend or referral',
  'Social media',
  FOUND_US_AI,
  'Other',
] as const;

const MAX_DETAIL = 500;

// Returns clean values for saving: an unknown answer is dropped, and the "what did you
// type" detail is only kept when the AI option was picked.
export function cleanFoundUs(foundUs: unknown, detail: unknown): { foundUs: string | null; foundUsDetail: string | null } {
  const answer = typeof foundUs === 'string' && (FOUND_US_OPTIONS as readonly string[]).includes(foundUs) ? foundUs : null;
  const text = answer === FOUND_US_AI && typeof detail === 'string' ? detail.trim().slice(0, MAX_DETAIL) : '';
  return { foundUs: answer, foundUsDetail: text || null };
}

// One line for the admin notification email.
export function foundUsLine(foundUs: string | null, detail: string | null): string {
  if (!foundUs) return 'How they found us: (not answered)';
  return `How they found us: ${foundUs}${detail ? ` (they typed: "${detail}")` : ''}`;
}
