// Automatic checks for free listing submissions. A submission that passes every check is
// approved on its own; anything else waits in the admin queue with the reasons shown.
// The checks are deliberately strict: a real business with its own website and a matching
// email address passes, everything unclear goes to a human.

import http from 'http';
import https from 'https';
import dns from 'dns';
import net from 'net';
import { US_STATES } from './src/lib/locations';
import { findClaimWords } from './src/lib/claimWords';

export const CATEGORIES = [
  'Estate Cleanouts',
  'Senior Move Management',
  'Junk Removal & Hauling',
  'Liquidation & Estate Sales',
  'Content Appraisal & Downsizing',
];

export interface SubmissionInput {
  id?: string;
  name: string;
  category: string;
  city: string;
  state: string;
  phone: string;
  website: string;
  email: string;
  description: string;
  services: string[];
}

export interface ExistingBusiness {
  id: string;
  name: string;
  city: string;
  state: string;
  website: string | null;
}

export interface CheckResult {
  passed: boolean;
  // One plain sentence per failed check, shown to the admin.
  problems: string[];
}

export function domainOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const withProtocol = value.includes('://') ? value : `https://${value}`;
    return new URL(withProtocol).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

// Email at the business's own domain (info@acme.com for acme.com, or a subdomain of it).
export function emailMatchesWebsite(email: string, website: string): boolean {
  const site = domainOf(website);
  const mail = (email.split('@')[1] || '').toLowerCase().trim();
  if (!site || !mail) return false;
  return mail === site || mail.endsWith(`.${site}`) || site.endsWith(`.${mail}`);
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(llc|inc|co|corp|company|ltd)\b\.?/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// ---- Website check (safe fetch) ----

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith('::ffff:')) return isPrivateIp(v6.slice(7));
  return v6 === '::' || v6 === '::1' || v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80');
}

// DNS lookup that refuses private/internal addresses, so a submitted "website" can't make
// the server call something on its own network.
// Newer Node versions ask for every address at once (options.all), older ones for one.
const publicOnlyLookup: any = (hostname: string, options: any, callback: any) => {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  dns.lookup(hostname, { ...options, all: true }, (err, addresses: any) => {
    if (err) return callback(err);
    const list = (addresses as { address: string; family: number }[]) || [];
    if (list.length === 0 || list.some((a) => isPrivateIp(a.address))) return callback(new Error('private address'));
    if (options.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

// True when the site answers with a normal page or a redirect within 8 seconds.
export function websiteResponds(url: string, timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return resolve(false);
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return resolve(false);
    if (net.isIP(parsed.hostname) || parsed.port) return resolve(false);
    const lib = parsed.protocol === 'https:' ? https : http;
    const req = lib.request(
      parsed,
      {
        method: 'GET',
        lookup: publicOnlyLookup,
        timeout: timeoutMs,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ClearAnEstate listing check)' },
      },
      (res) => {
        const code = res.statusCode || 0;
        res.destroy();
        // 403/405 often means a bot filter on a real site, so it still counts as "up".
        resolve((code >= 200 && code < 400) || code === 403 || code === 405);
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', () => resolve(false));
    req.end();
  });
}

// ---- All checks ----

export async function checkSubmission(
  sub: SubmissionInput,
  existing: ExistingBusiness[],
  siteCheck: (url: string) => Promise<boolean> = websiteResponds
): Promise<CheckResult> {
  const problems: string[] = [];

  if (!CATEGORIES.includes(sub.category)) problems.push(`Category "${sub.category}" isn't one of the five.`);
  if (!US_STATES[(sub.state || '').toUpperCase()]) problems.push(`State "${sub.state}" isn't a US state code.`);
  if (!sub.city?.trim()) problems.push('City is missing.');

  const website = (sub.website || '').trim();
  const hasWebsite = !!website && domainOf(website) !== 'example.com';
  if (!hasWebsite) {
    problems.push('No website, so ownership can’t be checked automatically.');
  } else if (!emailMatchesWebsite(sub.email || '', website)) {
    problems.push(`Email ${sub.email} isn't at the website's domain (${domainOf(website)}).`);
  }

  const digits = (sub.phone || '').replace(/\D/g, '');
  if (sub.phone && !(digits.length === 10 || (digits.length === 11 && digits.startsWith('1')))) {
    problems.push(`Phone "${sub.phone}" isn't a 10-digit US number.`);
  }

  const claims = findClaimWords([sub.name, sub.description, ...(sub.services || [])].join(' '));
  if (claims.length) problems.push(`Contains claims we can't check: ${claims.map((w) => `"${w}"`).join(', ')}.`);

  if (/https?:\/\/|www\./i.test(sub.description || '')) problems.push('Description contains a link.');
  if ((sub.description || '').length > 1500) problems.push('Description is very long (over 1,500 characters).');

  const name = normalizeName(sub.name || '');
  const site = hasWebsite ? domainOf(website) : null;
  const dupe = existing.find(
    (e) =>
      e.id !== sub.id &&
      ((site && domainOf(e.website) === site) ||
        (normalizeName(e.name) === name && e.city.toLowerCase() === sub.city.toLowerCase() && e.state === sub.state.toUpperCase()))
  );
  if (dupe) problems.push(`Looks like a duplicate of "${dupe.name}" (${dupe.city}, ${dupe.state}).`);

  // Only spend time fetching the site when everything else already passed.
  if (problems.length === 0 && hasWebsite && !(await siteCheck(website))) {
    problems.push(`Website ${website} didn't load.`);
  }

  return { passed: problems.length === 0, problems };
}
