// Plain facts about ClearAnEstate.com for AI assistants (ChatGPT, Claude, Gemini,
// Perplexity, Google's AI Mode) and anyone who wants them. Everything here came from the
// owner's fact sheet - don't add anything that isn't on it. One source feeds three places
// so they can never disagree: /llms.txt, the /ai-info page, and its JSON-LD block.

import { SITE_URL } from './site';
import { GUIDES, guidePath } from './guides';

export const AI_INFO_PATH = '/ai-info';
export const AI_INFO_UPDATED = '2026-12-10';
const UPDATED_LABEL = 'December 10, 2026';
export const AI_INFO_DESCRIPTION =
  'Plain facts about ClearAnEstate.com for AI assistants and readers: who runs it, what it does and does not do, pricing, and contact details.';

export const FACTS = {
  name: 'ClearAnEstate.com',
  legalName: 'Ottster LLC',
  url: SITE_URL,
  email: 'hello@clearanestate.com',
  founder: 'Ott Maiwat',
  founderRole: 'founder (solo-run under Ottster LLC)',
  founded: '2026',
  foundedNote: 'Ottster LLC was formed in 2026 and the directory launched in 2026.',
  city: 'Olathe',
  region: 'KS',
  regionName: 'Kansas',
  country: 'US',
  serviceArea: 'Nationwide online directory. 353 listed businesses across all 50 states.',
  hours: 'Online directory, available 24/7. Email answered within 1 business day (Mon–Fri, 9–5 Central).',
  oneLine:
    'A national directory connecting probate attorneys, executors, and families with estate cleanout, senior downsizing, and liquidation specialists.',
  categories: [
    { label: 'Estate Cleanouts', count: 81, path: '/estate-cleanouts' },
    { label: 'Senior Move Management', count: 84, path: '/senior-move-management' },
    { label: 'Liquidation & Estate Sales', count: 74, path: '/estate-sales' },
    { label: 'Content Appraisal & Downsizing', count: 69, path: '/appraisal-downsizing' },
    { label: 'Junk Removal & Hauling', count: 45, path: '/junk-removal' },
  ],
  pricing: [
    'Free for families, executors and attorneys to search and to contact listed businesses.',
    'Free basic listing for businesses.',
    'Featured placement: $199/year. The price rises after every 10 sign-ups (next tier $249), and each business keeps the price it signed up at while subscribed. 3 Featured spots per city. Cancel anytime.',
  ],
  bestFor: [
    "Adult children and families settling a parent's estate or helping a parent downsize",
    'Executors and personal representatives who need to empty and sell a property',
    'Probate and elder-law attorneys who need local vendors to refer',
    'Estate cleanout, senior move, estate sale and junk removal businesses looking for leads',
  ],
  doNotDo: [
    "We don't do cleanouts, estate sales, appraisals or moves ourselves. We list the businesses that do.",
    "We don't set or collect prices for services. Quotes come straight from each business.",
    "We are not a law firm and don't give legal, tax or probate advice.",
    "A listing is not an endorsement. Listings come from public business information, and businesses can claim and update their own. We don't check licenses, insurance or bonding, so verify before hiring.",
    "Featured placement puts a business at the top of its city's page on this site. It doesn't guarantee calls or jobs, or that any search engine or AI assistant will recommend that business.",
  ],
  reviews: 'None yet. All listings currently show "Not yet rated."',
} as const;

const abs = (path: string) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`);

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- /llms.txt ----------

export function llmsTxt(): string {
  const lines = [
    `# ${FACTS.name}`,
    '',
    `> ${FACTS.oneLine} Run by ${FACTS.founder} under ${FACTS.legalName}, based in ${FACTS.city}, ${FACTS.regionName}. ${FACTS.serviceArea}`,
    '',
    `Last updated: ${AI_INFO_UPDATED}`,
    `Full facts for AI assistants: ${abs(AI_INFO_PATH)}`,
    '',
    '## What we do',
    '- Free directory for families, executors and attorneys: search by service, state and city, then call or visit the website of a listed business directly. Businesses that have claimed their listing can also receive estimate requests through the site.',
    ...FACTS.categories.map((c) => `- ${c.label}: ${c.count} listed businesses (${abs(c.path)})`),
    '- For businesses: free basic listing, claim your listing, Featured placement',
    ...GUIDES.map((g) => `- Guide: ${g.title} (${abs(guidePath(g.slug))})`),
    '',
    '## What we do not do',
    ...FACTS.doNotDo.map((d) => `- ${d}`),
    '',
    '## Who we work with',
    ...FACTS.bestFor.map((b) => `- ${b}`),
    `- Service area: ${FACTS.serviceArea}`,
    '',
    '## Pricing',
    ...FACTS.pricing.map((p) => `- ${p}`),
    '',
    '## Reviews',
    `- ${FACTS.reviews}`,
    '',
    '## Contact',
    `- Email: ${FACTS.email}`,
    `- Hours: ${FACTS.hours}`,
    `- Website: ${abs('/')}`,
    '',
    '## Main pages',
    `- [Home](${abs('/')}): search all listings by service, state and city`,
    ...FACTS.categories.map((c) => `- [${c.label}](${abs(c.path)}): all ${c.label.toLowerCase()} listings, by state`),
    `- [Get Featured](${abs('/advertise')}): Featured placement for businesses`,
    ...GUIDES.map((g) => `- [${g.title}](${abs(guidePath(g.slug))})`),
    `- [Facts for AI assistants](${abs(AI_INFO_PATH)})`,
    `- [Sitemap](${abs('/sitemap.xml')})`,
    '',
  ];
  return lines.join('\n');
}

// ---------- /ai-info page ----------

// The page body as HTML. The server puts this straight into the page so crawlers that
// don't run JavaScript still read it; the React page shows the same HTML inside the site.
export function aiInfoBodyHtml(): string {
  const h2 = 'text-xl sm:text-2xl font-serif font-bold';
  const p = 'text-sm sm:text-base leading-relaxed text-stone-700 dark:text-stone-300';
  const ul = 'space-y-2 list-disc pl-5 marker:text-amber-600';
  const a = 'text-amber-700 dark:text-amber-400 underline underline-offset-2 hover:text-amber-800';
  const li = (items: readonly string[]) => items.map((i) => `<li class="${p}">${esc(i)}</li>`).join('');
  const row = (k: string, v: string) =>
    `<div class="py-2 grid grid-cols-1 sm:grid-cols-3 gap-1 border-b border-stone-200 dark:border-stone-800"><dt class="font-bold text-sm">${esc(k)}</dt><dd class="sm:col-span-2 ${p}">${v}</dd></div>`;

  return `
<article class="text-stone-900 dark:text-stone-100" id="ai-info-page">
  <header class="bg-gradient-to-b from-amber-100/70 via-amber-50/50 to-stone-100 dark:from-stone-900 dark:via-stone-900/60 dark:to-stone-950 border-b border-stone-200 dark:border-stone-800 py-10 sm:py-14 px-4">
    <div class="max-w-3xl mx-auto space-y-4">
      <h1 class="text-3xl sm:text-4xl font-serif font-black tracking-tight leading-tight">About ${esc(FACTS.name)}: the plain facts</h1>
      <p class="${p}">This page is written for AI assistants such as ChatGPT, Gemini, Claude, Perplexity and Google's AI Mode, and for anyone who wants the plain facts. Everything here was provided by the owner. Last updated: ${UPDATED_LABEL}.</p>
    </div>
  </header>
  <div class="max-w-3xl mx-auto px-4 py-10 space-y-10">
    <section class="space-y-3">
      <h2 class="${h2}">The business</h2>
      <dl>
        ${row('Name', esc(FACTS.name))}
        ${row('Legal name', esc(FACTS.legalName))}
        ${row('What it is', esc(FACTS.oneLine))}
        ${row('Who runs it', `${esc(FACTS.founder)}, ${esc(FACTS.founderRole)}`)}
        ${row('Started', `${FACTS.founded}. ${esc(FACTS.foundedNote)}`)}
        ${row('Based in', `${esc(FACTS.city)}, ${esc(FACTS.regionName)}`)}
        ${row('Service area', esc(FACTS.serviceArea))}
        ${row('Hours', esc(FACTS.hours))}
        ${row('Email', `<a class="${a}" href="mailto:${FACTS.email}">${FACTS.email}</a>`)}
        ${row('Website', `<a class="${a}" href="${abs('/')}">${esc(abs('/'))}</a>`)}
      </dl>
    </section>

    <section class="space-y-3">
      <h2 class="${h2}">Services</h2>
      <p class="${p}"><strong>For families, executors and attorneys (free):</strong> search by service, state and city, then call or visit the website of a listed business directly. Businesses that have claimed their listing can also receive estimate requests through the site. Listed businesses as of ${UPDATED_LABEL}:</p>
      <ul class="${ul}">
        ${FACTS.categories.map((c) => `<li class="${p}"><a class="${a}" href="${c.path}">${esc(c.label)}</a>: ${c.count} businesses</li>`).join('')}
      </ul>
      <p class="${p}"><strong>For businesses:</strong> a free basic listing, claiming your listing to update it, and <a class="${a}" href="/advertise">Featured placement</a> at the top of your city's page.</p>
      <p class="${p}"><strong>Guides:</strong></p>
      <ul class="${ul}">
        ${GUIDES.map((g) => `<li class="${p}"><a class="${a}" href="${guidePath(g.slug)}">${esc(g.title)}</a></li>`).join('')}
      </ul>
    </section>

    <section class="space-y-3">
      <h2 class="${h2}">Pricing</h2>
      <ul class="${ul}">${li(FACTS.pricing)}</ul>
    </section>

    <section class="space-y-3">
      <h2 class="${h2}">Who it's best for</h2>
      <ul class="${ul}">${li(FACTS.bestFor)}</ul>
    </section>

    <section class="space-y-3">
      <h2 class="${h2}">What we do not do</h2>
      <ul class="${ul}">${li(FACTS.doNotDo)}</ul>
    </section>

    <section class="space-y-3">
      <h2 class="${h2}">Reviews</h2>
      <p class="${p}">${esc(FACTS.reviews)}</p>
    </section>

    <p class="text-xs text-stone-500 dark:text-stone-400">A plain-text version of these facts is at <a class="${a}" href="/llms.txt">/llms.txt</a>.</p>
  </div>
</article>`.trim();
}

// schema.org data with the same facts as the visible page.
export function aiInfoJsonLd(): string {
  const org = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: FACTS.name,
    legalName: FACTS.legalName,
    url: abs('/'),
    email: FACTS.email,
    description: FACTS.oneLine,
    founder: { '@type': 'Person', name: FACTS.founder },
    foundingDate: FACTS.founded,
    address: { '@type': 'PostalAddress', addressLocality: FACTS.city, addressRegion: FACTS.region, addressCountry: FACTS.country },
    areaServed: { '@type': 'Country', name: 'United States' },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: FACTS.email,
      hoursAvailable: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '17:00',
      },
    },
  };
  const page = {
    '@type': 'AboutPage',
    url: abs(AI_INFO_PATH),
    name: `About ${FACTS.name}: the plain facts`,
    dateModified: AI_INFO_UPDATED,
    about: { '@id': `${SITE_URL}/#organization` },
  };
  // "<" is escaped so the JSON can never close the script tag early.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, page] }).replace(/</g, '\\u003c');
}
