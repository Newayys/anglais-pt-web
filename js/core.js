'use strict';
/* Anglais PT (web) : données, progression, récompenses, audio. */

// ---------- Utilitaires ----------
const $ = (sel, el = document) => el.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = t => { const s = Math.max(0, Math.round(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);

const DayKey = {
  key(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
  date(k) { const p = k.split('-').map(Number); return p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : null; },
  between(a, b) { const da = this.date(a), db = this.date(b); return da && db ? Math.round((db - da) / 86400000) : 0; },
  add(k, n) { const d = this.date(k); d.setDate(d.getDate() + n); return this.key(d); },
  label(k) { const d = this.date(k); return d ? d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : k; }
};

// SHA-1 (pour retrouver les voix enregistrées v_<sha1[:12]>.mp3)
function sha1hex(str) {
  const bytes = new TextEncoder().encode(str);
  const ml = bytes.length * 8;
  const withPad = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
  withPad.set(bytes); withPad[bytes.length] = 0x80;
  const dv = new DataView(withPad.buffer);
  dv.setUint32(withPad.length - 4, ml >>> 0); dv.setUint32(withPad.length - 8, Math.floor(ml / 2 ** 32));
  let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
  const w = new Uint32Array(80);
  const rol = (x, n) => (x << n) | (x >>> (32 - n));
  for (let off = 0; off < withPad.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 80; i++) w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) { f = (b & c) | (~b & d); k = 0x5A827999; }
      else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
      else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
      else { f = b ^ c ^ d; k = 0xCA62C1D6; }
      const t = (rol(a, 5) + f + e + k + w[i]) >>> 0;
      e = d; d = c; c = rol(b, 30) >>> 0; b = a; a = t;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
  }
  return [h0, h1, h2, h3, h4].map(x => x.toString(16).padStart(8, '0')).join('');
}

// ---------- Contenu ----------
const Labels = {
  types: { M: 'Décision', I: 'Innovation', P: 'Tendance', T: 'Débat ou tribune' },
  themes: [['tech', 'IA & tech'], ['social', 'Réseaux sociaux'], ['climat', 'Climat & énergie'], ['usa', 'États-Unis'], ['uk', 'Royaume-Uni'], ['societe', 'Société & travail'], ['espace', 'Espace']],
  theme(k) { const t = this.themes.find(x => x[0] === k); return t ? t[1] : k; },
  phonoOrder: ['stress', 'ed', 'th', 'h', 's'],
  deckOrder: ['boite', 'synA', 'synB', 'synC', 'pieges', 'tech', 'social', 'climat', 'societe', 'politique', 'espace'],
  deckIcon: { synA: '📝', synB: '🔗', synC: '📊', boite: '🧰', pieges: '⚠️', tech: '🤖', social: '💬', climat: '🌿', societe: '👥', politique: '🏛️', espace: '✨', journal: '📰' }
};

const C = {}; // contenu chargé
async function loadContent() {
  const names = ['subjects', 'plans', 'news', 'oral-extra', 'creatures', 'vocab', 'grammar', 'essays', 'infographics'];
  const res = await Promise.all(names.map(n => fetch(`data/${n}.json`).then(r => r.json())));
  C.subjects = res[0].sort((a, b) => a.id.localeCompare(b.id));
  C.plans = res[1]; C.news = res[2]; C.extra = res[3]; C.creatures = res[4];
  C.vocab = res[5]; C.grammar = res[6]; C.essays = res[7].sort((a, b) => b.year - a.year); C.infographics = res[8];
  try { C.voiceKeys = new Set(await fetch('voices/index.json').then(r => r.json())); } catch { C.voiceKeys = new Set(); }
}
C.subject = id => C.subjects.find(s => s.id === id);
C.plan = s => C.plans.plans[s.ty] || C.plans.plans.P;
C.palier = n => C.extra.paliers[clamp(n - 1, 0, C.extra.paliers.length - 1)];
C.audioURL = id => `audio/${id}.mp3`;

// ---------- Stockage ----------
const Store = {
  load(key, def) { try { const v = JSON.parse(localStorage.getItem('apt.' + key)); return v ? Object.assign(def(), v) : def(); } catch { return def(); } },
  save(key, v) { try { localStorage.setItem('apt.' + key, JSON.stringify(v)); } catch (e) { console.warn(e); } }
};
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ---------- Récompenses ----------
const WritingKinds = {
  synthese: { label: 'Synthèse (écrit A)', range: [450, 500], minutes: 180, titleCounts: true, xp: 45 },
  essay: { label: 'Essay (écrit B)', range: [200, 220], minutes: 50, titleCounts: false, xp: 25 },
  contraction: { label: 'Contraction (écrit B)', range: [117, 143], minutes: 60, titleCounts: false, xp: 20 },
  intro: { label: 'Titre + introduction (exercice court)', range: [40, 80], minutes: 20, titleCounts: true, xp: 10 }
};

// Une activité : { kind, ...params }
const Activity = {
  baseXP(a) {
    switch (a.kind) {
      case 'listenSubject': return 8;
      case 'session': return 20 + 4 * a.palier + (a.success ? 15 : 0);
      case 'interviewAnswer': return 6;
      case 'phonoWord': return 2;
      case 'listenNews': return 8;
      case 'readMethod': return 4;
      case 'shadowing': return 6;
      case 'vocabAnswer': return 2;
      case 'grammarAnswer': return 3;
      case 'writing': return WritingKinds[a.wk].xp;
      case 'mines': return 35;
    }
    return 0;
  },
  repeatKey(a) {
    switch (a.kind) {
      case 'listenSubject': return 'listen-' + a.id;
      case 'session': return 'session-' + a.palier;
      case 'interviewAnswer': return 'interview';
      case 'phonoWord': return 'phono-' + a.cat;
      case 'listenNews': return 'news-' + a.id;
      case 'readMethod': return 'method-' + a.id;
      case 'shadowing': return 'shadow-' + a.id;
      case 'vocabAnswer': return 'vocab';
      case 'grammarAnswer': return 'grammar';
      case 'writing': return 'writing-' + a.wk;
      case 'mines': return 'mines';
    }
  },
  counterKey(a) {
    switch (a.kind) {
      case 'phonoWord': return 'phono-' + a.cat;
      case 'interviewAnswer': return 'interview';
      case 'listenNews': return 'news';
      case 'mines': return 'mines';
      case 'writing': return a.wk === 'synthese' ? 'writing-synthese' : (a.wk === 'intro' ? null : 'writing-b');
      case 'session': return 'session';
    }
    return null;
  },
  isWeak(a) { return a.kind === 'phonoWord' || a.kind === 'shadowing' || (a.kind === 'vocabAnswer' && a.spoken); },
  freeRepeats(a) { return { phonoWord: 12, interviewAnswer: 6, session: 2, vocabAnswer: 40, grammarAnswer: 30, writing: 3 }[a.kind] || 1; },
  label(a) {
    switch (a.kind) {
      case 'listenSubject': return "Écoute d'un sujet";
      case 'session': return `Séance palier ${a.palier}` + (a.success ? ' réussie' : '');
      case 'interviewAnswer': return "Question d'entretien";
      case 'phonoWord': return 'Prononciation';
      case 'listenNews': return 'Journal écouté';
      case 'readMethod': return 'Méthode';
      case 'shadowing': return 'Shadowing';
      case 'vocabAnswer': return a.spoken ? 'Mot dit à voix haute' : 'Mot de vocabulaire';
      case 'grammarAnswer': return 'Grammaire';
      case 'writing': return WritingKinds[a.wk].label;
      case 'mines': return 'Oral Mines-Télécom';
    }
  }
};

const Rewards = {
  xpPerBooster: 40,
  streakMilestones: [3, 7, 14, 30, 60, 100],
  copiesToEvolve: [2, 4],
  xp(a, repeatIndex, doubled) {
    let v = Activity.baseXP(a);
    if (Activity.isWeak(a)) v *= 2;
    const extra = repeatIndex - (Activity.freeRepeats(a) - 1);
    if (extra > 0) v /= 2 ** extra;
    if (doubled) v *= 2;
    return Math.round(v);
  },
  level(xp) { let level = 1, floor = 0, step = 100; while (xp >= floor + step) { floor += step; level++; step += 100; } return { level, current: xp - floor, next: step }; },
  rarityRoll(r) { return r < 0.05 ? 'legendary' : r < 0.30 ? 'rare' : 'common'; },
  openBooster(creatures, owned) {
    const picked = [], newIDs = new Set();
    for (let i = 0; i < 3; i++) {
      const rarity = this.rarityRoll(Math.random());
      let pool = creatures.filter(c => c.rarity === rarity && !picked.includes(c));
      if (!pool.length) pool = creatures.filter(c => !picked.includes(c));
      const unseen = pool.filter(c => !(owned[c.id] > 0));
      const src = (unseen.length && Math.random() < 0.6) ? unseen : pool;
      if (!src.length) continue;
      const c = pick(src);
      picked.push(c);
      if (!(owned[c.id] > 0)) newIDs.add(c.id);
    }
    const bonus = Math.random();
    return { creatures: picked, newIDs, joker: bonus < 0.12, doubleXP: bonus >= 0.12 && bonus < 0.27 };
  },
  wpm(transcript, seconds) {
    if (seconds < 20) return null;
    const words = transcript.trim().split(/\s+/).filter(Boolean).length;
    return words ? words / (seconds / 60) : null;
  }
};

// ---------- Progression ----------
const defProgress = () => ({
  totalXP: 0, xpByDay: {}, dailyGoal: 50, streak: 0, bestStreak: 0, lastGoalDay: null, jokers: 1,
  boosterGauge: 0, boostersToOpen: 1, collection: {}, doubleXPUntil: 0, palier: 1, sessions: [], subjects: {},
  repeatsDay: '', repeats: {}, recent: [], milestonesGiven: [], counters: {}, stages: {}
});

const P = {
  state: Store.load('progress', defProgress),
  listeners: [],
  save() { Store.save('progress', this.state); },
  reset() { this.state = defProgress(); this.save(); },
  get today() { return DayKey.key(); },
  get todayXP() { return this.state.xpByDay[this.today] || 0; },
  get goalProgress() { return Math.min(1, this.todayXP / Math.max(1, this.state.dailyGoal)); },
  get doubleXPActive() { return (this.state.doubleXPUntil || 0) > Date.now(); },
  get currentStreak() {
    const last = this.state.lastGoalDay; if (!last) return 0;
    const gap = DayKey.between(last, this.today);
    if (gap <= 1) return this.state.streak;
    return (gap - 1) <= this.state.jokers ? this.state.streak : 0;
  },
  get level() { return Rewards.level(this.state.totalXP); },
  status(id) { return Object.assign({ listens: 0, done: false, review: false, unlocked: false }, this.state.subjects[id] || {}); },
  setStatus(id, s) { this.state.subjects[id] = s; },
  successes(p) { return this.state.sessions.filter(s => s.palier === p && s.success).length; },
  get canLevelUpPalier() { return this.state.palier < 5 && this.successes(this.state.palier) >= 3; },

  record(a) {
    const s = this.state;
    if (s.repeatsDay !== this.today) { s.repeatsDay = this.today; s.repeats = {}; }
    const k = Activity.repeatKey(a);
    const n = s.repeats[k] || 0;
    s.repeats[k] = n + 1;
    const ck = Activity.counterKey(a);
    if (ck) s.counters[ck] = (s.counters[ck] || 0) + 1;
    return this.addXP(Rewards.xp(a, n, this.doubleXPActive), Activity.label(a));
  },
  addXP(xp, label) {
    const s = this.state, before = this.todayXP;
    s.totalXP += xp;
    s.xpByDay[this.today] = (s.xpByDay[this.today] || 0) + xp;
    s.recent.unshift({ label, xp, date: Date.now() });
    s.recent = s.recent.slice(0, 30);
    let boosters = 0;
    s.boosterGauge += xp;
    while (s.boosterGauge >= Rewards.xpPerBooster) { s.boosterGauge -= Rewards.xpPerBooster; boosters++; }
    let goal = false;
    if (before < s.dailyGoal && this.todayXP >= s.dailyGoal) { goal = true; boosters += 1 + this.registerGoalDay(); }
    s.boostersToOpen += boosters;
    this.save();
    const gain = { xp, label, boosters, goal };
    if (xp > 0) UI.toast(gain);
    return gain;
  },
  registerGoalDay() {
    const s = this.state, day = this.today;
    if (s.lastGoalDay) {
      const gap = DayKey.between(s.lastGoalDay, day);
      if (gap === 0) return 0;
      if (gap === 1) s.streak++;
      else if (gap - 1 <= s.jokers) { s.jokers -= gap - 1; s.streak++; }
      else { s.streak = 1; s.milestonesGiven = []; }
    } else s.streak = 1;
    s.lastGoalDay = day;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    let extra = 0;
    for (const m of Rewards.streakMilestones) {
      if (s.streak >= m && !s.milestonesGiven.includes(m)) { s.milestonesGiven.push(m); extra++; if (m >= 7) s.jokers++; }
    }
    return extra;
  },
  openBooster() {
    const s = this.state;
    if (s.boostersToOpen <= 0) return null;
    const r = Rewards.openBooster(C.creatures, s.collection);
    s.boostersToOpen--;
    for (const c of r.creatures) { s.collection[c.id] = (s.collection[c.id] || 0) + 1; if (!s.stages[c.id]) s.stages[c.id] = 1; }
    if (r.joker) s.jokers++;
    if (r.doubleXP) s.doubleXPUntil = Date.now() + 20 * 60 * 1000;
    this.save();
    return r;
  },
  setDailyGoal(x) { this.state.dailyGoal = x; this.save(); },
  markListened(id) { const s = this.status(id); s.listens++; this.setStatus(id, s); this.record({ kind: 'listenSubject', id }); },
  toggleReview(id) { const s = this.status(id); s.review = !s.review; this.setStatus(id, s); this.save(); },
  // Coché à la main : pas d'XP, et le texte reste verrouillé.
  toggleDone(id) { const s = this.status(id); s.done = !s.done; this.setStatus(id, s); this.save(); },
  unlockText(id) { const s = this.status(id); s.unlocked = true; this.setStatus(id, s); this.save(); },
  logSession(log) {
    this.state.sessions.unshift(log);
    const s = this.status(log.subjectID); s.done = true; s.unlocked = true; this.setStatus(log.subjectID, s);
    let gain = this.record({ kind: 'session', palier: log.palier, success: log.success });
    if (log.wpm && log.wpm >= 115 && log.wpm <= 165) {
      this.state.counters.wpm = (this.state.counters.wpm || 0) + 1;
      gain = this.addXP(10, `Bon débit (${Math.round(log.wpm)} mots/min)`);
    }
    return gain;
  },
  levelUpPalier() { if (!this.canLevelUpPalier) return; this.state.palier++; this.state.boostersToOpen++; this.save(); },
  stage(c) { return this.state.stages[c.id] || 0; },
  evolve(c) {
    const s = this.stage(c); if (s < 1 || s >= 3) return;
    this.state.stages[c.id] = s + 1; this.save();
    this.addXP(20 * s, `${c.names[s]} a évolué`);
  }
};

// ---------- Vocabulaire (répétition espacée) ----------
const SRS = {
  // Un mot raté revient le lendemain ; un mot su un peu moins souvent, mais toujours dans les 10 jours.
  intervals: [0, 1, 2, 3, 5, 7, 10], newPerSession: 8, maxPerSession: 20, keepPerSession: 5,
  key(deck, w) { return `${deck}|${w.en}`; },
  answer(st, correct, today) {
    st = Object.assign({ box: 0, due: '', seen: 0, misses: 0 }, st);
    st.seen++;
    const early = st.box > 0 && st.due > today, failedToday = st.box === 1 && st.last === today;
    if (!correct) { st.box = 1; st.misses++; }
    else if (failedToday) { /* rattrapé dans la même séance : il revient quand même demain */ }
    else if (!early) st.box = Math.min(this.intervals.length - 1, Math.max(1, st.box) + 1);
    st.last = today;
    st.due = DayKey.add(today, this.intervals[st.box]);
    return st;
  },
  isDue(st, today) { return st.box > 0 && st.due <= today; }
};

const defStudy = () => ({ words: {}, grammarBest: {}, grammarMisses: {}, journalWords: [] });
const S = {
  state: Store.load('study', defStudy),
  save() { Store.save('study', this.state); },
  get today() { return DayKey.key(); },
  get allDecks() {
    const d = Object.assign({}, C.vocab);
    if (this.state.journalWords.length) d.journal = { title: 'Mots du journal', icon: 'newspaper', words: this.state.journalWords };
    return d;
  },
  answer(card, correct) { this.state.words[card.id] = SRS.answer(this.state.words[card.id], correct, this.today); this.save(); },
  session(deck, extra = false) {
    const decks = this.allDecks, today = this.today, states = this.state.words;
    const keys = deck ? [deck] : [...Labels.deckOrder, 'journal'].filter(k => decks[k]);
    const due = [], known = [], fresh = [];
    for (const k of keys) {
      const f = [];
      for (const w of (decks[k]?.words || [])) {
        const c = { deck: k, word: w, id: SRS.key(k, w) };
        const st = states[c.id];
        if (!(st && st.box > 0)) f.push(c);
        else if (SRS.isDue(st, today)) due.push(c);
        else if (extra || st.last !== today) known.push(c);
      }
      fresh.push(f);
    }
    // Les mots ratés d'abord, puis les plus en retard.
    due.sort((a, b) => (states[a.id].box === 1 ? 0 : 1) - (states[b.id].box === 1 ? 0 : 1) || (states[a.id].due || '').localeCompare(states[b.id].due || ''));
    // Mots nouveaux : un par paquet à tour de rôle, pour mélanger oral et synthèse.
    const news = [];
    for (let i = 0; fresh.some(f => i < f.length); i++) for (const f of fresh) if (f[i]) news.push(f[i]);
    const dueCut = due.slice(0, SRS.maxPerSession - Math.min(3, news.length));
    const newCut = extra ? [] : news.slice(0, Math.min(SRS.newPerSession, SRS.maxPerSession - dueCut.length));
    // Entretien : quelques mots déjà sus, vus il y a le plus longtemps.
    const room = extra ? 12 : Math.min(SRS.keepPerSession, SRS.maxPerSession - dueCut.length - newCut.length);
    const keep = shuffle(known).sort((a, b) => (states[a.id].last || '').localeCompare(states[b.id].last || '')).slice(0, Math.max(0, room));
    return shuffle([...dueCut, ...newCut, ...keep]);
  },
  // Anciennes dates calculées avec des délais plus longs (jusqu'à 32 jours) : on les rapproche.
  migrate() {
    if (this.state.srs === 2) return;
    const old = [0, 1, 2, 4, 8, 16, 32];
    for (const st of Object.values(this.state.words)) if (st.box > 0 && st.due) { st.last = st.last || DayKey.add(st.due, -old[st.box]); st.due = DayKey.add(st.last, SRS.intervals[st.box]); }
    this.state.srs = 2; this.save();
  },
  hasJournalWord(w) { return this.state.journalWords.some(x => x.en === w.en); },
  addJournalWords(ws) { for (const w of ws) if (!this.hasJournalWord(w)) this.state.journalWords.push(w); this.save(); },
  dueCount(deck) { return Object.entries(this.state.words).filter(([k, v]) => (!deck || k.startsWith(deck + '|')) && SRS.isDue(v, this.today)).length; },
  learned(deck) { return Object.entries(this.state.words).filter(([k, v]) => k.startsWith(deck + '|') && v.box >= 3).length; },
  started(deck) { return Object.entries(this.state.words).filter(([k, v]) => k.startsWith(deck + '|') && v.box > 0).length; },
  recordGrammar(id, score, misses) {
    this.state.grammarBest[id] = Math.max(this.state.grammarBest[id] || 0, score);
    this.state.grammarMisses[id] = (this.state.grammarMisses[id] || 0) + misses;
    this.save();
  }
};

S.migrate();

const Match = {
  words(s, extra = "'") { return String(s || '').toLowerCase().replace(/’/g, "'").split(extra === "'-" ? /[^\p{L}'\-]+/u : /[^\p{L}']+/u).filter(Boolean); },
  spoken(en) { return en.split(' (')[0].split(' / ')[0].trim(); },
  // Mots qui se prononcent pareil (ou variantes d'écriture) : la reconnaissance en écrit un au hasard.
  same: Object.fromEntries([['three', '3'], ['eight', '8', 'ate'], ['four', '4', 'for'], ['one', '1', 'won'], ['two', '2', 'too'], ['zero', '0'],
    ["country's", 'countries', 'countrys'], ['allowed', 'aloud'], ['banned', 'band'], ['hair', 'hare'], ['air', 'heir'], ['raise', 'rays', 'raze'], ['raised', 'razed'],
    ['behaviour', 'behavior'], ['labour', 'labor'], ['ageing', 'aging'], ['polarisation', 'polarization'], ['percent', '%'], ['sum', 'some'], ['cost', 'kost'], ['rose', 'rows'],
    ['sought', 'sort'], ['through', 'thru'], ['programme', 'program']].flatMap(g => g.map(w => [w, g[0]]))),
  norm(s) {
    return String(s || '').toLowerCase().replace(/’/g, "'").replace(/\b([a-z])\.(?=[a-z]\b|\s|$)/g, '$1').replace(/%/g, ' % ')
      .split(/[^\p{L}\p{N}'%]+/u).map(w => w.replace(/^'+|'+$/g, '')).filter(Boolean).map(w => this.same[w] || w);
  },
  // Vrai si le mot est dans la phrase entendue, même coupé en deux (« chat bot » pour « chatbot »).
  inHeard(word, heard, max = 3) {
    for (let i = 0; i < heard.length; i++) { let j = ''; for (let n = 0; n < max && i + n < heard.length; n++) { j += heard[i + n]; if (j === word) return true; } }
    return false;
  },
  all(target, heard) { return target.length > 0 && (this.inHeard(target.join(''), heard, 6) || target.every(w => this.inHeard(w, heard))); },
  vocab(heard, expected) {
    const skip = new Set(['to', 'two', 'a', 'an', 'the', 'of', 'sb', 'something', 'someone']);
    return this.all(this.norm(this.spoken(expected)).filter(w => !skip.has(w)), this.norm(heard));
  },
  // Mots qui comptent vraiment : le premier d'une paire (think. sink) et, dans une phrase, le verbe en -s.
  phonoTarget(expected, cat) {
    const t = this.norm(expected.split('. ')[0]);
    const s = cat === 's' && t.length > 1 ? t.filter(w => /s$/.test(w)) : [];
    return s.length ? s : t;
  },
  phono(heard, expected, cat) { return this.all(this.phonoTarget(expected, cat), this.norm(heard)); },
  // Explique ce qui a été entendu à la place, quand l'erreur est nette.
  phonoHint(hyps, expected, cat) {
    const h = hyps.flatMap(x => this.norm(x)), t = this.phonoTarget(expected, cat).slice(-1)[0], pair = this.norm(expected.split('. ')[1] || '')[0];
    if (!h.length || !t) return '';
    if (pair && h.includes(pair)) return `On entend « ${pair} » à la place de « ${t} ».`;
    if (cat === 's') { const b = [t.replace(/'?s$/, ''), t.replace(/es$/, '')].find(x => h.includes(x)); if (b) return `On entend « ${b} » : le -s final ne passe pas.`; }
    if (cat === 'ed') { const b = [t.replace(/ed$/, ''), t.replace(/d$/, '')].find(x => h.includes(x)); if (b) return `On entend « ${b} » : le -ed final ne passe pas.`; }
    return '';
  }
};

// ---------- Écrits ----------
const Checklists = {
  synthese: ['Un titre personnel, qui ne recopie pas la question', "Une introduction courte qui présente le dossier et pose une problématique", '2 ou 3 parties problématisées (pas de plan oui/non ni avantages/inconvénients)', "Chaque paragraphe s'ouvre sur son idée principale", "Les 5 documents sont cités, et l'image est analysée", 'Aucune opinion personnelle, aucun copier-coller des documents', 'Une conclusion sans pronostic', 'Le nombre de mots, titre compris, est indiqué à la fin'],
  essay: ["J'ai noté mes idées AVANT de lire le texte", 'Intro en 3 phrases (40 à 50 mots) : accroche, reformulation, annonce', "Un paragraphe par idée, ouvert par sa phrase-clé, avec un exemple précis (nom, date, pays)", 'Je réponds vraiment à la question, avec des nuances', 'Pas de we ni de you, pas de registre familier', 'Conclusion qui répond puis ouvre (sans To conclude, Finally, In a nutshell)', 'Nombre de mots indiqué (200 à 220)'],
  contraction: ["J'ai repéré la thèse et la progression du texte français", "Je suis l'ordre du texte, sans ajouter d'idée ni d'exemple", 'Je reformule en anglais, sans traduire mot à mot', 'Connecteurs logiques entre les idées', 'Nombre de mots indiqué (130 ± 10 %)']
};
Checklists.intro = Checklists.synthese;

const SyntheseSubjects = ['2025 · Sleeper trains across Europe and beyond: the future of traveling?', '2024 · Wearable technology in sport and health', '2023 · The Commonwealth Games and the Commonwealth', '2021 · Space exploration', 'Sujet libre (un dossier de ton prof)'];

const WritingCheck = {
  wordCount(s) { return (s || '').split(/[\s—]+/).filter(t => /[\p{L}\p{N}]/u.test(t)).length; },
  total(d) { return this.wordCount(d.body) + (WritingKinds[d.kind].titleCounts ? this.wordCount(d.title) : 0); },
  docs(text) { const l = (text || '').toLowerCase(), f = new Set(); for (let n = 1; n <= 5; n++) if (new RegExp(`\\b(document|doc\\.?)\\s*${n}\\b`).test(l)) f.add(n); return f; },
  rules: [
    ['\\bto what extend\\b', '« to what extent » (avec un t)'],
    ['\\bthe problematic\\b', '« problematic » est un adjectif : dis « the issue » ou « the question »'],
    ['\\binformations\\b', '« information » est indénombrable'],
    ['\\badvices\\b', '« advice » est indénombrable'],
    ['\\bresearches\\b', '« research » est indénombrable'],
    ['\\bscientifics\\b', '« scientists »'],
    ['\\bpersons\\b', '« people »'],
    ['\\bpoliticals\\b', '« politicians »'],
    ['\\bsocial medias\\b', '« social media », sans s'],
    ['\\bthe medias\\b', '« the media »'],
    ['\\bdepends? of\\b', '« depend on »'],
    ['\\bresponsible of\\b', '« responsible for »'],
    ['\\bsince [a-z0-9 ]+ ago\\b', '« for + durée » ou « since + date », jamais « since … ago »'],
    ['\\bsince (few|several|many|\\d+) (years|months|decades)\\b', 'durée : « for … years », pas « since »'],
    ['\\bas says (the )?(document|doc)', '« as document 1 says » ou « according to document 1 »'],
    ['\\bthe nasa\\b', '« NASA », sans article'],
    ['\\bfutur\\b', '« the future »'],
    ['\\ban? (infography|photography|graphic)\\b', '« an infographic », « a photograph », « a graph »'],
    ['\\ballows? to\\b', '« allow someone to do » ou « make it possible to »'],
    ['\\bcan (\\w+s)\\b', 'après « can », base verbale sans -s'],
    ['\\bwill to\\b', '« will » + base verbale, sans « to »'],
    ['\\beconomical\\b', '« economic » (lié à l\'économie) ; « economical » = économe'],
    ['\\bactually\\b', '« actually » = en fait ; « actuellement » = currently'],
    ['\\b(gonna|wanna|way better|stuff)\\b', 'registre familier'],
    ['\\bin a nutshell\\b', "formule de conclusion que le jury n'aime pas"],
    ['\\bon the one hand\\b', 'usé selon le jury : préfère « While… » ou « Admittedly… »']
  ],
  essayOnly: [['\\b(we|you|our|your)\\b', 'pas de « we » ni de « you » dans l\'essay'], ['\\b(to conclude|finally)\\b', 'le jury déconseille ces formules de conclusion']],
  issues(text, kind) {
    const lower = ' ' + (text || '').toLowerCase() + ' ';
    const out = [];
    const okCan = ['is', 'has', 'was', 'this', 'us', 'its', 'access', 'focus', 'process', 'discuss', 'address', 'always', 'perhaps'];
    for (const [p, advice] of [...this.rules, ...(kind === 'essay' ? this.essayOnly : [])]) {
      const m = lower.match(new RegExp(p));
      if (!m) continue;
      if (p.startsWith('\\bcan ') && okCan.includes(m[0].replace('can ', ''))) continue;
      out.push({ match: m[0].trim(), advice });
    }
    return out;
  },
  prompt(d) {
    const k = WritingKinds[d.kind];
    const bareme = d.kind === 'essay' ? "le barème de l'essay de l'écrit B de la banque PT (/20 : langue 12, structure 4, contenu 4)"
      : d.kind === 'contraction' ? "les attentes de la contraction de l'écrit B de la banque PT (130 mots ± 10 %, fidélité au texte, langue)"
        : "le barème de l'écrit A de la banque PT (/50 : langue 20, méthode 15, compréhension-restitution 15)";
    return `Corrige mon ${k.label} selon ${bareme}. Donne une note estimée, les 5 fautes de langue les plus graves avec la correction, et 3 conseils de méthode.\nSujet : ${d.prompt}\nNombre de mots : ${this.total(d)}\n${d.title ? 'Titre : ' + d.title + '\n' : ''}\n${d.body}`;
  }
};

const W = {
  drafts: Store.load('writing', () => ({ list: [] })).list,
  save() { Store.save('writing', { list: this.drafts }); },
  get(id) { return this.drafts.find(d => d.id === id); },
  create(kind, prompt) { const d = { id: uid(), kind, prompt, title: '', body: '', started: Date.now(), finished: null }; this.drafts.unshift(d); this.save(); return d; },
  remove(id) { this.drafts = this.drafts.filter(d => d.id !== id); this.save(); }
};

const Misc = { state: Store.load('misc', () => ({ essayIdeas: {}, reminders: { morning: 7, evening: 19 } })), save() { Store.save('misc', this.state); } };

// ---------- Journal ----------
const Journal = {
  base: 'https://raw.githubusercontent.com/Newayys/anglais-pt-journal/main/',
  index: null, days: {}, loading: false, error: null, lastCheck: 0, wordMap: {},
  cacheLoad() {
    try {
      const c = JSON.parse(localStorage.getItem('apt.journal') || 'null');
      if (c) { this.index = c.index; this.days = c.days || {}; this.buildWordMap(); }
    } catch { }
  },
  cacheSave() { try { localStorage.setItem('apt.journal', JSON.stringify({ index: this.index, days: this.days })); } catch { } },
  buildWordMap() {
    this.wordMap = {};
    for (const d of this.index?.days || []) for (const w of d.words || []) {
      const m = w.match(/v_([0-9a-f]{12})\.mp3$/); if (m) this.wordMap[m[1]] = this.base + w;
    }
  },
  get list() { return (this.index?.days || []).slice(0, 14).filter(r => this.days[r.date]); },
  get latest() { const l = this.list; return l.length ? this.days[l[0].date] : null; },
  audioURL(date) { const r = (this.index?.days || []).find(d => d.date === date); return r ? this.base + r.audio : null; },
  api: 'https://api.github.com/repos/Newayys/anglais-pt-journal/contents/',
  note: null,
  // Un fichier du journal : GitHub « raw » d'abord, l'API GitHub ensuite (autre adresse, utile si raw est bloqué).
  // Le service worker marque « x-apt-offline » une vieille copie servie faute de réseau : on ne la prend pas pour une réponse fraîche.
  // Sans délai maximum, une requête qui ne répond jamais bloquait le journal sur « Téléchargement… ».
  async timed(url, opts = {}, ms = 15000) {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(url, { ...opts, signal: ac.signal }); if (/\.json/.test(url)) await r.clone().text(); return r; }
    finally { clearTimeout(t); }
  },
  async get(path, skipRaw = false) {
    // Si raw n'a pas répondu une fois pendant cette recherche, on passe directement par l'API.
    if (!this.viaApi && !(skipRaw && this.rawDown)) try {
      const r = await this.timed(this.base + path + '?t=' + Date.now(), { cache: 'no-store' });
      if (r.ok && !r.headers.get('x-apt-offline')) { if (path === 'index.json') this.setRawDown(false); return r; }
    } catch { }
    if (path === 'index.json') this.setRawDown(true);
    const r = await this.timed(this.api + path + '?ref=main&t=' + Date.now(), { headers: { Accept: 'application/vnd.github.raw' }, cache: 'no-store' }, 30000);
    if (!r.ok) throw new Error(r.status);
    this.viaApi = true;
    // Copie gardée sous l'adresse raw : le lecteur la retrouve même si raw reste bloqué.
    if ('caches' in window) { const cl = r.clone(); caches.open('apt-runtime').then(c => c.put(this.base + path, cl)).catch(() => { }); }
    return r;
  },
  // Sur l'iPhone d'Antoine, raw.githubusercontent.com ne répond pas (constaté le 2026-12-28/29) : on s'en souvient pour l'audio.
  rawDown: localStorage.getItem('apt.rawDown') === '1',
  setRawDown(v) { this.rawDown = v; try { localStorage.setItem('apt.rawDown', v ? '1' : '0'); } catch { } },
  // Audio d'une édition, en copie locale : cache hors ligne d'abord, sinon raw (si joignable) puis l'API GitHub.
  async audioBlob(url) {
    if ('caches' in window) { const h = await caches.open('apt-runtime').then(c => c.match(url)).catch(() => null); if (h) return h.blob(); }
    const r = await this.get(url.slice(this.base.length), true);
    return r.blob();
  },
  async refresh(force) {
    // Une recherche restée bloquée plus d'une minute (appli endormie par iOS) ne doit pas empêcher la suivante.
    if (this.loading && Date.now() - this.loadStart < 60 * 1000) return;
    if (!force && Date.now() - this.lastCheck < 15 * 60 * 1000) return;
    this.loading = true; this.loadStart = Date.now(); this.error = null; this.note = null; this.viaApi = false; UI.refresh();
    try {
      const index = await (await this.get('index.json')).json();
      let added = 0;
      for (const ref of index.days.slice(0, 14)) {
        if (this.days[ref.date]) continue;
        try { this.days[ref.date] = await (await this.get(ref.data)).json(); added++; } catch { }
      }
      const keep = new Set(index.days.slice(0, 14).map(d => d.date));
      for (const k of Object.keys(this.days)) if (!keep.has(k)) delete this.days[k];
      this.index = index; this.buildWordMap(); this.cacheSave();
      const hm = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      this.note = (added ? `${added} nouvelle${added > 1 ? 's' : ''} édition${added > 1 ? 's' : ''} téléchargée${added > 1 ? 's' : ''}` : 'Aucune nouvelle édition pour l\'instant') + ` (vérifié à ${hm}).`;
      // Pré-charge l'audio de la dernière édition pour l'écoute hors ligne.
      if (index.days[0] && 'caches' in window) {
        const a = index.days[0].audio;
        if (this.viaApi) this.get(a).catch(() => { });
        else caches.open('apt-runtime').then(c => c.add(this.base + a)).catch(() => { });
      }
    } catch (e) {
      this.error = (this.latest ? "Impossible de joindre GitHub pour chercher une nouvelle édition. " : "Le journal n'a pas pu être téléchargé. ") + "Vérifie ta connexion, ou essaie en 4G si tu es en Wi-Fi.";
    }
    this.loading = false; this.lastCheck = Date.now(); UI.refresh();
  }
};
Journal.cacheLoad();

// ---------- Audio ----------
const VoiceBank = {
  key(text) { return sha1hex(String(text).trim()).slice(0, 12); },
  url(text) {
    const k = this.key(text);
    if (C.voiceKeys.has(k)) return `voices/v_${k}.mp3`;
    return Journal.wordMap[k] || null;
  },
  has(text) { return !!this.url(text); }
};

// iOS choisit la sortie du son selon ce type. « playback » pour écouter, « auto » pour laisser le micro s'ouvrir.
function setAudioSession(type) {
  try { if (navigator.audioSession && navigator.audioSession.type !== type) navigator.audioSession.type = type; } catch { }
}

const Speaker = {
  el: new Audio(),
  say(text) {
    const u = VoiceBank.url(text);
    if (!u) return false;
    Player.pauseForVoice(); setAudioSession('playback');
    this.el.pause(); this.el.src = u; this.el.currentTime = 0;
    this.el.play().catch(() => { });
    return true;
  },
  sayThen(first, second, delay = 2200) {
    if (this.say(first)) setTimeout(() => this.say(second), delay); else this.say(second);
  }
};

// Un court silence (WAV) pour débloquer la lecture d'iOS pendant le toucher.
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
const Player = {
  el: new Audio(), id: null, title: '', url: null, blob: null, rate: 1, stale: false, resumeAt: null, lastDur: 0, tries: 0,
  init() {
    this.el.preload = 'auto';
    this.el.addEventListener('ended', () => { if (this.silent) return; const id = this.id; this.syncSession(); Store.save('player', null); UI.refresh(); if (id) this.finished(id); });
    ['play', 'pause', 'seeked', 'ratechange'].forEach(ev => this.el.addEventListener(ev, () => this.syncSession()));
    ['play', 'pause'].forEach(ev => this.el.addEventListener(ev, () => UI.refresh()));
    // Position demandée avant que la piste soit prête : on l'applique dès que possible.
    ['loadedmetadata', 'durationchange', 'canplay', 'playing'].forEach(ev => this.el.addEventListener(ev, () => {
      if (this.resumeAt !== null && this.el.readyState >= 1) { const t = this.resumeAt; this.resumeAt = null; this.el.currentTime = t; }
      if (this.duration) this.lastDur = this.duration;
      this.syncSession(); UI.tickNow();
    }));
    // Après un passage en arrière-plan, on recharge la piste avant de la relancer (sinon elle peut avancer sans son).
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return; this.remember(); if (this.el.paused) this.stale = true; });
    this.el.addEventListener('pause', () => this.remember());
    this.restore();
    if ('mediaSession' in navigator) {
      const on = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch { } };
      on('play', () => this.play());
      on('pause', () => this.pause());
      on('seekbackward', () => this.skip(-10));
      on('seekforward', () => this.skip(10));
      on('seekto', d => this.seek(d.seekTime));
    }
  },
  syncSession() {
    if (!('mediaSession' in navigator) || !this.id) return;
    navigator.mediaSession.playbackState = this.el.paused ? 'paused' : 'playing';
    try { if (this.duration) navigator.mediaSession.setPositionState({ duration: this.duration, playbackRate: this.rate, position: Math.min(this.position, this.duration) }); } catch { }
  },
  // Garde la position : si iOS ferme l'appli, on reprend au même endroit à la réouverture.
  remember() { if (this.id && !this.el.ended && this.position > 1) Store.save('player', { id: this.id, title: this.title, url: this.url, pos: this.position, dur: this.duration }); },
  restore() {
    const m = Store.load('player', () => ({}));
    if (m.id && m.url) { this.load(m.id, m.title, m.url); this.resumeAt = m.pos || 0; this.lastDur = m.dur || 0; }
  },
  load(id, title, url) {
    this.tries++; this.resumeAt = null; this.lastDur = 0;
    this.id = id; this.title = title; this.url = url; this.stale = false; this.error = null; this.wantPlay = false;
    if (this.blob) { URL.revokeObjectURL(this.blob); this.blob = null; }
    if (url.startsWith(Journal.base)) { this.loadJournal(url); this.setMeta(title); return; }
    this.el.src = url; this.el.playbackRate = this.rate;
    // Copie en mémoire : la relance ne dépend plus du réseau.
    fetch(url).then(r => r.ok ? r.blob() : null).then(b => { 
      if (!b || this.url !== url || this.blob) return;
      this.blob = URL.createObjectURL(b);
      // iOS n'a pas pu lire la durée ou se déplacer dans la piste en ligne : on passe à la copie.
      if (this.el.readyState >= 1 && !this.seekable) this.swap(this.position);
    }).catch(() => { });
    this.setMeta(title);
  },
  setMeta(title) {
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Anglais PT', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  },
  // Journal : l'audio est d'abord téléchargé en entier (raw.githubusercontent peut être injoignable, l'API GitHub prend le relais),
  // puis lu depuis la copie en mémoire. Avant, le lecteur restait à 0:00 sur l'iPhone, bouton pause affiché.
  loadJournal(url) {
    this.loading = true; this.el.removeAttribute('src'); UI.refresh();
    Journal.audioBlob(url).then(b => {
      if (this.url !== url) return;
      this.blob = URL.createObjectURL(b);
      const t = this.resumeAt; this.el.src = this.blob; this.el.load(); this.el.playbackRate = this.rate;
      if (t !== null) this.resumeAt = t;
      this.loading = false;
      if (this.wantPlay) { this.wantPlay = false; this.el.play().catch(e => { if (e.name !== 'AbortError') UI.alert("L'audio n'a pas pu démarrer : " + e.message); }); }
      UI.refresh();
    }).catch(() => {
      if (this.url !== url) return;
      this.loading = false; this.wantPlay = false; this.el.pause();
      this.error = "L'audio du journal n'a pas pu être téléchargé. Vérifie ta connexion et réessaie.";
      UI.refresh();
    });
  },
  reload() { this.swap(this.el.ended ? 0 : this.position); },
  // Recharge la piste (copie en mémoire si elle est prête) à la position donnée, sans changer lecture/pause.
  swap(t) {
    const playing = !this.el.paused && !this.el.ended;
    this.resumeAt = t; this.stale = false;
    this.el.src = this.blob || this.url;
    this.el.load(); this.el.playbackRate = this.rate;
    if (playing) this.el.play().catch(() => { });
  },
  get seekable() { return isFinite(this.el.duration) && this.el.duration > 0 && this.el.seekable.length > 0 && this.el.seekable.end(this.el.seekable.length - 1) > this.el.duration - 2; },
  play(retry = true) {
    if (!this.id) return;
    // Audio du journal pas encore prêt : on « débloque » le lecteur pendant le toucher (exigence d'iOS) avec un silence, puis on lance dès que la copie arrive.
    if (this.url && this.url.startsWith(Journal.base) && !this.blob) {
      if (this.error) { this.load(this.id, this.title, this.url); }
      this.wantPlay = true; Speaker.el.pause(); setAudioSession('playback');
      this.el.src = SILENT; this.el.play().catch(() => { }); UI.refresh();
      return;
    }
    Speaker.el.pause(); setAudioSession('playback');
    if (this.stale) this.reload();
    this.el.playbackRate = this.rate;
    const t = ++this.tries;
    this.el.play().catch(e => {
      if (e.name === 'AbortError') return;
      if (retry) { this.stale = true; this.play(false); } else if (!document.hidden) UI.alert("L'audio n'a pas pu démarrer : " + e.message);
    });
    // Si la lecture n'avance pas, on recharge la piste une fois.
    const from = this.position;
    if (retry) setTimeout(() => { if (t === this.tries && !this.el.paused && !this.el.ended && this.el.readyState >= 2 && Math.abs(this.position - from) < 0.05) { this.stale = true; this.play(false); } }, 2500);
  },
  toggle(id, title, url) {
    if (id && this.id !== id) this.load(id, title, url);
    if (this.wantPlay) this.pause(); else if (this.el.paused || this.silent) this.play(); else this.pause();
  },
  pause() { this.tries++; this.wantPlay = false; this.el.pause(); },
  get silent() { return (this.el.src || '').startsWith('data:'); },
  pauseForVoice() { this.pause(); },
  get playing() { return !!this.id && (this.wantPlay || (!this.el.paused && !this.silent)); },
  get position() { return this.resumeAt !== null ? this.resumeAt : (this.el.currentTime || 0); },
  get duration() { return isFinite(this.el.duration) && this.el.duration > 0 ? this.el.duration : this.lastDur; },
  seek(t) {
    if (!this.id || !isFinite(t)) return;
    t = clamp(t, 0, this.duration ? Math.max(0, this.duration - 0.3) : 1e9);
    if (this.resumeAt !== null) this.resumeAt = t;
    else if (this.blob && !this.el.src.startsWith('blob:')) this.swap(t); // la copie en mémoire accepte toujours le déplacement
    else this.el.currentTime = t;
    this.syncSession(); UI.tickNow();
  },
  skip(d) { this.seek(this.position + d); },
  setRate(r) { this.rate = r; this.el.playbackRate = r; },
  finished(id) {
    if (id.startsWith('n') || id.startsWith('j-')) P.record({ kind: 'listenNews', id });
    else P.markListened(id);
  }
};

// Reconnaissance vocale de Safari (si elle est disponible) + enregistrement du micro.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

class Recorder {
  constructor(onChange) {
    this.onChange = onChange || (() => UI.refresh());
    this.isRecording = false; this.elapsed = 0; this.url = null; this.transcript = null; this.note = null;
    this.denied = false; this.playing = false; this.listening = false;
  }
  async start({ record = true, recognize = true, continuous = true } = {}) {
    Player.pause(); Speaker.el.pause(); setAudioSession('auto');
    this.transcript = null; this.note = null; this.url = null; this.elapsed = 0; this.parts = []; this.interim = '';
    this.wantRecognize = recognize && !!SR; this.wordMode = false;
    this.paused = false; this.record = record; this.urls = []; this.base = 0;
    if (record && !(await this.openMic())) { this.onChange(); return false; }
    this.isRecording = true; this.runClock();
    if (this.wantRecognize) this.startRecognition(continuous);
    else if (recognize && !SR) this.note = "La reconnaissance vocale n'est pas disponible ici : réécoute-toi pour juger.";
    this.onChange();
    return true;
  }
  runClock() {
    this.t0 = Date.now();
    this.timer = setInterval(() => { this.elapsed = this.base + (Date.now() - this.t0) / 1000; }, 250);
  }
  stopClock() { clearInterval(this.timer); this.base += (Date.now() - this.t0) / 1000; this.elapsed = this.base; }
  // Ouvre le micro et enregistre un morceau. Une pause ferme le micro, la reprise ouvre un nouveau morceau.
  async openMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/mp4', 'audio/webm', ''].find(t => !t || (window.MediaRecorder && MediaRecorder.isTypeSupported(t)));
      const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks = [], urls = this.urls, slot = urls.push(null) - 1;
      mr.ondataavailable = e => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (chunks.length) urls[slot] = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/mp4' }));
        if (urls === this.urls) this.url = urls.find(Boolean) || null;
        this.onChange();
      };
      mr.start(1000); this.mr = mr; this.denied = false;
      return true;
    } catch { this.denied = true; return false; }
  }
  pause() {
    if (!this.isRecording || this.paused || this.wordMode) return;
    this.paused = true; this.stopClock();
    if (this.mr && this.mr.state !== 'inactive') this.mr.stop();
    if (this.rec && this.listening) { try { this.rec.stop(); } catch { } }
    this.onChange();
  }
  async resume() {
    if (!this.paused || this.resuming) return;
    this.resuming = true; Player.pause(); Speaker.el.pause(); setAudioSession('auto');
    const ok = !this.record || await this.openMic();
    this.resuming = false;
    if (!this.isRecording) { if (ok && this.mr && this.mr.state !== 'inactive') this.mr.stop(); return; } // terminé entre-temps
    if (ok) { this.paused = false; this.runClock(); if (this.wantRecognize && !this.listening) this.startRecognition(true); }
    this.onChange();
  }
  startRecognition(continuous) {
    try {
      const r = new SR();
      r.lang = 'en-GB'; r.continuous = continuous; r.interimResults = true; r.maxAlternatives = 3;
      r.onresult = e => {
        // On relit tous les résultats à chaque fois : Safari renvoie parfois deux fois le même morceau.
        this.interim = Array.from(e.results).map(x => x[0].transcript.trim()).join(' ');
      };
      r.onerror = e => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.note = "Reconnaissance vocale refusée : autorise-la dans Réglages › Safari, ou juge-toi en te réécoutant."; this.wantRecognize = false; }
      };
      r.onend = () => {
        this.listening = false;
        if (this.interim) { this.parts.push(this.interim); this.interim = ''; }
        if (this.isRecording && this.paused) return;
        if (this.isRecording && this.wantRecognize && continuous) { setTimeout(() => { if (this.isRecording && !this.paused && !this.listening) this.startRecognition(true); }, 200); }
        else if (!continuous && this.isRecording) this.stop();
        else this.finishTranscript();
      };
      r.start(); this.rec = r; this.listening = true;
    } catch (e) { this.note = 'Reconnaissance vocale impossible ici.'; }
  }
  // Écoute d'un mot : garde toutes les hypothèses et s'arrête dès que le mot est reconnu.
  async listenWord(test) {
    Player.pause(); Speaker.el.pause(); setAudioSession('auto');
    Object.assign(this, { transcript: null, note: null, url: null, elapsed: 0, hyps: [], heardNow: '', ready: false, wantRecognize: true, isRecording: true, wordMode: true });
    let r; try { r = new SR(); } catch { this.isRecording = false; this.note = 'Reconnaissance vocale impossible ici.'; this.onChange(); return; }
    r.lang = 'en-GB'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 5;
    let quiet = null, done = false;
    const end = () => {
      if (done) return; done = true; clearTimeout(quiet); clearTimeout(limit); this.isRecording = false; this.ready = false; this.wordStop = null;
      try { r.abort(); } catch { }
      if (!this.note) { this.transcript = this.heardNow || null; if (!this.heardNow) this.note = "Rien n'a été entendu. Attends « Parle maintenant », puis dis le mot près du micro."; }
      this.onChange();
    };
    const limit = setTimeout(end, 9000);
    this.wordStop = () => { try { r.stop(); } catch { } setTimeout(end, 700); };
    const ready = () => { if (!done && !this.ready) { this.ready = true; this.onChange(); } };
    r.onaudiostart = ready; r.onspeechstart = ready; r.onstart = () => setTimeout(ready, 400);
    r.onresult = e => {
      if (done) return;
      const res = Array.from(e.results);
      for (const x of res) for (const a of Array.from(x)) { const t = a.transcript.trim(); if (t && !this.hyps.includes(t)) this.hyps.push(t); }
      this.heardNow = res.map(x => x[0].transcript.trim()).join(' ').trim();
      if (this.heardNow && !this.hyps.includes(this.heardNow)) this.hyps.push(this.heardNow);
      if (this.hyps.some(test)) return end();
      clearTimeout(quiet); if (this.heardNow) quiet = setTimeout(end, 1600);
    };
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') this.note = "Reconnaissance vocale refusée : active la Dictée (Réglages › Général › Clavier) et le micro pour Safari, ou juge-toi en te réécoutant.";
      else if (e.error === 'network') this.note = 'La reconnaissance vocale a besoin du réseau. Réessaie quand tu as de la connexion.';
      else if (e.error === 'audio-capture') this.note = "Le micro n'est pas disponible. Ferme les autres applis qui l'utilisent, puis réessaie.";
    };
    r.onend = end;
    try { r.start(); } catch { this.note = 'La reconnaissance vocale n\'a pas démarré. Réessaie.'; end(); return; }
    this.onChange();
  }
  finishTranscript() {
    const t = (this.parts.join(' ') + ' ' + (this.interim || '')).replace(/\s+/g, ' ').trim();
    this.transcript = t || (this.wantRecognize ? '' : null);
    if (this.wantRecognize && !t && !this.note) this.note = "Rien n'a été compris (parle plus près du micro).";
    this.onChange();
  }
  stop() {
    if (!this.isRecording) return;
    if (this.wordMode && this.wordStop) { this.wordStop(); return; }
    if (!this.paused) this.stopClock();
    this.isRecording = false; this.paused = false;
    if (this.mr && this.mr.state !== 'inactive') this.mr.stop();
    if (this.rec && this.listening) { try { this.rec.stop(); } catch { } setTimeout(() => { if (this.transcript === null) this.finishTranscript(); }, 1500); }
    else if (this.wantRecognize) this.finishTranscript();
    this.onChange();
  }
  get live() { return ((this.parts || []).join(' ') + ' ' + (this.interim || '')).trim(); }
  togglePlayback() {
    if (!this.url) return;
    if (!this.audio) { this.audio = new Audio(); this.audio.onended = () => { if (this.queue.length) { this.audio.src = this.queue.shift(); this.audio.play(); } else { this.playing = false; this.onChange(); } }; }
    if (this.playing) { this.audio.pause(); this.playing = false; }
    else { Player.pause(); setAudioSession('playback'); this.queue = this.urls.filter(Boolean); this.audio.src = this.queue.shift(); this.audio.play(); this.playing = true; }
    this.onChange();
  }
  dispose() { if (this.isRecording) this.stop(); if (this.audio) this.audio.pause(); }
}

function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => true, () => fallbackCopy(t));
  return Promise.resolve(fallbackCopy(t));
}
function fallbackCopy(t) {
  const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } ta.remove(); return ok;
}

// Sauvegarde / restauration de toute la progression (au cas où Safari efface les données).
const Backup = {
  dump() { return JSON.stringify({ v: 1, date: new Date().toISOString(), progress: P.state, study: S.state, writing: W.drafts, misc: Misc.state }); },
  restore(txt) {
    const d = JSON.parse(txt);
    if (!d || !d.progress) throw new Error('fichier invalide');
    P.state = Object.assign(defProgress(), d.progress); P.save();
    S.state = Object.assign(defStudy(), d.study || {}); S.migrate(); S.save();
    W.drafts = d.writing || []; W.save();
    if (d.misc) { Misc.state = Object.assign(Misc.state, d.misc); Misc.save(); }
  }
};
