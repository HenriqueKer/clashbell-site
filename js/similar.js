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

// ---------- foreign equivalents ----------
// The USPTO translates words from common modern languages before comparing marks ("doctrine of foreign
// equivalents"), so LOBO can clash with WOLF. Curated brand words only: forms that are also everyday English
// words (CHAT, PAIN, SOLE, VENT…) are left out to avoid noise. Columns: English|Spanish|French|Italian|German|Portuguese.
const LANGS = ['English', 'Spanish', 'French', 'Italian', 'German', 'Portuguese'];
const EQUIV_TABLE = `wolf|lobo|loup|lupo||lobo
lion|leon|lion|leone|lowe|leao
tiger|tigre|tigre|tigre|tiger|tigre
bear|oso|ours|orso||urso
eagle|aguila|aigle|aquila|adler|aguia
fox|zorro|renard|volpe|fuchs|raposa
horse|caballo|cheval|cavallo|pferd|cavalo
bull|toro|taureau|toro|stier|touro
snake|serpiente/culebra|serpent|serpente|schlange|serpente
owl|buho/lechuza|hibou/chouette|gufo/civetta|eule|coruja
falcon|halcon|faucon|falco|falke|falcao
hawk|gavilan|epervier|sparviero|habicht|gaviao
shark|tiburon|requin|squalo||tubarao
dragon|dragon|dragon|drago|drache|dragao
butterfly|mariposa|papillon|farfalla|schmetterling|borboleta
bee|abeja|abeille||biene|abelha
cat|gato||gatto|katze|gato
dog|perro|chien||hund|cachorro
bird|pajaro|oiseau|uccello|vogel|passaro
raven/crow|cuervo|corbeau|corvo|rabe/krahe|corvo
whale|ballena|baleine|balena||baleia
dolphin|delfin|dauphin|delfino|delphin|golfinho
turtle|tortuga|tortue|tartaruga|schildkrote|tartaruga
deer|ciervo/venado|cerf|cervo|hirsch|cervo/veado
hummingbird|colibri|colibri|colibri|kolibri|colibri
sun|sol|soleil||sonne|sol
moon|luna|lune|luna|mond|lua
star|estrella|etoile|stella||estrela
sky|cielo|ciel|cielo|himmel|ceu
ocean/sea|oceano/mar|ocean/mer|oceano|ozean/meer|oceano/mar
river|rio|riviere/fleuve|fiume|fluss|rio
mountain|montana|montagne|montagna||montanha
fire|fuego|feu|fuoco|feuer|fogo
water|agua|eau|acqua|wasser|agua
earth|tierra|terre|terra|erde|terra
wind|viento||vento||vento
storm|tormenta|tempete/orage|tempesta|sturm|tempestade
thunder|trueno|tonnerre|tuono|donner|trovao
lightning|relampago/rayo|eclair|fulmine|blitz|relampago/raio
light|luz|lumiere|luce|licht|luz
shadow|sombra||ombra|schatten|sombra
night|noche|nuit|notte|nacht|noite
rose|rosa|rose|rosa|rose|rosa
flower|flor|fleur|fiore|blume|flor
tree|arbol|arbre|albero|baum|arvore
forest|bosque/selva|foret|foresta/bosco|wald|floresta
stone|piedra|pierre|pietra|stein|pedra
iron|hierro|fer|ferro|eisen|ferro
silver|plata|argent|argento|silber|prata
crown|corona|couronne|corona|krone|coroa
king|rey|roi||konig|rei
queen|reina|reine|regina|konigin|rainha
prince|principe|prince|principe|prinz|principe
angel|angel|ange|angelo|engel|anjo
heart|corazon|coeur|cuore|herz|coracao
soul|alma||anima|seele|alma
dream|sueno|reve|sogno|traum|sonho
spirit|espiritu|esprit|spirito|geist|espirito
freedom|libertad|liberte|liberta|freiheit|liberdade
wild|salvaje|sauvage|selvaggio|wild|selvagem
sweet|dulce|doux/douce|dolce|suss|doce
honey|miel|miel|miele|honig|mel
apple|manzana|pomme|mela|apfel|maca
lemon|limon|citron|limone|zitrone|limao
cherry|cereza|cerise|ciliegia|kirsche|cereja
snow|nieve|neige|neve|schnee|neve
ice|hielo|glace|ghiaccio|eis|gelo
rain|lluvia|pluie|pioggia|regen|chuva
island|isla|ile|isola|insel|ilha
garden|jardin|jardin|giardino|garten|jardim
castle|castillo|chateau|castello|schloss/burg|castelo
bridge|puente|pont|ponte|brucke|ponte
key|llave|cle|chiave|schlussel|chave
book|libro|livre|libro|buch|livro
friend|amigo|ami|amico|freund|amigo
mother|madre|mere|madre|mutter|mae
father|padre|pere|padre|vater|pai
diamond|diamante|diamant|diamante|diamant|diamante
pearl|perla|perle|perla|perle|perola
wing|ala|aile|ala|flugel|asa
arrow|flecha|fleche|freccia|pfeil|flecha
sword|espada|epee|spada|schwert|espada
shield|escudo|bouclier|scudo|schild|escudo
victory|victoria|victoire|vittoria|sieg|vitoria
joy|alegria|joie|gioia|freude|alegria
smile|sonrisa|sourire|sorriso|lacheln|sorriso
north|norte|nord|nord|nord|norte
summer|verano|ete||sommer|verao
winter|invierno|hiver|inverno|winter|inverno
blue|azul|bleu|blu/azzurro|blau|azul
red|rojo|rouge|rosso||vermelho
black|negro|noir|nero|schwarz|preto
white|blanco|blanc|bianco|weiss|branco
green|verde|vert|verde|grun|verde
gold|oro||oro|gold|ouro`;
const EQUIV = new Map();   // form → [{ concept, langs:Set }]
EQUIV_TABLE.split('\n').forEach((line, concept) => {
    const meaning = line.split('|')[0].split('/')[0];
    line.split('|').forEach((cell, li) => {
        for (const form of cell.split('/').filter((f) => f.length >= 3)) {
            const list = EQUIV.get(form) ?? [];
            const e = list.find((x) => x.concept === concept) ?? (list.push({ concept, meaning, langs: new Set() }), list[list.length - 1]);
            e.langs.add(LANGS[li]);
            EQUIV.set(form, list);
        }
    });
});
const langName = (set) => [...set].filter((l) => l !== 'English').join('/') || 'English';
/** a and b are different words with the same meaning in different common languages (or null). */
export function translationOf(a, b) {
    if (a === b) return null;
    for (const x of EQUIV.get(a) ?? []) {
        const y = (EQUIV.get(b) ?? []).find((e) => e.concept === x.concept);
        if (y) return { meaning: x.meaning, langA: langName(x.langs), langB: langName(y.langs), englishA: x.langs.has('English'), englishB: y.langs.has('English') };
    }
    return null;
}
const translationReason = (w, c, t) => {
    const W = w.toUpperCase(), C = c.toUpperCase(), M = t.meaning.toUpperCase();
    if (t.englishA) return `Same meaning: "${C}" is ${t.langB} for "${W}"`;
    if (t.englishB) return `Same meaning: "${W}" is ${t.langA} for "${C}"`;
    return `Same meaning: "${C}" (${t.langB}) and "${W}" (${t.langA}) both mean "${M}"`;
};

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
    if (W.squash === C.squash) return { score: 100, reason: 'Identical wording', why: { kind: 'identical' } };
    let best = 0, reason = '', why = null;
    const hit = (s, r, k) => { if (s > best) { best = s; reason = r; why = typeof k === 'string' ? { kind: k } : k; } };
    const wl = W.squash.length;

    // Metaphone alone is coarse for short words (TRINI/DORNO both "TRN"), so confirm with the sound-spelling.
    const soundJw = jaroWinkler(W.sound, C.sound);
    if (W.phon.length >= 2 && W.phon === C.phon) {
        if (W.sound === C.sound) hit(92, 'Sounds the same', 'sound-same');
        else if (soundJw >= 0.8) hit(84, 'Sounds similar', 'sound-similar');
    }

    const d = levenshtein(W.squash, C.squash);
    if (wl >= 4 && d === 1) hit(90, 'One letter different', 'one-letter');
    else if (wl >= 7 && d === 2) hit(80, 'Two letters different', 'two-letters');

    const weak = !W.distinctive.length;   // watched mark made only of common words
    if (containsSeq(C.core, W.core)) hit(weak ? 74 : C.core.length - W.core.length <= 1 ? 88 : 84, 'Contains your mark', 'contains');
    else if (wl >= 4 && C.squash.includes(W.squash)) hit(weak ? 70 : 82, 'Your mark is embedded in it', 'embedded');
    else if (C.squash.length >= 5 && containsSeq(W.core, C.core) && C.core.some((w) => !GENERIC.has(w))) {
        hit(C.core.length / W.core.length >= 0.5 ? 80 : 72, 'Is part of your mark', 'part-of');
    }

    const jw = jaroWinkler(W.squash, C.squash);
    const lenRatio = Math.min(wl, C.squash.length) / Math.max(wl, C.squash.length);
    if (wl >= 4 && lenRatio >= 0.7 && jw >= 0.9) hit(Math.round(60 + (jw - 0.9) * 300), 'Very similar spelling', 'spelling');
    if (W.phon.length >= 3 && C.phon.length >= 3) {
        const pj = jaroWinkler(W.phon, C.phon);
        if (pj >= 0.93 && lenRatio >= 0.7 && soundJw >= 0.8) hit(Math.round(66 + (pj - 0.93) * 200), 'Sounds similar', 'sound-similar');
    }

    // Shared distinctive word ("ZEPHYRA" in "ZEPHYRA SKIN LAB")
    for (const w of W.distinctive) {
        const wp = metaphone(w);
        for (let i = 0; i < C.core.length; i++) {
            const c = C.core[i];
            if (c === w) hit(W.core.length > 1 ? 78 : 86, `Shares the word "${w.toUpperCase()}"`, { kind: 'shared-word', word: w });
            else if (c.length >= 4 && wp.length >= 3 && C.tokPhon[i] === wp) {
                // KINETIQ (your whole mark) inside "KINETIC THRASH": same sound, spelled differently.
                const same = W.core.length === 1 && soundSpelling(c) === soundSpelling(w);
                hit(same ? 80 : 74, `"${c.toUpperCase()}" sounds like "${w.toUpperCase()}"`, { kind: 'word-sounds', word: w, other: c });
            }
            else if (w.length >= 4 && c.length >= 4 && levenshtein(w, c) === 1) {
                hit(w.length >= 5 ? 72 : 68, `"${c.toUpperCase()}" is one letter from "${w.toUpperCase()}"`, { kind: 'word-letter', word: w, other: c });
            }
        }
    }

    // Same meaning in another common language (LOBO ↔ WOLF, BLUE WOLF ↔ LOBO AZUL is caught word by word).
    const pairs = [];
    for (const w of W.core) for (const c of C.core) { const t = translationOf(w, c); if (t) pairs.push([w, c, t]); }
    // Common words (colours…) only help a whole-mark translation; they never trigger an alert alone.
    const strong = pairs.filter(([w]) => !GENERIC.has(w));
    if (strong.length) {
        const [w, c, t] = strong[0];
        const covered = W.core.every((x) => C.core.includes(x) || pairs.some(([pw]) => pw === x));
        const whole = covered && C.core.length <= W.core.length + 1;
        // whole mark translated: 84 · one-word mark inside a longer filing: 78 · one word of a longer mark: 72 (high sensitivity)
        hit(whole ? 84 : W.core.length === 1 ? 78 : 72, translationReason(w, c, t), { kind: 'translation', word: w, other: c, ...t, whole });
    }
    return { score: Math.min(best, 99), reason, why };
}

// ---------- Nice classes ----------
// Rough "coordinated classes": goods/services the USPTO often treats as related.
const RELATED_GROUPS = [
    [9, 42, 38, 35], [9, 41, 28], [42, 45], [25, 18, 14, 26, 24], [3, 5, 44, 21], [3, 25, 35], [5, 10, 44],
    [29, 30, 31, 32, 33, 43], [30, 35], [16, 41, 35], [36, 35], [8, 11, 20, 21], [7, 12, 37], [19, 37, 6], [1, 2, 4],
    [39, 35], [40, 1], [13, 28], [22, 23, 24], [27, 20, 24], [15, 41], [17, 19], [34, 35], [45, 41],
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
    const same = candClasses.find((c) => watchClasses.includes(c));
    if (same) return { factor: 1, relation: 'same', pair: [same, same] };
    for (const c of candClasses) for (const w of watchClasses) if (RELATED.get(w)?.has(c)) return { factor: 0.9, relation: 'related', pair: [w, c] };
    return { factor: 0.7, relation: 'other' };
}

export const SENSITIVITY = { high: 65, normal: 75, low: 85 };

/** Final decision for one watched mark vs one filing. */
export function assess(watch, cand) {
    const { score, reason, why } = markScore(watch.f, cand.f);
    if (!score) return null;
    const { factor, relation, pair } = classFactor(watch.classes, cand.classes);
    const final = Math.round(score * factor);
    const min = SENSITIVITY[watch.sensitivity] ?? SENSITIVITY.normal;
    if (final < min) return null;
    return { score: final, raw: score, reason, why, relation, pair, level: final >= 88 ? 'high' : final >= 78 ? 'medium' : 'low' };
}
