// Trademark similarity engine (no dependencies; runs in Node and in the browser).
// Scores how likely a newly filed mark is to clash with a watched mark: identical,
// sounds-alike, one-letter-off, embeds your mark, shares a distinctive word, etc.

const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'by', 'inc', 'llc', 'ltd', 'corp', 'co', 'company']);

// Words so common in marks that sharing one of them alone is not a clash.
const GENERIC = new Set([
    'brand', 'brands', 'group', 'labs', 'lab', 'studio', 'studios', 'solutions', 'systems', 'tech', 'technologies',
    'global', 'international', 'usa', 'america', 'american', 'store', 'shop', 'shoppe', 'design', 'designs', 'home',
    'health', 'beauty', 'pet', 'pets', 'food', 'foods', 'kitchen', 'apparel', 'clothing', 'wear', 'media', 'digital',
    'capital', 'consulting', 'services', 'service', 'products', 'life', 'living', 'pro', 'plus', 'one', 'best', 'new',
    'premium', 'organic', 'natural', 'club', 'house', 'world', 'coffee', 'tea', 'cafe', 'bar', 'grill', 'co', 'collective',
    'supply', 'goods', 'company', 'official', 'original', 'my', 'your', 'our', 'get', 'go', 'app', 'ai', 'hub', 'box',
    'care', 'wellness', 'fitness', 'skin', 'hair', 'nutrition', 'farms', 'farm', 'kids', 'baby', 'boutique', 'collection',
    'creations', 'industries', 'enterprises', 'partners', 'holdings', 'ventures', 'network', 'online', 'cloud', 'data',
    'smart', 'green', 'gold', 'blue', 'black', 'red', 'white', 'little', 'big', 'true', 'pure', 'real', 'good', 'happy',
    'love', 'beer', 'brewing', 'wine', 'spirits', 'candle', 'candles', 'jewelry', 'art', 'arts', 'music', 'sports',
]);

const DIGITS = { 0: 'o', 1: 'one', 2: 'to', 3: 'three', 4: 'for', 5: 'five', 6: 'six', 7: 'seven', 8: 'ate', 9: 'nine' };

export function normalize(s) {
    return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        .replace(/&/g, ' and ').replace(/['’`´]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export const tokens = (s) => normalize(s).split(' ').filter(Boolean);

/** Tokens without legal/filler words (falls back to all tokens if nothing is left). */
export function coreTokens(s) {
    const t = tokens(s);
    const core = t.filter((w) => !STOP.has(w));
    return core.length ? core : t;
}

// ---------- Metaphone (original, Lawrence Philips 1990), compact implementation ----------
const VOW = new Set(['a', 'e', 'i', 'o', 'u']);
const FRONT = new Set(['e', 'i', 'y']);

export function metaphone(word) {
    let w = String(word ?? '').toLowerCase().replace(/[0-9]/g, (d) => DIGITS[d]).replace(/[^a-z]/g, '');
    if (!w) return '';
    w = w.replace(/([^c])\1+/g, '$1').replace(/qu/g, 'kw').replace(/ck/g, 'k'); // dedupe; "qu" sounds "kw"
    if (/^(kn|gn|pn|ae|wr)/.test(w)) w = w.slice(1);
    if (w[0] === 'x') w = `s${w.slice(1)}`;
    if (w.startsWith('wh')) w = `w${w.slice(2)}`;
    let out = '';
    for (let i = 0; i < w.length; i++) {
        const c = w[i], p = w[i - 1], n = w[i + 1], n2 = w[i + 2];
        switch (c) {
            case 'a': case 'e': case 'i': case 'o': case 'u':
                if (i === 0) out += 'A'; break;
            case 'b': if (!(p === 'm' && i === w.length - 1)) out += 'B'; break;
            case 'c':
                if (n === 'i' && n2 === 'a') out += 'X';
                else if (n === 'h') { out += p === 's' ? 'K' : 'X'; i++; }
                else if (FRONT.has(n)) { if (p !== 's') out += 'S'; }
                else if (n === 'k') { out += 'K'; i++; }
                else out += 'K';
                break;
            case 'd': if (n === 'g' && FRONT.has(n2)) { out += 'J'; i++; } else out += 'T'; break;
            case 'g':
                if (n === 'h' && !(i + 2 >= w.length || VOW.has(n2))) break;          // silent gh
                if (n === 'n' && (i + 2 === w.length || (n2 === 'e' && w[i + 3] === 'd' && i + 4 === w.length))) break;
                if (FRONT.has(n) && p !== 'g') out += 'J'; else out += 'K';
                if (n === 'h') i++;
                break;
            case 'h':
                if (VOW.has(n) && !'csptg'.includes(p ?? '')) out += 'H';
                break;
            case 'k': if (p !== 'c') out += 'K'; break;
            case 'p': if (n === 'h') { out += 'F'; i++; } else out += 'P'; break;
            case 'q': out += 'K'; break;
            case 's':
                if (n === 'h') { out += 'X'; i++; }
                else if (n === 'i' && (n2 === 'o' || n2 === 'a')) out += 'X';
                else out += 'S';
                break;
            case 't':
                if (n === 'i' && (n2 === 'o' || n2 === 'a')) out += 'X';
                else if (n === 'h') { out += '0'; i++; }
                else if (!(n === 'c' && n2 === 'h')) out += 'T';
                break;
            case 'v': out += 'F'; break;
            case 'w': case 'y': if (VOW.has(n)) out += c.toUpperCase(); break;
            case 'x': out += 'KS'; break;
            case 'z': out += 'S'; break;
            default: out += c.toUpperCase();   // f j l m n r
        }
    }
    return out;
}

/** Spelling normalized by sound (QUICK→kwik, ZEPHYRA→sefira, STARBOOKS→starbuks), used to confirm sound-alikes. */
export function soundSpelling(s) {
    return String(s ?? '').toLowerCase().replace(/[0-9]/g, (d) => DIGITS[d]).replace(/[^a-z]/g, '')
        .replace(/ph/g, 'f').replace(/qu/g, 'kw').replace(/q/g, 'k').replace(/ck/g, 'k')
        .replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's')
        .replace(/ee|ea|ie/g, 'i').replace(/oo/g, 'u').replace(/y/g, 'i').replace(/(.)+/g, '$1');
}

// ---------- string distances ----------
export function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    let prev2 = null;
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            // transposition (Damerau): "nkie" vs "nike" = 1
            if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
        }
        prev2 = prev; prev = cur;
    }
    return prev[b.length];
}

export function jaroWinkler(a, b) {
    if (a === b) return 1;
    if (!a || !b) return 0;
    const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
    const am = new Array(a.length).fill(false), bm = new Array(b.length).fill(false);
    let m = 0;
    for (let i = 0; i < a.length; i++) {
        for (let j = Math.max(0, i - range); j < Math.min(b.length, i + range + 1); j++) {
            if (!bm[j] && a[i] === b[j]) { am[i] = bm[j] = true; m++; break; }
        }
    }
    if (!m) return 0;
    let t = 0, k = 0;
    for (let i = 0; i < a.length; i++) {
        if (!am[i]) continue;
        while (!bm[k]) k++;
        if (a[i] !== b[k]) t++;
        k++;
    }
    const jaro = (m / a.length + m / b.length + (m - t / 2) / m) / 3;
    let l = 0;
    while (l < 4 && a[l] === b[l]) l++;
    return jaro + l * 0.1 * (1 - jaro);
}

// ---------- mark features (precompute once per mark) ----------
export function features(mark) {
    const core = coreTokens(mark);
    const squash = core.join('');
    return {
        text: mark,
        core,
        squash,
        phon: metaphone(squash),
        sound: soundSpelling(squash),
        tokPhon: core.map(metaphone),
        distinctive: core.filter((w) => w.length >= 4 && !GENERIC.has(w)),
    };
}

const containsSeq = (hay, needle) => {
    if (!needle.length || needle.length > hay.length) return false;
    outer: for (let i = 0; i <= hay.length - needle.length; i++) {
        for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
        return true;
    }
    return false;
};

/**
 * Compare a watched mark (W) with a candidate mark (C), both as features().
 * Returns { score 0-100, reason } — reason is a short human explanation.
 */
export function markScore(W, C) {
    if (!W.squash || !C.squash) return { score: 0, reason: '' };
    if (W.squash === C.squash) return { score: 100, reason: 'Identical wording' };
    let best = 0, reason = '';
    const hit = (s, r) => { if (s > best) { best = s; reason = r; } };
    const wl = W.squash.length;

    // Metaphone alone is coarse for short words (TRINI/DORNO both "TRN"), so confirm with the sound-spelling.
    const soundJw = jaroWinkler(W.sound, C.sound);
    if (W.phon.length >= 2 && W.phon === C.phon) {
        if (W.sound === C.sound) hit(92, 'Sounds the same');
        else if (soundJw >= 0.8) hit(84, 'Sounds similar');
    }

    const d = levenshtein(W.squash, C.squash);
    if (wl >= 4 && d === 1) hit(90, 'One letter different');
    else if (wl >= 7 && d === 2) hit(80, 'Two letters different');

    const weak = !W.distinctive.length;   // watched mark made only of common words
    if (containsSeq(C.core, W.core)) hit(weak ? 74 : C.core.length - W.core.length <= 1 ? 88 : 84, 'Contains your mark');
    else if (wl >= 4 && C.squash.includes(W.squash)) hit(weak ? 70 : 82, 'Your mark is embedded in it');
    else if (C.squash.length >= 5 && containsSeq(W.core, C.core) && C.core.some((w) => !GENERIC.has(w))) {
        hit(C.core.length / W.core.length >= 0.5 ? 80 : 72, 'Is part of your mark');
    }

    const jw = jaroWinkler(W.squash, C.squash);
    const lenRatio = Math.min(wl, C.squash.length) / Math.max(wl, C.squash.length);
    if (wl >= 4 && lenRatio >= 0.7 && jw >= 0.9) hit(Math.round(60 + (jw - 0.9) * 300), 'Very similar spelling');
    if (W.phon.length >= 3 && C.phon.length >= 3) {
        const pj = jaroWinkler(W.phon, C.phon);
        if (pj >= 0.93 && lenRatio >= 0.7 && soundJw >= 0.8) hit(Math.round(66 + (pj - 0.93) * 200), 'Sounds similar');
    }

    // Shared distinctive word ("ZEPHYRA" in "ZEPHYRA SKIN LAB")
    for (const w of W.distinctive) {
        const wp = metaphone(w);
        for (let i = 0; i < C.core.length; i++) {
            const c = C.core[i];
            if (c === w) hit(W.core.length > 1 ? 78 : 86, `Shares the word "${w.toUpperCase()}"`);
            else if (c.length >= 4 && wp.length >= 3 && C.tokPhon[i] === wp) {
                // KINETIQ (your whole mark) inside "KINETIC THRASH": same sound, spelled differently.
                const same = W.core.length === 1 && soundSpelling(c) === soundSpelling(w);
                hit(same ? 80 : 74, `"${c.toUpperCase()}" sounds like "${w.toUpperCase()}"`);
            }
            else if (w.length >= 4 && c.length >= 4 && levenshtein(w, c) === 1) {
                hit(w.length >= 5 ? 72 : 68, `"${c.toUpperCase()}" is one letter from "${w.toUpperCase()}"`);
            }
        }
    }
    return { score: Math.min(best, 99), reason };
}

// ---------- Nice classes ----------
// Rough "coordinated classes": goods/services the USPTO often treats as related.
const RELATED_GROUPS = [
    [9, 42, 38, 35], [9, 41, 28], [42, 45], [25, 18, 14, 26, 24], [3, 5, 44, 21], [3, 25, 35], [5, 10, 44],
    [29, 30, 31, 32, 33, 43], [30, 35], [16, 41, 35], [36, 35], [8, 11, 20, 21], [7, 12, 37], [19, 37, 6], [1, 2, 4],
    [39, 35], [40, 1], [13, 28], [22, 23, 24], [27, 20], [15, 41], [17, 19], [34, 35], [45, 41],
];
const RELATED = new Map();
for (const g of RELATED_GROUPS) for (const a of g) for (const b of g) {
    if (a === b) continue;
    if (!RELATED.has(a)) RELATED.set(a, new Set());
    RELATED.get(a).add(b);
}
export const relatedClasses = (c) => [...(RELATED.get(c) ?? [])].sort((a, b) => a - b);

/** 1 = same class (or watcher didn't pick classes), 0.9 = related class, 0.7 = unrelated. */
export function classFactor(watchClasses, candClasses) {
    if (!watchClasses?.length || !candClasses?.length) return { factor: 1, relation: 'any' };
    if (candClasses.some((c) => watchClasses.includes(c))) return { factor: 1, relation: 'same' };
    if (candClasses.some((c) => watchClasses.some((w) => RELATED.get(w)?.has(c)))) return { factor: 0.9, relation: 'related' };
    return { factor: 0.7, relation: 'other' };
}

export const SENSITIVITY = { high: 65, normal: 75, low: 85 };

/** Final decision for one watched mark vs one filing. */
export function assess(watch, cand) {
    const { score, reason } = markScore(watch.f, cand.f);
    if (!score) return null;
    const { factor, relation } = classFactor(watch.classes, cand.classes);
    const final = Math.round(score * factor);
    const min = SENSITIVITY[watch.sensitivity] ?? SENSITIVITY.normal;
    if (final < min) return null;
    return { score: final, raw: score, reason, relation, level: final >= 88 ? 'high' : final >= 78 ? 'medium' : 'low' };
}
