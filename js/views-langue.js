'use strict';
/* Langue : prononciation, entretien, vocabulaire, grammaire, journal. */

let srBroken = false; // Safari a refusé la reconnaissance vocale : on passe en auto-évaluation
const canRecognize = () => !!SR && !srBroken;
const listenText = r => !r.ready ? 'Un instant…' : r.heardNow ? `J'entends : ${esc(r.heardNow)}` : '<b class="accent">Parle maintenant</b>';

function tile(v, icon, color, title, detail, p) {
  return `<button class="tile" data-a="push" data-v="${v}" ${p ? `data-p='${esc(JSON.stringify(p))}'` : ''}>
    <span class="tile-ic" style="background:linear-gradient(160deg,${color},${color}cc)">${icon}</span><b>${esc(title)}</b><small>${esc(detail)}</small></button>`;
}

V.langue = {
  title: 'Langue', large: true,
  render() {
    const due = S.dueCount();
    return `<div class="pad"><div class="tiles">
      ${tile('phono', '〰️', Theme.flame, 'Prononciation', '-s, -ed, TH, H, accent · XP x2')}
      ${tile('vocab', '🗂️', Theme.good, 'Vocabulaire', due ? `${due} mot(s) à revoir` : `${Object.values(C.vocab).reduce((n, d) => n + d.words.length, 0)} mots du concours`)}
      ${tile('grammar', '✅', '#4085fa', 'Grammaire', 'Les fautes du jury')}
      ${tile('journal', '🎧', '#14b8b8', 'Journal', '5 brèves chaque matin')}
      ${tile('ecrits', '✍️', '#ed4766', 'Écrits A et B', 'Synthèse, essay, contraction')}
      ${tile('mines', '🖼️', '#a855f7', 'Mines-Télécom', 'Une image, sans préparation')}
    </div></div>`;
  }
};

// ---------- Prononciation ----------
V.phono = {
  title: 'Prononciation',
  enter(c) {
    if (!c.s.init) {
      c.s.init = true; c.s.cat = 's'; c.s.results = {}; c.s.testing = null; c.s.self = false;
      c.s.rec = new Recorder(() => V.phono.onRec(c));
    }
  },
  leave(c) { c.s.rec?.dispose(); },
  onRec(c) {
    const r = c.s.rec;
    if (r.note && /refusée/.test(r.note)) srBroken = true;
    if (!r.isRecording && r.transcript !== null && r.transcript !== undefined && c.s.testing && !c.s.evaluated) {
      c.s.evaluated = true;
      const ok = (r.hyps || []).some(h => Match.phono(h, c.s.testing, c.s.cat));
      c.s.results[c.s.testing] = ok;
      c.s.tries = c.s.tries || {}; c.s.tries[c.s.testing] = ok ? 0 : (c.s.tries[c.s.testing] || 0) + 1;
      c.s.hint = ok ? '' : Match.phonoHint(r.hyps || [], c.s.testing, c.s.cat);
      c.s.heard = r.transcript;
      if (ok) P.record({ kind: 'phonoWord', cat: c.s.cat });
    }
    UI.refresh();
  },
  render(c) {
    const ph = C.extra.phono, cat = ph[c.s.cat], r = c.s.rec;
    const items = cat.items.map(it => {
      const res = c.s.results[it.say], active = c.s.testing === it.say && r.isRecording;
      return `<div class="row"><span class="row-main"><span class="row-t phono">${H.underline(it.display)}</span></span>
        ${res !== undefined ? `<span style="color:${res ? Theme.good : Theme.flame}">${res ? '✔︎' : '↺'}</span>` : ''}
        <button class="icon-btn" data-a="say" data-t="${esc(it.say)}">${Icons.speaker}</button>
        <button class="icon-btn ${active ? 'rec' : ''}" data-a="mic" data-t="${esc(it.say)}">${active ? Icons.stop : Icons.mic}</button></div>`;
    }).join('');
    let last = '';
    if (c.s.testing && r.isRecording) last = `<div class="row-block"><span class="muted">${c.s.self ? 'Enregistrement… touche ■ quand tu as fini.' : '<span data-live="listen"></span>'}</span></div>`;
    else if (c.s.testing && c.s.self && r.url) last = `<div class="row-block"><p>Réécoute-toi et compare avec la voix : as-tu bien dit « ${esc(c.s.testing.split('. ')[0])} » ?</p>
      <div class="hstack">${H.btn(r.playing ? '⏹' : '▶ Me réécouter', 'playback', {}, 'secondary')}${H.btn('↺ À refaire', 'selfNo', {}, 'secondary')}${H.btn('✓ Bien dit', 'selfYes', {}, 'primary green')}</div></div>`;
    else if (c.s.testing && c.s.heard !== undefined && c.s.evaluated) last = `<div class="row-block"><p>Attendu : <b>${esc(c.s.testing)}</b></p><p class="muted">Compris : ${esc(c.s.heard || '(rien)')}</p>
      ${c.s.hint ? `<p style="color:${Theme.flame}">${esc(c.s.hint)}</p>` : ''}
      ${!c.s.results[c.s.testing] && (c.s.tries || {})[c.s.testing] >= 2 ? `<p class="small muted">Le téléphone peut se tromper. Écoute la voix, enregistre-toi et compare.</p>${H.btn('🎙️ M\'enregistrer et comparer', 'selfRec', {}, 'secondary')}` : ''}</div>`;
    else if (r.note) last = `<div class="row-block small">${esc(r.note)}</div>`;
    return `<div class="pad-x top">${H.segmented(Labels.phonoOrder.filter(k => ph[k]).map(k => [k, ph[k].label]), c.s.cat, 'cat')}<p class="small" style="margin:10px 4px">${esc(cat.note)}</p></div>
      ${c.s.cat === 'stress' && canRecognize() ? '<p class="small muted pad-x">Ici, le téléphone vérifie le mot, pas la place de l\'accent : compare avec la voix.</p>' : ''}
      ${last ? H.section('Dernier essai', last) : ''}
      ${H.section('', items, canRecognize() ? 'Écoute, répète, puis appuie sur le micro : le téléphone vérifie s\'il a compris le bon mot. XP x2 : c\'est ton point faible.' : 'Écoute, répète, enregistre-toi et compare avec la voix. XP x2 : c\'est ton point faible.')}`;
  },
  live: { listen: c => listenText(c.s.rec) },
  a: {
    cat(d, c) { if (c.s.rec.isRecording) c.s.rec.stop(); c.s.cat = d.v; c.s.testing = null; UI.render(); },
    async mic(d, c) {
      const r = c.s.rec;
      if (r.isRecording) { r.stop(); return; }
      c.s.testing = d.t; c.s.evaluated = false; c.s.heard = undefined; c.s.hint = '';
      c.s.self = !canRecognize();
      if (c.s.self) await r.start({ record: true, recognize: false });
      else await r.listenWord(h => Match.phono(h, d.t, c.s.cat));
      UI.render();
    },
    async selfRec(d, c) { c.s.self = true; c.s.heard = undefined; await c.s.rec.start({ record: true, recognize: false }); UI.render(); },
    playback(d, c) { c.s.rec.togglePlayback(); },
    selfYes(d, c) { c.s.results[c.s.testing] = true; P.record({ kind: 'phonoWord', cat: c.s.cat }); c.s.testing = null; UI.render(); },
    selfNo(d, c) { c.s.results[c.s.testing] = false; c.s.testing = null; UI.render(); }
  }
};

// ---------- Entretien ----------
V.interview = {
  title: 'Entretien',
  enter(c) { if (!c.s.init) { c.s.init = true; c.s.theme = 'all'; c.s.rec = new Recorder(); } },
  leave(c) { c.s.rec?.dispose(); },
  render(c) {
    const q = c.s.q, r = c.s.rec;
    let html = `<div class="pad">${H.select([['all', 'Tous'], ...Labels.themes], c.s.theme, 'theme', 'Thème')}
      ${H.btn(q ? '🔀 Autre question' : '🔀 Tirer une question', 'draw', {}, 'primary big')}`;
    if (q) {
      html += H.card(`<div class="kv">${H.link('🔊 Réécouter', 'say', { t: q })}${H.link(c.s.shown ? 'Masquer' : 'Afficher', 'show')}</div>
        ${c.s.shown ? `<p class="t3">${esc(q)}</p>` : ''}<div class="timer mono" data-live="left"></div>
        <p class="small muted">Réponds en 1 min : une idée, un exemple (UK, US ou France), une nuance.</p>`);
      html += r.isRecording ? `<button class="btn primary big red" data-a="rec">⏹ J'ai fini (<span data-live="el"></span>)</button>` : H.btn('🎙️ Répondre (enregistrement)', 'rec', {}, 'primary big');
      if (r.url && !r.isRecording) {
        html += H.btn(r.playing ? '⏹ Arrêter' : '▶ Réécouter ma réponse', 'playback', {}, 'secondary');
        if (r.transcript) html += `<p class="small muted">${esc(r.transcript)}</p>` + H.btn('📋 Copier pour la correction', 'copy', { t: `Question d'entretien (oral d'anglais banque PT) : ${q}\nMa réponse (transcription automatique) : ${r.transcript}\nCorrige les fautes et propose une meilleure réponse.` }, 'link');
        else if (r.note) html += `<p class="small muted">${esc(r.note)}</p>`;
      }
    }
    return html + '</div>';
  },
  live: {
    left(c) { const left = 60 - (Date.now() - c.s.start) / 1000; return `<span style="color:${left <= 0 ? Theme.flame : 'inherit'}">${fmtTime(Math.max(0, left))}</span>`; },
    el(c) { return fmtTime(c.s.rec.elapsed); }
  },
  ch: { theme(v, c) { c.s.theme = v; } },
  a: {
    draw(d, c) {
      const bank = C.extra.interview;
      const list = c.s.theme === 'all' ? Object.values(bank).flat() : [...(bank[c.s.theme] || []), ...(bank.general || [])];
      let q = pick(list); if (list.length > 1) while (q === c.s.q) q = pick(list);
      c.s.q = q; c.s.shown = false; c.s.start = Date.now(); c.s.rec.url = null; c.s.rec.transcript = null;
      Speaker.say(q); UI.render();
    },
    show(d, c) { c.s.shown = !c.s.shown; UI.render(); },
    async rec(d, c) {
      const r = c.s.rec;
      if (r.isRecording) { r.stop(); P.record({ kind: 'interviewAnswer' }); }
      else await r.start({ record: true, recognize: true, continuous: true });
      UI.render();
    },
    playback(d, c) { c.s.rec.togglePlayback(); }
  }
};

// ---------- Vocabulaire ----------
V.vocab = {
  title: 'Vocabulaire',
  render() {
    const decks = S.allDecks;
    return H.section('', H.row({ a: 'push', x: { v: 'vocabSession', p: '{}' }, icon: '▶', title: 'Séance du jour, tous thèmes', detail: `${S.dueCount()} mot(s) à revoir + jusqu'à ${SRS.newPerSession} nouveaux` }),
      'Un mot raté revient en fin de séance, puis demain. Un mot su revient un peu moins souvent (2, 3, 5, 7 puis 10 jours), sans jamais disparaître. Le dire au micro rapporte double.') +
      [['Écrit A : la synthèse', k => k.startsWith('syn')], ['Par thème', k => !k.startsWith('syn')]].map(([title, ok]) => H.section(title, [...Labels.deckOrder, 'journal'].filter(k => decks[k] && ok(k)).map(k => {
        const d = decks[k], due = S.dueCount(k), l = S.learned(k);
        return `<button class="row" data-a="push" data-v="vocabSession" data-p='${esc(JSON.stringify({ deck: k }))}'>
          <span class="row-ic plain">${Labels.deckIcon[k] || '📘'}</span>
          <span class="row-main"><span class="row-t">${esc(d.title)}</span>${H.progress(l, d.words.length, Theme.good)}<span class="row-d">${l} sus · ${S.started(k)} commencés · ${d.words.length} mots</span></span>
          ${due ? `<span class="badge">${due}</span>` : ''}<span class="chev">${Icons.chevron}</span></button>`;
      }).join(''))).join('');
  }
};

V.vocabSession = {
  title: 'Vocabulaire', bg: 'plain',
  enter(c) {
    if (!c.s.init) {
      Object.assign(c.s, { init: true, queue: S.session(c.p.deck), again: {}, i: 0, revealed: false, spokenOK: null, right: 0 });
      c.s.rec = new Recorder(() => V.vocabSession.onRec(c));
    }
  },
  leave(c) { c.s.rec?.dispose(); },
  onRec(c) {
    const r = c.s.rec, card = c.s.queue[c.s.i];
    if (r.note && /refusée/.test(r.note)) srBroken = true;
    if (card && !r.isRecording && r.transcript != null && c.s.spokenOK === null && c.s.listening) {
      c.s.listening = false;
      c.s.spokenOK = (r.hyps || []).some(h => Match.vocab(h, card.word.en));
      c.s.heard = r.transcript;
      if (c.s.spokenOK) c.s.revealed = true;
    }
    UI.refresh();
  },
  render(c) {
    const st = c.s, r = st.rec;
    if (!st.queue.length) return `<div class="center pad empty"><div class="big-emoji">✅</div><h2 class="t2">Rien à revoir ici aujourd'hui</h2><p class="muted">Tu as vu tous ces mots aujourd'hui.</p>${H.btn('Réviser quand même', 'extra', {}, 'primary')}</div>`;
    if (st.i >= st.queue.length) return `<div class="center pad empty"><div class="big-emoji">⭐</div><h2 class="t2">Séance finie : ${st.right} / ${st.queue.length - Object.keys(st.again).length} du premier coup</h2><p class="muted">Les mots ratés reviendront demain.</p>${H.btn('Terminer', 'back', {}, 'secondary')}</div>`;
    const card = st.queue[st.i];
    let mid = '';
    if (st.revealed) mid += `<div class="answer"><div class="t2 accent">${esc(card.word.en)}</div>${card.word.note ? `<p class="small muted">${esc(card.word.note)}</p>` : ''}${H.link('🔊 Écouter', 'say', { t: Match.spoken(card.word.en) })}</div>`;
    if (st.spokenOK !== null) mid += `<p style="color:${st.spokenOK ? Theme.good : Theme.flame}">${st.spokenOK ? '✔︎ Le téléphone a compris : bien dit' : `? Pas compris : « ${esc(st.heard || '')} »`}</p>`;
    else if (r.isRecording) mid += `<p class="muted">${st.selfMode ? 'Enregistrement…' : '<span data-live="listen"></span>'}</p>`;
    else if (r.note) mid += `<p class="small muted">${esc(r.note)}</p>`;
    else if (st.selfMode && r.url) mid += `<p>${H.link(r.playing ? '⏹' : '▶ Me réécouter', 'playback')}</p>`;
    const buttons = st.revealed
      ? `<div class="hstack">${H.btn('À revoir', 'answer', { ok: 0 }, 'secondary red-t big')}${H.btn('Je savais', 'answer', { ok: 1 }, 'primary green big')}</div>`
      : `<div class="hstack">${H.btn(r.isRecording ? '⏹ Stop' : '🎙️ Le dire', 'say-it', {}, 'secondary big' + (r.isRecording ? ' red-t' : ''))}${H.btn('Voir la réponse', 'reveal', {}, 'primary big')}</div>`;
    return `<div class="pad flashcard">${H.progress(st.i, st.queue.length)}<p class="small muted center">${esc(S.allDecks[card.deck]?.title || '')}</p>
      <div class="fc-mid"><div class="t1 center">${esc(card.word.fr)}</div><p class="muted center">En anglais ?</p>${mid}</div>${buttons}</div>`;
  },
  live: { listen: c => listenText(c.s.rec) },
  a: {
    async 'say-it'(d, c) {
      const r = c.s.rec;
      if (r.isRecording) { r.stop(); return; }
      c.s.spokenOK = null; c.s.listening = true;
      c.s.selfMode = !canRecognize();
      const en = c.s.queue[c.s.i].word.en;
      if (c.s.selfMode) await r.start({ record: true, recognize: false });
      else await r.listenWord(h => Match.vocab(h, en));
      UI.render();
    },
    extra(d, c) { c.s.queue = S.session(c.p.deck, true); UI.render(true); },
    playback(d, c) { c.s.rec.togglePlayback(); },
    reveal(d, c) { c.s.revealed = true; c.s.listening = false; if (c.s.rec.isRecording) c.s.rec.stop(); UI.render(); },
    answer(d, c) {
      const card = c.s.queue[c.s.i], ok = d.ok === '1';
      S.answer(card, ok);
      if (!ok && !c.s.again[card.id]) { c.s.again[card.id] = true; c.s.queue.push(card); }
      if (ok) { if (!c.s.again[card.id]) c.s.right++; P.record({ kind: 'vocabAnswer', spoken: c.s.spokenOK === true || (c.s.selfMode && !!c.s.rec.url) }); }
      Object.assign(c.s, { revealed: false, spokenOK: null, i: c.s.i + 1, selfMode: false, listening: false });
      c.s.rec.url = null; c.s.rec.note = null;
      UI.render();
    }
  }
};

// ---------- Grammaire ----------
V.grammar = {
  title: 'Grammaire',
  render() {
    return H.section('', C.grammar.map(g => {
      const best = S.state.grammarBest[g.id];
      return H.row({ a: 'push', x: { v: 'grammarPoint', p: JSON.stringify({ id: g.id }) }, title: g.title, detail: g.jury, right: best !== undefined ? `<b style="color:${best === g.items.length ? Theme.good : Theme.flame}">${best}/${g.items.length}</b>` : '' });
    }).join(''), 'Chaque point vient des fautes que les rapports de jury citent chaque année. Une bonne réponse rapporte 3 XP.');
  }
};

V.grammarPoint = {
  title: c => C.grammar.find(g => g.id === c.p.id).title,
  render(c) {
    const g = C.grammar.find(x => x.id === c.p.id), st = c.s;
    if (!st.started) return `<div class="pad">${H.card(`<div class="card-h">La règle</div><p class="text">${esc(g.rule)}</p>`, 'tint-accent')}
      ${H.card(`<div class="card-h">Fautes fréquentes</div><p style="color:${Theme.flame}">${esc(g.jury)}</p>`)}
      ${H.btn(`Faire les ${g.items.length} questions`, 'start', {}, 'primary big')}</div>`;
    if (st.i < st.order.length) {
      const it = st.order[st.i];
      return `<div class="pad">${H.progress(st.i, st.order.length)}<h2 class="t3" style="margin-top:14px">${esc(it.q)}</h2>
        ${it.options.map((o, i) => {
        const cls = st.chosen !== null && i === it.answer ? 'good' : st.chosen === i ? 'bad' : '';
        return `<button class="choice ${cls}" data-a="pick" data-i="${i}" ${st.chosen !== null ? 'disabled' : ''}><span>${esc(o)}</span>${cls === 'good' ? '✔︎' : cls === 'bad' ? '✕' : ''}</button>`;
      }).join('')}
        ${st.chosen !== null ? H.card(`<p>${esc(it.why)}</p>`, 'tint-accent') + H.btn(st.i + 1 < st.order.length ? 'Suivante' : 'Voir mon score', 'next', {}, 'primary big') : ''}</div>`;
    }
    const perfect = st.score === st.order.length;
    return `<div class="pad center"><div class="big-emoji">${perfect ? '🌟' : '🔁'}</div><div class="t1">${st.score} / ${st.order.length}</div>
      <p class="muted">${perfect ? 'Parfait.' : 'Relis la règle et refais-le : les ratés comptent pour la suite.'}</p>${H.btn('Recommencer', 'restart', {}, 'secondary')}</div>`;
  },
  a: {
    start(d, c) { const g = C.grammar.find(x => x.id === c.p.id); Object.assign(c.s, { started: true, order: shuffle(g.items), i: 0, score: 0, chosen: null }); UI.render(true); },
    pick(d, c) { const it = c.s.order[c.s.i]; c.s.chosen = +d.i; if (+d.i === it.answer) { c.s.score++; P.record({ kind: 'grammarAnswer' }); } UI.render(); },
    next(d, c) {
      c.s.chosen = null; c.s.i++;
      if (c.s.i >= c.s.order.length) S.recordGrammar(c.p.id, c.s.score, c.s.order.length - c.s.score);
      UI.render(true);
    },
    restart(d, c) { c.s.started = false; UI.render(true); }
  }
};

// ---------- Journal ----------
V.journal = {
  title: 'Journal',
  enter() { Journal.refresh(); },
  render(c) {
    const list = Journal.list;
    const date = c.s.date && Journal.days[c.s.date] ? c.s.date : list[0]?.date;
    const day = date ? Journal.days[date] : null;
    let html = '<div class="pad">';
    if (Journal.error) html += `<p class="small warn">📶 ${esc(Journal.error)}</p>`;
    if (Journal.loading) html += `<p class="small muted">Téléchargement de l'édition…</p>`;
    else if (Journal.note) html += `<p class="small muted">${esc(Journal.note)}</p>`;
    if (day) {
      if (list.length > 1) html += H.select(list.map(r => [r.date, DayKey.label(r.date)]), date, 'date', 'Édition');
      html += `<div class="cap accent">${esc(DayKey.label(date))}</div><h2 class="t2">${esc(day.title)}</h2>
        ${H.card(H.player('j-' + date, `Journal du ${DayKey.label(date)}`, Journal.audioURL(date)))}
        <p class="small muted">Écoute d'abord sans lire. Ensuite, pour chaque brève : le quiz, les mots, et une réponse d'une minute à voix haute.</p>
        ${day.items.map(it => this.item(c, it)).join('')}`;
    } else if (!Journal.loading) html += `<div class="center empty"><div class="big-emoji">📰</div><h3>Pas encore d'édition téléchargée</h3>${H.btn('Télécharger', 'refresh', {}, 'primary')}</div>`;
    html += H.btn('🗄️ Archives : les fiches d\'actualité de décembre', 'push', { v: 'newsList' }, 'link') + H.btn('↻ Rechercher une nouvelle édition', 'refresh', {}, 'link') + '</div>';
    return html;
  },
  item(c, it) {
    const ch = (c.s.quiz || {})[it.id], added = it.vocab.every(w => S.hasJournalWord(w));
    return H.card(`<div class="cap accent">${esc(Labels.theme(it.theme))}</div><div class="t3">${esc(it.title)}</div>
      ${it.quiz ? `<p class="small">${esc(it.quiz.q)}</p>${it.quiz.options.map((o, i) => {
      const cls = ch !== undefined && i === it.quiz.answer ? 'good' : ch === i ? 'bad' : '';
      return `<button class="choice small ${cls}" data-a="quiz" data-id="${esc(it.id)}" data-i="${i}" ${ch !== undefined ? 'disabled' : ''}><span>${esc(o)}</span>${cls === 'good' ? '✔︎' : cls === 'bad' ? '✕' : ''}</button>`;
    }).join('')}` : ''}
      <div class="vocab-list">${it.vocab.map(w => `<div class="small"><b>${esc(w.en)}</b> : ${esc(w.fr)} ${VoiceBank.has(Match.spoken(w.en)) ? `<button class="icon-btn sm" data-a="say" data-t="${esc(Match.spoken(w.en))}">${Icons.speaker}</button>` : ''}</div>`).join('')}
      ${H.btn(added ? '✓ Ajoutés à ton vocabulaire' : '➕ Ajouter ces mots à mon vocabulaire', 'addWords', { id: it.id }, 'link' + (added ? ' disabled' : ''))}</div>
      ${it.react ? `<p class="react">🎙️ ${esc(it.react)}</p>` : ''}
      ${H.disclosure('t' + it.id, 'Le texte', `<p class="text">${esc(it.text).replace(/\n\n/g, '</p><p class="text">')}</p>${it.sources.filter(s => s.length >= 2).map(s => `<a class="small" href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join('<br>')}`, isOpen(c, 't' + it.id))}`);
  },
  ch: { date(v, c) { c.s.date = v; UI.render(true); } },
  a: {
    refresh() { Journal.refresh(true); },
    quiz(d, c) {
      c.s.quiz = c.s.quiz || {}; if (c.s.quiz[d.id] !== undefined) return;
      const it = Object.values(Journal.days).flatMap(x => x.items).find(x => x.id === d.id);
      c.s.quiz[d.id] = +d.i; if (+d.i === it.quiz.answer) P.record({ kind: 'grammarAnswer' }); UI.render();
    },
    addWords(d) { const it = Object.values(Journal.days).flatMap(x => x.items).find(x => x.id === d.id); S.addJournalWords(it.vocab); UI.flash('Mots ajoutés au paquet « Mots du journal »'); UI.render(); }
  }
};

V.newsList = {
  title: 'Archives',
  render() { return H.section('', C.news.map(n => H.row({ a: 'push', x: { v: 'newsDetail', p: JSON.stringify({ id: n.id }) }, title: n.t, detail: `${Labels.theme(n.th)} · ${n.date}` })).join('')); }
};

V.newsDetail = {
  title: 'Journal',
  render(c) {
    const n = C.news.find(x => x.id === c.p.id);
    return `<div class="pad"><div class="cap accent">${esc(Labels.theme(n.th))} · ${esc(n.date)}</div><h2 class="t2">${esc(n.t)}</h2>
      ${H.card(H.player(n.id, n.t, C.audioURL(n.id)))}
      ${H.card(`<div class="card-h">Pourquoi c'est utile</div><p class="small">${esc(n.why)}</p>`)}
      ${H.card(`<div class="card-h">Ta phrase joker</div><p><i>${esc(n.joker)}</i></p>${H.link('🔊 Écouter', 'say', { t: n.joker })}`, 'tint-gold')}
      ${H.card(`<div class="card-h">Vocabulaire</div>${n.vocab.map(v => `<p class="small">• ${esc(v)}</p>`).join('')}`)}
      ${H.disclosure('txt', "Le texte (après l'écoute)", `<p class="text">${esc(n.en)}</p>`, isOpen(c, 'txt'))}
      <div class="card-h" style="margin-top:14px">Sources</div>${n.src.filter(s => s.length >= 2).map(s => `<a class="small" href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join('<br>')}
      ${n.rel.length ? `<p class="small muted">Annales liées : ${esc(n.rel.join(', '))}</p>` : ''}</div>`;
  }
};
