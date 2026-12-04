#!/usr/bin/env node
// Static SEO pages from the public 35-day index (Supabase Storage clashbell/index.json):
//   /recent-trademark-filings/                      hub with counts per Nice class
//   /recent-trademark-filings/class-<n>-<slug>/      latest filings in one class (noindex when thin)
//   /trademark-watch/<audience>/                     evergreen landing pages + live filings in their classes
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
 <nav><a href="/#check">Free check</a><a href="/recent-trademark-filings/">Recent filings</a><a href="/#pricing">Pricing</a><a href="/#faq">FAQ</a></nav>
 <a class="btn sm" href="/#start">Start free trial</a>
</div></header>
<main>${body}</main>
<footer><div class="wrap">
 <div><a class="brand" href="/" style="font-size:16px"><img src="/favicon.svg" alt="" style="width:22px;height:22px">Clashbell</a><div style="margin-top:8px">Trademark watch for small brands. Not a law firm. Data: USPTO.</div></div>
 <div><a href="/trademark-watch/">Who it's for</a><a href="/recent-trademark-filings/">Recent filings</a><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a><a href="mailto:hello@clashbell.com">Contact</a></div>
</div></footer>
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
${words.length ? `<h2 class="serif">Most common words in new Class ${n} marks</h2><p class="words">${words.map(([w, c]) => `<span>${esc(w)} <small>${c}</small></span>`).join('')}</p><p class="note">If your brand uses one of these words, the space is getting crowded. A watch tells you when a new filing comes close.</p>` : ''}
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
${cta()}
</div></section>`;
    return page({
        title: `Recent US trademark filings by class · updated ${fmt(meta.updated)}`,
        description: `Browse the latest USPTO trademark applications by Nice class, updated daily: ${n0(total)} filings in the last ${meta.days} days.`,
        canonical: '/recent-trademark-filings/', body,
    });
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
        jsonld: { '@context': 'https://schema.org', '@type': 'Service', name: a.title, provider: { '@type': 'Organization', name: 'Clashbell', url: ORIGIN }, areaServed: 'US', offers: { '@type': 'Offer', price: '9', priceCurrency: 'USD' } },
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

const urls = [['/', 'daily', '1.0'], ['/trademark-watch/', 'weekly', '0.8'], ['/recent-trademark-filings/', 'daily', '0.8']];
write('recent-trademark-filings', classHub(byClass, meta, meta.items.length));
let indexable = 0;
for (let n = 1; n <= 45; n++) {
    const rows = byClass.get(n) ?? [];
    write(`recent-trademark-filings/${classSlug(n)}`, classPage(n, rows, meta));
    if (rows.length >= MIN_INDEXABLE) { urls.push([classUrl(n), 'daily', '0.6']); indexable++; }
}
write('trademark-watch', audienceHub());
for (const a of AUDIENCES) { write(`trademark-watch/${a.slug}`, audiencePage(a, meta.items, meta)); urls.push([`/trademark-watch/${a.slug}/`, 'weekly', '0.9']); }
for (const p of ['terms.html', 'privacy.html', 'refunds.html']) urls.push([`/${p}`, 'yearly', '0.2']);

fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, f, p]) => `  <url><loc>${ORIGIN}${u}</loc><lastmod>${meta.updated}</lastmod><changefreq>${f}</changefreq><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /manage.html\nDisallow: /unsubscribe.html\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`built ${OUT}: ${meta.items.length} filings, 45 class pages (${indexable} indexable), ${AUDIENCES.length} audience pages, ${urls.length} URLs in sitemap`);
