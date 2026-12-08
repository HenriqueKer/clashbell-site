#!/usr/bin/env node
// Static SEO pages from the public 35-day index (Supabase Storage clashbell/index.json):
//   /recent-trademark-filings/                      hub with counts per Nice class
//   /recent-trademark-filings/class-<n>-<slug>/      latest filings in one class (noindex when thin)
//   /trademark-watch/<audience>/                     evergreen landing pages + live filings in their classes
//   /trademarks-with/<word>/                         recent filings whose mark uses one word (words with >= WORD_MIN filings)
// plus sitemap.xml and robots.txt. Usage:
//   node _build/build-pages.mjs --data <file|url> --out _site
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIENCES } from './audiences.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..');
const ORIGIN = 'https://clashbell.com';
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(opt('out', '_site'));
const DATA = opt('data', `https://wgxqweltpvypxolzoxvr.supabase.co/storage/v1/object/public/clashbell/index.json`);
const MIN_INDEXABLE = 5;
// Weekly snapshots written by the daily job (src/weekly.js): <base>/weekly/index.json + <base>/weekly/<YYYY-Www>.json
const WEEKLY = opt('weekly', DATA.replace(/[^/\\]+$/, 'weekly/'));

// Nice class labels: parsed from the site's own module so there is one source of truth.
const NICE = JSON.parse(`[${fs.readFileSync(path.join(SITE, 'js/classes.js'), 'utf8').match(/export const NICE = \[([\s\S]*?)\];/)[1].replace(/'/g, '"').replace(/,\s*$/, '')}]`);

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const classSlug = (n) => `class-${n}-${slugify(NICE[n])}`;
const classUrl = (n) => `/recent-trademark-filings/${classSlug(n)}/`;
const fmt = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const n0 = (n) => n.toLocaleString('en-US');

// Only show owner names of organisations; individual applicants are anonymised on the site.
const ORG = /\b(L\.?L\.?C|INC|INCORPORATED|CORP|CORPORATION|CO\.|COMPANY|LTD|LIMITED|L\.?L\.?P|L\.?P|PLLC|P\.?C|GMBH|AG|S\.?A|S\.?L|B\.?V|S\.?R\.?L|SAS|PTY|K\.?K|PLC|GROUP|HOLDINGS?|TRUST|FOUNDATION|UNIVERSITY|ASSOCIATION|BRANDS?|ENTERPRISES|INDUSTRIES|TECHNOLOGIES|LABS?|STUDIOS?|VENTURES|PARTNERS|COOPERATIVE|SOCIETY|INSTITUTE|CHURCH|CLUB)\b/i;
const ownerLabel = (o) => (o && ORG.test(o) ? o : 'Individual applicant');

// Public sales pages skip offensive marks (they stay in the alerts and the free checker).
const OFFENSIVE = /\b(CUNTS?|FUCK\w*|MOTHERFUCK\w*|SHIT\w*|BITCH\w*|NIGG\w*|FAGG?OTS?|PUSSY|COCKS?|DICKS?|WHORES?|SLUTS?|RETARDS?|TWATS?|ASSHOLES?|BASTARDS?|PORN\w*|NAZI\w*)\b/i;

async function loadIndex() {
    const raw = /^https?:/.test(DATA) ? await (await fetch(DATA, { cache: 'no-store' })).text() : fs.readFileSync(DATA, 'utf8');
    const idx = JSON.parse(raw);
    const items = (idx.items ?? []).filter((x) => x[1] && !OFFENSIVE.test(x[1])).map(([serial, mark, cls, date, ev, owner]) => ({
        serial, mark, date, published: ev === 'p', owner: owner || '',
        classes: cls ? String(cls).split(',').map(Number).filter((n) => n >= 1 && n <= 45) : [],
    }));
    items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return { updated: idx.updated ?? new Date().toISOString().slice(0, 10), days: idx.days ?? 35, items };
}

async function readJson(base, name) {
    try {
        if (/^https?:/.test(base)) { const r = await fetch(base + name, { cache: 'no-store' }); return r.ok ? r.json() : null; }
        return JSON.parse(fs.readFileSync(path.join(base, name), 'utf8'));
    } catch { return null; }
}
async function loadWeekly() {
    const list = (await readJson(WEEKLY, 'index.json')) ?? [];
    const weeks = [];
    for (const w of list.slice(0, 104)) { const s = await readJson(WEEKLY, `${w.id}.json`); if (s?.complete) weeks.push(s); }
    return weeks.sort((a, b) => (a.id < b.id ? 1 : -1));
}

// ---------------------------------------------------------------- templates
function page({ title, description, canonical, noindex = false, body, jsonld }) {
    return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex,follow">' : `<link rel="canonical" href="${ORIGIN}${canonical}">`}
<meta name="theme-color" content="#0f1222">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/pages.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head><body>
<header class="nav" id="nav"><div class="wrap">
 <a class="brand" href="/"><img src="/favicon.svg" alt="">Clashbell</a>
 <nav><a href="/#check">Free check</a><a href="/recent-trademark-filings/">Recent filings</a><a href="/trademark-report/">Weekly report</a><a href="/#pricing">Pricing</a></nav>
 <a class="btn sm" href="/#start">Start free trial</a>
</div></header>
<main>${body}</main>
<footer><div class="wrap">
 <div><a class="brand" href="/" style="font-size:16px"><img src="/favicon.svg" alt="" style="width:22px;height:22px">Clashbell</a><div style="margin-top:8px">Trademark watch for small brands. Not a law firm. Data: USPTO.</div></div>
 <div><a href="/trademark-watch/">Who it's for</a><a href="/recent-trademark-filings/">Recent filings</a><a href="/trademarks-with/">Words in new trademarks</a><a href="/trademark-report/">Weekly report</a><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a><a href="/cancel.html">Cancel subscription</a><a href="/accessibility.html">Accessibility</a><a href="mailto:hello@clashbell.com">Contact</a></div>
</div></footer>
<script src="/js/hit.js" defer></script>
</body></html>`;
}

const crumbs = (list) => `<nav class="crumbs">${list.map(([href, label], i) => (i < list.length - 1 ? `<a href="${href}">${esc(label)}</a> › ` : `<span>${esc(label)}</span>`)).join('')}</nav>`;

function filingsTable(rows, { showClasses = true } = {}) {
    if (!rows.length) return '<p class="empty">No filings in our window yet. This page refreshes every day.</p>';
    return `<div class="tblwrap"><table class="filings"><thead><tr><th>Mark</th><th>Applicant</th>${showClasses ? '<th>Classes</th>' : ''}<th>Date</th><th>Status</th></tr></thead><tbody>
${rows.map((r) => `<tr><td class="mk"><a rel="nofollow noopener" target="_blank" href="https://tsdr.uspto.gov/#caseNumber=${esc(r.serial)}&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch">${esc(r.mark)}</a></td><td>${esc(ownerLabel(r.owner))}</td>${showClasses ? `<td>${r.classes.map((n) => `<a href="${classUrl(n)}">${n}</a>`).join(', ')}</td>` : ''}<td class="dt">${fmt(r.date)}</td><td>${r.published ? '<span class="tag pub">Published</span>' : '<span class="tag">Filed</span>'}</td></tr>`).join('\n')}
</tbody></table></div>`;
}

const STOP = new Set('THE AND OF FOR BY WITH A AN IN ON TO AT DE LA LE THE CO INC LLC MY YOUR OUR'.split(' '));
function topWords(rows, k = 12) {
    const c = new Map();
    for (const r of rows) for (const w of new Set(r.mark.toUpperCase().match(/[A-Z][A-Z']{2,}/g) ?? [])) if (!STOP.has(w)) c.set(w, (c.get(w) ?? 0) + 1);
    return [...c.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, k);
}

// ---- word pages ("coffee trademark", "planet trademark")
const WORD_MIN = 8;
// Words that say nothing about a brand (company forms, filler) get no page of their own.
const WORD_SKIP = new Set('GROUP COMPANY SOLUTIONS SERVICES SERVICE SYSTEMS PARTNERS CENTER COM EST INC LLC CORP LTD THE AND FOR WITH FROM YOUR OUR ALL ARE NOT BUT THIS THAT'.split(' '));
const wordSlug = (w) => slugify(w);
const wordUrl = (w) => `/trademarks-with/${wordSlug(w)}/`;
const markWords = (mark) => new Set((mark.toUpperCase().match(/[A-Z][A-Z']{2,}/g) ?? []).map((w) => w.replace(/'/g, '')).filter((w) => w.length >= 3 && !STOP.has(w)));
function wordIndex(items) {
    const m = new Map();
    for (const r of items) for (const w of markWords(r.mark)) { if (!m.has(w)) m.set(w, []); m.get(w).push(r); }
    return new Map([...m].filter(([w, rows]) => rows.length >= WORD_MIN && !WORD_SKIP.has(w) && !OFFENSIVE.test(w) && wordSlug(w))
        .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])));
}
let WORDS = new Map();   // filled in the build section; class pages link the words that have a page
const wordChip = ([w, c]) => (WORDS.has(w) ? `<a href="${wordUrl(w)}"><span>${esc(w)} <small>${c}</small></span></a>` : `<span>${esc(w)} <small>${c}</small></span>`);

const cta = (what = 'your brand') => `<div class="cta-box"><div><h3 class="serif">Don't find out from a takedown notice.</h3><p>Clashbell checks every new USPTO application each business day and e-mails you when one looks or sounds like ${esc(what)}, with the opposition deadline. 14 days free, then from $5/month.</p></div><div class="cta-btns"><a class="btn coral" href="/#check">Run a free check →</a><a class="btn ghost" href="/#start">Start free trial</a></div></div>`;

// ---------------------------------------------------------------- pages
function classPage(n, rows, meta) {
    const label = NICE[n];
    const weekAgo = new Date(Date.parse(`${meta.updated}T00:00:00Z`) - 7 * 864e5).toISOString().slice(0, 10);
    const filedWeek = rows.filter((r) => !r.published && r.date >= weekAgo).length;
    const pubs = rows.filter((r) => r.published).length;
    const words = topWords(rows);
    const title = `Recent US trademark filings in Class ${n} (${label}) · updated ${fmt(meta.updated)}`;
    const description = `The latest trademark applications filed at the USPTO in Nice class ${n} (${label}): ${n0(rows.length)} filings and publications in the last ${meta.days} days, updated daily.`;
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['/recent-trademark-filings/', 'Recent filings'], ['', `Class ${n}`]])}
<p class="kicker">Nice class ${n} · ${esc(label)}</p>
<h1 class="serif">Recent trademark filings in Class ${n}: ${esc(label)}</h1>
<p class="lead">New US trademark applications and Official Gazette publications in class ${n}, from the USPTO's own data. Updated every day, last ${meta.days} days. Last update: ${fmt(meta.updated)}.</p>
<div class="stats"><div><b>${n0(rows.length)}</b><span>filings &amp; publications in ${meta.days} days</span></div><div><b>${n0(filedWeek)}</b><span>new applications in the last 7 days</span></div><div><b>${n0(pubs)}</b><span>published for opposition</span></div></div>
${words.length ? `<h2 class="serif">Most common words in new Class ${n} marks</h2><p class="words">${words.map(wordChip).join('')}</p><p class="note">If your brand uses one of these words, the space is getting crowded. A watch tells you when a new filing comes close.</p>` : ''}
<h2 class="serif">Latest filings</h2>
${filingsTable(rows.slice(0, 80), { showClasses: true })}
<p class="note">Applicant names are shown for organisations only. Each mark links to its official USPTO record (TSDR). Published marks can be opposed within 30 days of publication.</p>
${cta(`your brand in class ${n}`)}
<h2 class="serif">Other classes</h2>
<p class="classlinks">${NICE.slice(1).map((l, i) => (i + 1 === n ? '' : `<a href="${classUrl(i + 1)}">${i + 1} · ${esc(l)}</a>`)).join('')}</p>
</div></section>`;
    return page({ title, description, canonical: classUrl(n), noindex: rows.length < MIN_INDEXABLE, body });
}

function classHub(byClass, meta, total) {
    const rows = NICE.slice(1).map((l, i) => ({ n: i + 1, l, c: byClass.get(i + 1)?.length ?? 0 }));
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['', 'Recent filings']])}
<p class="kicker">USPTO data · updated daily</p>
<h1 class="serif">Recent US trademark filings by class</h1>
<p class="lead">${n0(total)} new trademark applications and Official Gazette publications in the last ${meta.days} days, grouped by Nice class. Pick a class to see the latest marks. Last update: ${fmt(meta.updated)}.</p>
<div class="hub">${rows.map((r) => `<a href="${classUrl(r.n)}"><b>Class ${r.n}</b><span>${esc(r.l)}</span><em>${n0(r.c)}</em></a>`).join('')}</div>
${WORDS.size ? `<p class="note">Looking for a word rather than a class? See <a href="/trademarks-with/">the words people are trademarking right now</a>.</p>` : ''}
${cta()}
</div></section>`;
    return page({
        title: `Recent US trademark filings by class · updated ${fmt(meta.updated)}`,
        description: `Browse the latest USPTO trademark applications by Nice class, updated daily: ${n0(total)} filings in the last ${meta.days} days.`,
        canonical: '/recent-trademark-filings/', body,
    });
}

function wordPage(w, rows, meta) {
    const W = w[0] + w.slice(1).toLowerCase();
    const cls = new Map(); for (const r of rows) for (const c of r.classes) cls.set(c, (cls.get(c) ?? 0) + 1);
    const topCls = [...cls].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const pubs = rows.filter((r) => r.published).length;
    const others = [...WORDS.keys()].filter((x) => x !== w).slice(0, 40);
    const title = `${W} trademarks: ${n0(rows.length)} recent US applications using "${w}" · Clashbell`;
    const description = `New USPTO trademark applications whose mark contains the word ${w}: ${n0(rows.length)} in the last ${meta.days} days, by class, with links to the official records. Updated daily.`;
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['/trademarks-with/', 'Words in new trademarks'], ['', w]])}
<p class="kicker">USPTO data · updated daily</p>
<h1 class="serif">Recent trademark applications using “${esc(w)}”</h1>
<p class="lead">${n0(rows.length)} new US trademark applications and publications in the last ${meta.days} days have <b>${esc(w)}</b> in the mark. Last update: ${fmt(meta.updated)}.</p>
<div class="stats"><div><b>${n0(rows.length)}</b><span>filings &amp; publications in ${meta.days} days</span></div><div><b>${n0(cls.size)}</b><span>different classes</span></div><div><b>${n0(pubs)}</b><span>published for opposition</span></div></div>
${topCls.length ? `<h2 class="serif">Where “${esc(w)}” is being filed</h2><p class="classlinks">${topCls.map(([c, k]) => `<a href="${classUrl(c)}">Class ${c} · ${esc(NICE[c])} (${k})</a>`).join('')}</p>` : ''}
<h2 class="serif">Is “${esc(w)}” taken?</h2>
<p>A common word can appear in many trademarks at once. What usually matters is the whole mark and the goods or services: two marks that share a word can live side by side in unrelated classes, while a close match in the same or a related class is where conflicts tend to happen. This page is information, not legal advice; for a decision about your own brand, talk to a trademark attorney.</p>
<h2 class="serif">Latest filings with “${esc(w)}”</h2>
${filingsTable(rows.slice(0, 80))}
<p class="note">Applicant names are shown for organisations only. Each mark links to its official USPTO record (TSDR). Published marks can be opposed within 30 days of publication.</p>
${cta(`your ${W} brand`)}
${others.length ? `<h2 class="serif">Other words in new trademarks</h2><p class="classlinks">${others.map((x) => `<a href="${wordUrl(x)}">${esc(x)}</a>`).join('')}</p>` : ''}
</div></section>`;
    return page({ title, description, canonical: wordUrl(w), body });
}

function wordHub(meta) {
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['', 'Words in new trademarks']])}
<p class="kicker">USPTO data · updated daily</p>
<h1 class="serif">The words people are trademarking right now</h1>
<p class="lead">Words that appear in at least ${WORD_MIN} new US trademark applications in the last ${meta.days} days. Pick one to see the marks, their classes and the official records. Last update: ${fmt(meta.updated)}.</p>
<div class="hub">${[...WORDS].map(([w, rows]) => `<a href="${wordUrl(w)}"><b>${esc(w)}</b><em>${n0(rows.length)}</em></a>`).join('')}</div>
${cta()}
</div></section>`;
    return page({ title: `Words in new US trademark applications · updated ${fmt(meta.updated)}`, description: `The most common words in recent USPTO trademark applications, each with the latest filings and their classes. Updated daily.`, canonical: '/trademarks-with/', noindex: !WORDS.size, body });
}

function audiencePage(a, items, meta) {
    const set = new Set(a.classes);
    const recent = items.filter((r) => r.classes.some((c) => set.has(c))).slice(0, 15);
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['/trademark-watch/', "Who it's for"], ['', a.name[0].toUpperCase() + a.name.slice(1)]])}
<p class="kicker">Trademark watch · from $5/month</p>
<h1 class="serif">${esc(a.title)}</h1>
<p class="lead">${esc(a.lead)}</p>
<div class="cta-row"><a class="btn coral" href="/#check">Run a free check →</a><a class="btn ghost" href="/#start">Start 14-day free trial</a></div>
<div class="grid3 pts">${a.points.map(([h, p]) => `<div class="card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
<h2 class="serif">How Clashbell works</h2>
<ol class="steps"><li><b>Add your names.</b> Your brand, shop or product names, plus the classes you sell in (optional).</li><li><b>We scan every new USPTO filing</b> each business day: identical words, sound-alikes, one-letter changes and marks that contain yours.</li><li><b>You get a short e-mail</b> only when something looks similar, with the owner, classes, a similarity score, the official record and the opposition deadline.</li></ol>
<h2 class="serif">New filings in classes ${esc(a.name)} usually use</h2>
<p class="note">Classes ${a.classes.map((n) => `<a href="${classUrl(n)}">${n} (${esc(NICE[n])})</a>`).join(', ')}. The latest applications from USPTO data:</p>
${filingsTable(recent)}
${cta(`your ${a.slug === 'agencies-and-attorneys' ? "clients' marks" : 'brand'}`)}
<p class="note">Clashbell is an automated monitoring tool, not a law firm, and doesn't give legal advice. For decisions about oppositions, talk to a trademark attorney.</p>
</div></section>`;
    return page({
        title: `${a.title} · Clashbell`,
        description: `${a.lead} 14-day free trial, from $5/month.`.slice(0, 300),
        canonical: `/trademark-watch/${a.slug}/`, body,
        jsonld: { '@context': 'https://schema.org', '@type': 'Service', name: a.title, provider: { '@type': 'Organization', name: 'Clashbell', url: ORIGIN }, areaServed: 'US', offers: { '@type': 'Offer', price: '5', priceCurrency: 'USD' } },
    });
}

function audienceHub() {
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['', "Who it's for"]])}
<p class="kicker">Trademark watch</p>
<h1 class="serif">A trademark watch for every kind of small brand</h1>
<p class="lead">Clashbell reads every new USPTO trademark application each business day and e-mails you when one looks or sounds like yours.</p>
<div class="hub aud">${AUDIENCES.map((a) => `<a href="/trademark-watch/${a.slug}/"><b>${esc(a.title)}</b><span>${esc(a.lead)}</span></a>`).join('')}</div>
${cta()}
</div></section>`;
    return page({ title: 'Trademark watch for small brands, sellers and creators · Clashbell', description: 'Daily USPTO trademark monitoring for Etsy, Shopify and Amazon sellers, apparel, beauty, food, software brands, creators and agencies. From $5/month.', canonical: '/trademark-watch/', body });
}

// ---------------------------------------------------------------- weekly report
const weekUrl = (id) => `/trademark-report/${id.toLowerCase()}/`;
const range = (s, e) => {
    const a = new Date(`${s}T00:00:00Z`), b = new Date(`${e}T00:00:00Z`);
    const m = (x) => x.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    return `${m(a)} ${a.getUTCDate()}–${m(a) === m(b) ? '' : `${m(b)} `}${b.getUTCDate()}, ${b.getUTCFullYear()}`;
};
const pct = (a, b) => (b ? `${a >= b ? '+' : '−'}${Math.abs(Math.round(((a - b) / b) * 100))}%` : '');
const rowsOf = (sample, published) => sample.filter((x) => x[1] && !OFFENSIVE.test(x[1])).map(([serial, mark, cls, date, owner]) => ({
    serial, mark, date, published, owner: owner || '', classes: cls ? String(cls).split(',').map(Number).filter((n) => n >= 1 && n <= 45) : [],
}));
const addDaysIso = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

function risingWords(s, prev) {
    if (!prev) return [];
    const before = new Map(prev.words);
    const scale = prev.filed ? s.filed / prev.filed : 1;
    return s.words.filter(([w, c]) => !OFFENSIVE.test(w) && c >= 6)
        .map(([w, c]) => [w, c, before.get(w) ?? 0])
        .filter(([, c, b]) => c >= 2 * Math.max(b * scale, 2))
        .sort((x, y) => y[1] - y[2] * scale - (x[1] - x[2] * scale))
        .slice(0, 12);
}

function weekPage(s, prev, next) {
    const when = range(s.start, s.end);
    const busiest = (s.days ?? []).slice().sort((a, b) => b[1] - a[1])[0];
    const orgs = (s.owners ?? []).filter(([o]) => ORG.test(o) && !OFFENSIVE.test(o)).slice(0, 12);
    const words = (s.words ?? []).filter(([w]) => !OFFENSIVE.test(w)).slice(0, 30);
    const rising = risingWords(s, prev);
    const topClasses = (s.classes ?? []).slice(0, 12);
    const pubs = rowsOf(s.publishedSample ?? [], true).slice(0, 40);
    const fresh = rowsOf(s.filedSample ?? [], false).filter((r) => ORG.test(r.owner)).slice(0, 40);
    const title = `US trademark filings, week of ${when}: ${n0(s.filed)} new applications`;
    const description = `${n0(s.filed)} new US trademark applications were filed at the USPTO in the week of ${when}${s.published ? ` and ${n0(s.published)} marks were published for opposition` : ''}. Busiest classes, most used words and notable filings.`;
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['/trademark-report/', 'Weekly report'], ['', s.id.replace('-W', ' · week ')]])}
<p class="kicker">Weekly USPTO trademark report · ${esc(s.id.replace('-W', ' week '))}</p>
<h1 class="serif">US trademark filings: week of ${esc(when)}</h1>
<p class="lead">${n0(s.filed)} new trademark applications reached the USPTO between ${fmt(s.start)} and ${fmt(s.end)}${s.published ? `, and ${n0(s.published)} marks were published in the Official Gazette, opening their 30-day opposition window` : ''}. Here's what was filed, from the USPTO's own records.</p>
<div class="stats"><div><b>${n0(s.filed)}</b><span>new applications${prev ? ` (${pct(s.filed, prev.filed)} vs. previous week)` : ''}</span></div>${s.published ? `<div><b>${n0(s.published)}</b><span>published for opposition</span></div>` : `<div><b>${(s.classes ?? []).length}</b><span>of 45 classes received new filings</span></div>`}<div><b>${busiest ? n0(busiest[1]) : '–'}</b><span>${busiest ? `filed on the busiest day, ${new Date(`${busiest[0]}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })}` : 'busiest day'}</span></div></div>
<h2 class="serif">Busiest classes this week</h2>
<div class="tblwrap"><table class="filings"><thead><tr><th>Class</th><th>New applications</th><th>Share</th><th>Most used words</th></tr></thead><tbody>
${topClasses.map(([c, n]) => `<tr><td class="mk"><a href="${classUrl(c)}">${c} · ${esc(NICE[c])}</a></td><td>${n0(n)}</td><td>${s.filed ? Math.round((n / s.filed) * 100) : 0}%</td><td>${(s.classWords?.[c] ?? []).filter(([w]) => !OFFENSIVE.test(w)).slice(0, 4).map(([w]) => esc(w)).join(', ')}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="note">One application can cover several classes, so shares add up to more than 100%.</p>
${words.length ? `<h2 class="serif">Most used words in new marks</h2><p class="words">${words.map(wordChip).join('')}</p>` : ''}
${rising.length ? `<h2 class="serif">Rising this week</h2><p class="note">Words that showed up much more often than the week before (adjusted for volume).</p><p class="words">${rising.map(([w, c, b]) => `<span>${esc(w)} <small>${b ? `${b} → ${c}` : `new · ${c}`}</small></span>`).join('')}</p>` : ''}
${orgs.length ? `<h2 class="serif">Most active applicants</h2><div class="tblwrap"><table class="filings"><thead><tr><th>Applicant</th><th>New applications</th></tr></thead><tbody>${orgs.map(([o, n]) => `<tr><td>${esc(o)}</td><td>${n}</td></tr>`).join('')}</tbody></table></div>` : ''}
${pubs.length ? `<h2 class="serif">Published for opposition this week</h2><p class="note">Anyone who believes they'd be harmed by one of these marks has 30 days from publication to oppose it (or ask for an extension). For a mark published ${fmt(s.end)}, that's until ${fmt(addDaysIso(s.end, 30))}.</p>${filingsTable(pubs)}` : ''}
${fresh.length ? `<h2 class="serif">A sample of new applications</h2>${filingsTable(fresh)}` : ''}
<p class="note">Applicant names are shown for organisations only. Each mark links to its official USPTO record (TSDR). Counts come from the USPTO filings Clashbell reads every day; late-arriving international (Madrid) designations can add a few more after this report.</p>
${cta()}
<p class="classlinks">${prev ? `<a href="${weekUrl(prev.id)}">← Week of ${esc(range(prev.start, prev.end))}</a>` : ''}${next ? `<a href="${weekUrl(next.id)}">Week of ${esc(range(next.start, next.end))} →</a>` : ''}<a href="/trademark-report/">All weekly reports</a></p>
</div></section>`;
    return page({
        title, description, canonical: weekUrl(s.id), body,
        jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: title, datePublished: s.generated ?? s.end, dateModified: s.generated ?? s.end, author: { '@type': 'Organization', name: 'Clashbell', url: ORIGIN }, publisher: { '@type': 'Organization', name: 'Clashbell', url: ORIGIN } },
    });
}

function weekHub(weeks) {
    const body = `<section class="pg"><div class="wrap">
${crumbs([['/', 'Home'], ['', 'Weekly report']])}
<p class="kicker">USPTO data · every week</p>
<h1 class="serif">Weekly US trademark filing report</h1>
<p class="lead">Every week, how many trademark applications reached the USPTO, which classes were busiest, which words are trending in new marks, and which marks were published for opposition. Generated automatically from the USPTO's own records.</p>
${weeks.length ? `<div class="hub aud">${weeks.map((w) => `<a href="${weekUrl(w.id)}"><b>Week of ${esc(range(w.start, w.end))}</b><span>${n0(w.filed)} new applications${w.published ? ` · ${n0(w.published)} published for opposition` : ''}</span></a>`).join('')}</div>` : '<p class="empty">The first weekly report is being compiled. Meanwhile, see <a href="/recent-trademark-filings/">the latest filings by class</a>, updated every day.</p>'}
${cta()}
</div></section>`;
    return page({ title: 'Weekly US trademark filing report · Clashbell', description: 'Weekly report on new USPTO trademark applications: totals, busiest classes, trending words and marks published for opposition.', canonical: '/trademark-report/', noindex: !weeks.length, body });
}

// ---------------------------------------------------------------- build
function copySite(src, dst) {
    fs.mkdirSync(dst, { recursive: true });
    for (const e of fs.readdirSync(src, { withFileTypes: true })) {
        if (['_build', '.github', '_site', 'node_modules', '.git'].includes(e.name)) continue;
        const s = path.join(src, e.name), d = path.join(dst, e.name);
        if (e.isDirectory()) copySite(s, d); else fs.copyFileSync(s, d);
    }
}
function write(rel, html) {
    const f = path.join(OUT, rel, 'index.html');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, html);
}

const meta = await loadIndex();
fs.rmSync(OUT, { recursive: true, force: true });
copySite(SITE, OUT);
const byClass = new Map();
for (const r of meta.items) for (const c of r.classes) { if (!byClass.has(c)) byClass.set(c, []); byClass.get(c).push(r); }

WORDS = wordIndex(meta.items);
const urls = [['/', 'daily', '1.0'], ['/trademark-watch/', 'weekly', '0.8'], ['/recent-trademark-filings/', 'daily', '0.8']];
write('recent-trademark-filings', classHub(byClass, meta, meta.items.length));
let indexable = 0;
for (let n = 1; n <= 45; n++) {
    const rows = byClass.get(n) ?? [];
    write(`recent-trademark-filings/${classSlug(n)}`, classPage(n, rows, meta));
    if (rows.length >= MIN_INDEXABLE) { urls.push([classUrl(n), 'daily', '0.6']); indexable++; }
}
write('trademarks-with', wordHub(meta));
if (WORDS.size) urls.push(['/trademarks-with/', 'daily', '0.7']);
for (const [w, rows] of WORDS) { write(`trademarks-with/${wordSlug(w)}`, wordPage(w, rows, meta)); urls.push([wordUrl(w), 'daily', '0.5']); }
write('trademark-watch', audienceHub());
for (const a of AUDIENCES) { write(`trademark-watch/${a.slug}`, audiencePage(a, meta.items, meta)); urls.push([`/trademark-watch/${a.slug}/`, 'weekly', '0.9']); }
const weeks = await loadWeekly();
write('trademark-report', weekHub(weeks));
if (weeks.length) urls.push(['/trademark-report/', 'weekly', '0.8']);
weeks.forEach((w, i) => { write(weekUrl(w.id).slice(1, -1), weekPage(w, weeks[i + 1], weeks[i - 1])); urls.push([weekUrl(w.id), 'monthly', '0.7']); });
for (const p of ['terms.html', 'privacy.html', 'refunds.html']) urls.push([`/${p}`, 'yearly', '0.2']);

fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, f, p]) => `  <url><loc>${ORIGIN}${u}</loc><lastmod>${meta.updated}</lastmod><changefreq>${f}</changefreq><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /manage.html\nDisallow: /unsubscribe.html\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`built ${OUT}: ${meta.items.length} filings, 45 class pages (${indexable} indexable), ${AUDIENCES.length} audience pages, ${WORDS.size} word pages, ${weeks.length} weekly reports, ${urls.length} URLs in sitemap`);
