import { features, assess } from './similar.js';
import { NICE, classChips } from './classes.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// nav border on scroll
addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', scrollY > 8), { passive: true });

// reveal on scroll
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll('.rv').forEach((el) => io.observe(el));

// hero feed (illustrative marks; two "hits" vs. LUMORA)
const FEED = [
    ['NORTHPINE OUTFITTERS', '25'], ['VELLUM & VINE', '33'], ['LUMORRA', '11', 'Sounds the same'], ['KITEFORGE', '9, 42'],
    ['BRAVO TACO CO', '43'], ['SOLACE SLEEP', '20'], ['QUILLBYTE', '42'], ['HONEYDEW HOUND', '31'], ['LUMORA LABS', '3', 'Contains your mark'],
    ['IRONLEAF', '5'], ['PEBBLE & PINE', '28'], ['MAPLECREST DAIRY', '29'], ['ORBITAL MINT', '30'], ['TIDEWELL', '32'],
];
const rows = FEED.map(([m, c, hit]) => `<div class="f-row${hit ? ' hit' : ''}"><span class="m">${m}</span>${hit ? `<span class="tag">${hit}</span>` : ''}<span class="c">Class ${c}</span></div>`).join('');
$('#feedList').innerHTML = rows + rows;

// class pickers
$('#cClass').insertAdjacentHTML('beforeend', NICE.map((l, n) => (n ? `<option value="${n}">Class ${n} · ${l}</option>` : '')).join(''));
$('#sClasses').innerHTML = classChips();

// plan buttons pre-select the plan
document.querySelectorAll('[data-plan]').forEach((a) => a.addEventListener('click', () => {
    const r = document.querySelector(`input[name=plan][value=${a.dataset.plan}]`);
    if (r) r.checked = true;
}));

// ---------- free check ----------
let index = null;
async function loadIndex() {
    if (index) return index;
    const urls = [CONFIG.indexUrl, CONFIG.demoIndexUrl].filter(Boolean);
    for (const u of urls) {
        try {
            const r = await fetch(u, { cache: 'no-cache' });
            if (!r.ok) continue;
            const j = await r.json();
            index = { ...j, demo: u === CONFIG.demoIndexUrl, items: j.items.map((x) => ({ serial: x[0], mark: x[1], classes: x[2] ? x[2].split(',').map(Number) : [], date: x[3], event: x[4], owner: x[5] })) };
            return index;
        } catch { /* try next */ }
    }
    throw new Error('index unavailable');
}

$('#checkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const mark = $('#cMark').value.trim();
    const cls = Number($('#cClass').value) || null;
    if (!mark) return;
    btn.disabled = true; btn.classList.add('loading');
    try {
        const idx = await loadIndex();
        const watch = { f: features(mark), classes: cls ? [cls] : [], sensitivity: 'normal' };
        const hits = [];
        for (const it of idx.items) {
            it.f ??= features(it.mark);
            const a = assess(watch, it);
            if (a) hits.push({ it, a });
        }
        hits.sort((x, y) => y.a.score - x.a.score);
        render(mark, cls, hits, idx);
        if (window.plausible) window.plausible('check', { props: { hits: hits.length } });
        window.cbHit?.('scan:/clashbell.com/check');
    } catch {
        $('#results').innerHTML = '<p class="msg" style="color:var(--red)">The filing index is updating. Please try again in a minute.</p>';
    }
    btn.disabled = false; btn.classList.remove('loading');
});

function render(mark, cls, hits, idx) {
    const scope = `${idx.count?.toLocaleString('en-US') ?? idx.items.length} filings from the last ${idx.days ?? 35} days${idx.demo ? ' (demo data)' : ''}`;
    $('#checkMeta').textContent = `Searched ${scope}${cls ? `, ranked for class ${cls}` : ''}.`;
    const top = hits.slice(0, 12).map(({ it, a }) => `
      <div class="res"><span class="sc ${a.level}">${a.score}</span>
       <div><div class="mk">${esc(it.mark)}</div><div class="why">${esc(a.reason)}${it.owner ? ` · ${esc(it.owner)}` : ''}</div></div>
       <div class="meta">${it.event === 'p' ? '⏳ Published' : 'Filed'} ${fmt(it.date)} · Class ${it.classes.join(', ') || 'n/a'}<br>
        <a href="https://tsdr.uspto.gov/#caseNumber=${esc(it.serial)}&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch" target="_blank" rel="noopener">Serial ${esc(it.serial)} ↗</a></div></div>`).join('');
    const head = hits.length
        ? `<p style="margin:0 0 6px;font-weight:600">${hits.length} recent filing${hits.length > 1 ? 's look' : ' looks'} similar to <b>${esc(mark.toUpperCase())}</b>${hits.length > 12 ? '. Showing the closest 12.' : '.'}</p>`
        : `<p style="margin:0;font-weight:600">Good news: nothing similar to <b>${esc(mark.toUpperCase())}</b> in the last ${idx.days ?? 35} days.</p><p class="hint" style="margin:4px 0 0">Thousands of new applications arrive every week. One filing is all it takes.</p>`;
    $('#results').innerHTML = `${head}${top}
      <div class="res-cta"><span>Get the next one in your inbox, the business day it's filed.</span>
       <a class="btn coral sm" href="#start" id="watchThis">Watch ${esc(mark.toUpperCase())} daily →</a></div>`;
    $('#watchThis').addEventListener('click', () => {
        $('#sMarks').value = mark.toUpperCase();
        if (cls) document.querySelectorAll('#sClasses input').forEach((i) => { i.checked = Number(i.value) === cls; });
    });
}

// ---------- signup ----------
const LIMIT = { starter: 1, pro: 5, agency: 25 };
$('#signup').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const msg = $('#sMsg');
    const say = (t) => { msg.textContent = t; msg.style.color = 'var(--red)'; };
    const plan = document.querySelector('input[name=plan]:checked').value;
    const classes = [...document.querySelectorAll('#sClasses input:checked')].map((i) => Number(i.value));
    const marks = [...new Set($('#sMarks').value.split(/\n|,|;/).map((s) => s.trim().toUpperCase()).filter(Boolean))];
    if (!marks.length) return say('Add at least one mark.');
    if (marks.some((m) => m.length > 80)) return say('Marks can be up to 80 characters.');
    if (marks.length > LIMIT[plan]) return say(`The ${plan[0].toUpperCase() + plan.slice(1)} plan watches up to ${LIMIT[plan]} mark${LIMIT[plan] > 1 ? 's' : ''}. Pick a bigger plan or remove some.`);
    btn.disabled = true; btn.classList.add('loading'); msg.textContent = '';
    try {
        const body = {
            email: $('#sEmail').value.trim(),
            name: $('#sName').value.trim() || null,
            owner_names: $('#sOwner').value.trim() ? [$('#sOwner').value.trim()] : [],
            marks: marks.map((m) => ({ mark: m, classes, sensitivity: 'normal' })),
            plan,
            source: (document.referrer || '').slice(0, 200) + (location.search ? ` ${location.search.slice(0, 200)}` : ''),
        };
        const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/tm_watchers`, {
            method: 'POST',
            headers: { apikey: CONFIG.anonKey, authorization: `Bearer ${CONFIG.anonKey}`, 'content-type': 'application/json', prefer: 'return=minimal' },
            body: JSON.stringify(body),
        });
        if (!r.ok) throw new Error(await r.text());
        $('#signup').hidden = true; $('#sDone').hidden = false;
        if (window.plausible) window.plausible('signup', { props: { plan } });
        window.cbHit?.(`scan:/clashbell.com/signup-${plan}`);
    } catch {
        say("Couldn't save. Check your e-mail address and try again.");
    }
    btn.disabled = false; btn.classList.remove('loading');
});

// shareable/deep link: ?check=BRAND&class=25
const qp = new URLSearchParams(location.search);
if (qp.get('check')) {
    $('#cMark').value = qp.get('check').slice(0, 80);
    if (qp.get('class')) $('#cClass').value = qp.get('class');
    $('#checkForm').requestSubmit();
    $('#check').scrollIntoView();
}
