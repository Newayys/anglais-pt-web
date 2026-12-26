'use strict';
/* Écrits, Mines-Télécom, créatures, réglages. */

// ---------- Écrits ----------
V.ecrits = {
  title: 'Écrits',
  render() {
    let html = H.section('Écrit A · synthèse',
      H.row({ a: 'newDraft', x: { k: 'synthese' }, icon: '📄', color: '#ed4766', title: 'Nouvelle synthèse (3 h, 450-500 mots)' }) +
      H.row({ a: 'newDraft', x: { k: 'intro' }, icon: '✨', color: '#ff9f0a', title: 'Exercice court : titre + introduction (20 min)' }),
      "Garde le dossier sous les yeux (annales sur banquept.fr). L'appli compte les mots, titre compris, vérifie que les 5 documents sont cités et repère les fautes que le jury relève chaque année.");
    html += H.section('Écrit B · essay et contraction', C.essays.map(e => H.row({ a: 'push', x: { v: 'essay', p: JSON.stringify({ year: e.year }) }, title: `${e.year} · ${e.title}`, detail: e.question })).join(''),
      "Barème de l'essay : langue 12, structure 4, contenu 4. Le texte à contracter est en français, la contraction fait 130 mots ± 10 %.");
    if (W.drafts.length) html += H.section('Mes copies', W.drafts.map(d => {
      const t = WritingCheck.total(d), k = WritingKinds[d.kind], ok = t >= k.range[0] && t <= k.range[1];
      return `<div class="row swipe"><button class="row-main as-btn" data-a="push" data-v="editor" data-p='${esc(JSON.stringify({ id: d.id }))}'><span class="row-t">${esc(k.label)}</span><span class="row-d">${esc(d.prompt)}</span></button>
        <span class="row-r mono small" style="color:${ok ? Theme.good : 'var(--muted)'}">${t} mots</span>${d.finished ? `<span style="color:${Theme.good}">✔︎</span>` : ''}
        <button class="icon-btn" data-a="del" data-id="${esc(d.id)}" aria-label="Supprimer">🗑️</button></div>`;
    }).join(''));
    return html;
  },
  a: {
    newDraft(d) {
      UI.showSheet({ msg: 'Quel dossier ?', buttons: [...SyntheseSubjects.map(s => ({ label: s, fn: () => { const dr = W.create(d.k, s); UI.push('editor', { id: dr.id }); } })), { label: 'Annuler', cancel: true }] });
    },
    del(d) { UI.confirm('Supprimer cette copie ?', 'Supprimer', () => { W.remove(d.id); UI.render(); }); }
  }
};

V.essay = {
  title: c => `Essay ${c.p.year}`,
  render(c) {
    const e = C.essays.find(x => x.year === c.p.year), ideas = Misc.state.essayIdeas[e.year] || '';
    const enough = ideas.trim().length >= 15;
    let help = '';
    if (c.s.help) help = H.card(`<div class="card-h warn">⚠️ Piège</div><p class="small">${esc(e.trap)}</p>`) +
      H.card(`<div class="card-h">Idées par niveaux</div>${e.ideas.map(i => `<p class="small">• ${esc(i)}</p>`).join('')}`) +
      H.card(`<div class="card-h">${esc(e.planName)}</div>${e.plan.map(p => `<p class="small">${esc(p)}</p>`).join('')}${e.opening ? `<p class="small"><i>Ouverture : ${esc(e.opening)}</i></p>` : ''}`, 'tint-accent') +
      (e.vocab ? H.card(`<p class="small">Vocabulaire : ${esc(e.vocab)}</p>`) : '');
    return `<div class="pad"><div class="cap accent">${e.year} · ${esc(e.type)}</div><h2 class="t3">${esc(e.question)}</h2><p class="small muted">${esc(e.text)}</p>
      ${H.card(`<div class="card-h">1. Note tes idées d'abord (mots-clés)</div><textarea class="editor small-ed" rows="5" data-in="ideas">${esc(ideas)}</textarea>`)}
      <div class="hstack">${H.btn('✏️ Écrire l\'essay', 'start', { k: 'essay' })}${H.btn('Contraction', 'start', { k: 'contraction' }, 'secondary')}</div>
      <div data-live="helpbtn"></div>${help}</div>`;
  },
  live: {
    helpbtn(c) {
      const e = C.essays.find(x => x.year === c.p.year), enough = (Misc.state.essayIdeas[e.year] || '').trim().length >= 15;
      return H.btn(c.s.help ? '💡 Masquer l\'aide' : '💡 2. Comparer avec le piège, les idées et le plan', 'help', {}, 'link' + (!enough && !c.s.help ? ' disabled' : '')) +
        (!enough && !c.s.help ? '<p class="small muted">L\'aide s\'ouvre quand tu as noté quelques idées.</p>' : '');
    }
  },
  in: { ideas(v, c) { Misc.state.essayIdeas[c.p.year] = v; Misc.save(); } },
  a: {
    help(d, c) { c.s.help = !c.s.help; UI.render(); },
    start(d, c) {
      const e = C.essays.find(x => x.year === c.p.year);
      const dr = W.create(d.k, d.k === 'essay' ? e.question : `Contraction du texte ${e.year} : ${e.text}`);
      UI.push('editor', { id: dr.id });
    }
  }
};

V.editor = {
  title: c => WritingKinds[W.get(c.p.id)?.kind || 'essay'].label.split(' (')[0],
  render(c) {
    const d = W.get(c.p.id); if (!d) return '<div class="pad">Copie introuvable.</div>';
    const k = WritingKinds[d.kind];
    c.s.checked = c.s.checked || {};
    return `<div class="pad editor-page"><p class="bold small">${esc(d.prompt)}</p>
      <div class="kv sticky-count" data-live="counts"></div>
      ${k.titleCounts ? `<input class="title-in" placeholder="Titre (compte dans les mots)" data-in="title" value="${esc(d.title)}">` : ''}
      <textarea class="editor ${d.kind === 'synthese' ? 'tall' : ''}" data-in="body" autocapitalize="sentences" autocorrect="off" spellcheck="false" placeholder="Écris ici…">${esc(d.body)}</textarea>
      <div data-live="docs"></div><div data-live="issues"></div>
      ${H.card(`<div class="card-h">Avant de rendre</div>${Checklists[d.kind].map((t, i) => `<label class="check"><input type="checkbox" data-ch="chk" data-i="${i}" ${c.s.checked[i] ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}`)}
      <div data-live="finish"></div>
      ${H.btn('📋 Copier pour la correction', 'copyDraft', {}, 'link')}</div>`;
  },
  live: {
    counts(c) {
      const d = W.get(c.p.id); if (!d) return '';
      const k = WritingKinds[d.kind], t = WritingCheck.total(d), el = ((d.finished || Date.now()) - d.started) / 1000;
      const col = t >= k.range[0] && t <= k.range[1] ? Theme.good : t > k.range[1] ? Theme.flame : 'inherit';
      return `<span class="mono" style="color:${el > k.minutes * 60 ? Theme.flame : 'inherit'}">🕒 ${fmtTime(el)} <small class="muted">/ ${k.minutes} min</small></span>
        <span><b class="mono" style="color:${col}">${t} mots</b> <small class="muted">(${k.range[0]}-${k.range[1]})</small></span>`;
    },
    docs(c) {
      const d = W.get(c.p.id); if (!d || d.kind !== 'synthese') return '';
      const docs = WritingCheck.docs(d.body);
      return `<div class="docs"><span class="small">Documents cités :</span>${[1, 2, 3, 4, 5].map(n => `<i class="${docs.has(n) ? 'on' : ''}">${n}</i>`).join('')}</div>`;
    },
    issues(c) {
      const d = W.get(c.p.id); if (!d) return '';
      const is = WritingCheck.issues(d.title + ' ' + d.body, d.kind);
      return is.length ? H.card(`<div class="card-h warn">⚠️ À vérifier</div>${is.map(i => `<p class="small"><b>« ${esc(i.match)} » : </b>${esc(i.advice)}</p>`).join('')}`, 'tint-orange') : '';
    },
    finish(c) {
      const d = W.get(c.p.id); if (!d || d.finished) return '';
      const min = Math.floor(WritingKinds[d.kind].range[0] * 8 / 10), t = WritingCheck.total(d);
      return H.btn('🏁 J\'ai fini', 'finish', {}, 'primary big' + (t < min ? ' disabled' : '')) + (t < min ? `<p class="small muted">Le bouton s'active à ${min} mots.</p>` : '');
    }
  },
  in: {
    title(v, c) { const d = W.get(c.p.id); d.title = v; W.save(); },
    body(v, c) { const d = W.get(c.p.id); d.body = v; W.save(); }
  },
  ch: { chk(v, c, el) { c.s.checked[el.dataset.i] = v; } },
  a: {
    finish(d, c) { const dr = W.get(c.p.id); dr.finished = Date.now(); W.save(); P.record({ kind: 'writing', wk: dr.kind }); UI.render(); },
    copyDraft(d, c) { copyText(WritingCheck.prompt(W.get(c.p.id))).then(ok => UI.flash(ok ? 'Copié, prêt à coller dans Claude' : 'Copie impossible')); }
  }
};

// ---------- Mines-Télécom ----------
const Photos = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('apt-photos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async all() { const db = await this.open(); return new Promise(res => { const q = db.transaction('p').objectStore('p').getAll(); q.onsuccess = () => res(q.result.sort((a, b) => a.id.localeCompare(b.id))); q.onerror = () => res([]); }); },
  async add(dataURL) { const db = await this.open(); return new Promise(res => { const t = db.transaction('p', 'readwrite'); t.objectStore('p').put({ id: 'photo-' + Date.now(), data: dataURL }); t.oncomplete = res; }); },
  async remove(id) { const db = await this.open(); return new Promise(res => { const t = db.transaction('p', 'readwrite'); t.objectStore('p').delete(id); t.oncomplete = res; }); },
  list: []
};
async function reloadPhotos() { try { Photos.list = await Photos.all(); } catch { Photos.list = []; } UI.refresh(); }
function resizeImage(file, max = 1400) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg', 0.85)); };
    img.onerror = rej; img.src = url;
  });
}

const MinesScript = {
  hello: 'Good morning. Could you introduce yourself in a few words?',
  why: 'Why do you want to become an engineer?',
  doc: 'Now, have a look at this document. What can you tell me about it?',
  situation: "Thank you. Now let's imagine a situation.",
  photoRole: 'Imagine you have to describe this picture to a British friend who has never seen it, and tell them what it makes you think of.'
};

function infographic(g) {
  const max = Math.max(...g.bars.map(b => b.value));
  return `<div class="infog"><div class="t3">${esc(g.title)}</div><p class="small muted">${esc(g.subtitle)}</p>
    ${g.bars.map(b => `<div class="ib"><span class="ib-l">${esc(b.label)}</span><div class="ib-row"><i style="width:${b.value / max * 78}%"></i><b>${b.value.toLocaleString('en-GB')}</b></div></div>`).join('')}
    ${g.unit ? `<p class="tiny muted">Unit: ${esc(g.unit)}</p>` : ''}<p class="tiny muted">Source: ${esc(g.source)}</p></div>`;
}

V.mines = {
  title: 'Mines-Télécom',
  enter() { reloadPhotos(); },
  docs() { return [...C.infographics.map(g => ({ id: g.id, chart: g })), ...Photos.list.map(p => ({ id: p.id, photo: p.data }))]; },
  render() {
    const docs = this.docs();
    return H.section('', `<div class="row-block"><b>20 min, sans préparation</b><p class="small">1. Tu te présentes. 2. Tu réagis à un document (image, graphique). 3. Mise en situation liée au thème. 4. Quelques questions. Coefficient 7, note éliminatoire sous 4/20.</p>
      <p class="tiny muted">Format d'après la presse, à confirmer dans la notice officielle 2027.</p></div>` + H.row({ a: 'random', icon: '🔀', title: 'Tirer un document au hasard' })) +
      H.section('Les documents', docs.map(d => d.chart
        ? H.row({ a: 'push', x: { v: 'minesExam', p: JSON.stringify({ id: d.id }) }, icon: '📊', color: '#0a84ff', title: d.chart.title })
        : `<div class="row"><button class="row-main as-btn" data-a="push" data-v="minesExam" data-p='${esc(JSON.stringify({ id: d.id }))}'><span class="row-t">🖼️ Mon image ${esc(d.id.slice(-6))}</span></button><button class="icon-btn" data-a="delPhoto" data-id="${esc(d.id)}">🗑️</button></div>`).join('') +
        `<label class="row as-btn"><span class="row-ic" style="background:${Theme.good}">＋</span><span class="row-main"><span class="row-t">Ajouter une image (photo, dessin de presse, pub…)</span></span><input type="file" accept="image/*" data-ch="photo" hidden></label>`);
  },
  ch: { async photo(v, c, el) { const f = el.files[0]; if (!f) return; try { await Photos.add(await resizeImage(f)); await reloadPhotos(); UI.render(); } catch { UI.alert("L'image n'a pas pu être ajoutée."); } } },
  a: {
    random() { const d = pick(V.mines.docs()); UI.push('minesExam', { id: d.id }); },
    delPhoto(d) { UI.confirm('Supprimer cette image ?', 'Supprimer', async () => { await Photos.remove(d.id); await reloadPhotos(); UI.render(); }); }
  }
};

V.minesExam = {
  title: 'Oral Mines-Télécom',
  enter(c) { if (!c.s.init) { Object.assign(c.s, { init: true, phase: c.p.phase || 0, q: 0, done: false, started: false }); c.s.rec = new Recorder(); } },
  leave(c) { c.s.rec?.dispose(); },
  doc(c) { return V.mines.docs().find(d => d.id === c.p.id) || { chart: C.infographics[0] }; },
  questions(c) { const d = this.doc(c); return d.chart ? d.chart.questions : (C.extra.interview.general || []); },
  roleplay(c) { const d = this.doc(c); return d.chart ? d.chart.roleplay : MinesScript.photoRole; },
  line(c) {
    const st = c.s, qs = this.questions(c);
    return st.phase === 0 ? MinesScript.hello : st.phase === 1 ? MinesScript.doc : st.phase === 2 ? this.roleplay(c) : (qs[Math.min(st.q, qs.length - 1)] || '');
  },
  say(c) { const l = this.line(c); if (c.s.phase === 2) Speaker.sayThen(MinesScript.situation, l); else Speaker.say(l); },
  render(c) {
    const st = c.s, d = this.doc(c), qs = this.questions(c), targets = [120, 480, 360, 240], r = st.rec;
    const line = this.line(c);
    let html = `<div class="pad">${H.steps(['Présentation', 'Le document', 'Mise en situation', 'Questions'], st.phase)}
      <div class="kv"><span class="timer mono" data-live="clock"></span><span class="muted">sur 20:00</span></div>`;
    if (st.phase >= 1) html += d.chart ? infographic(d.chart) : `<img class="doc-img" src="${d.photo}" alt="">`;
    html += H.card(`<div class="exam"><span class="exam-av">👤</span><div><div class="cap" style="color:#a855f7">L'examinateur</div>
      <p>${st.phase === 0 ? `« ${esc(MinesScript.hello)} » Puis : « ${esc(MinesScript.why)} »` : `« ${esc(line)} »`}</p>
      ${H.link('🔊 Réécouter', 'again')}<p class="tiny muted">Vise environ ${targets[st.phase] / 60} min pour cette partie.</p></div></div>`, 'tint-purple');
    if (st.done) {
      const w = r.transcript ? Rewards.wpm(r.transcript, r.elapsed) : null;
      html += H.card(`<div class="card-h">Oral terminé : ${fmtTime(r.elapsed)}</div>
        ${w ? `<p style="color:${w >= 115 && w <= 165 ? Theme.good : Theme.flame}">Débit : ${Math.round(w)} mots par minute</p>` : (r.note ? `<p class="small muted">${esc(r.note)}</p>` : '')}
        ${r.url ? H.btn(r.playing ? '⏹ Arrêter' : '▶ Réécouter mon oral', 'playback', {}, 'link') : ''}
        ${r.transcript ? H.btn('📋 Copier pour une correction', 'copy', { t: `Corrige mon oral d'anglais Mines-Télécom (présentation, réaction à un document, mise en situation). Transcription automatique :\n${r.transcript}` }, 'link') : ''}`);
    } else if (!st.started) html += H.btn('🚪 Entrer dans la salle', 'enterRoom', {}, 'primary big');
    else if (r.paused) html += `<p class="center"><b>⏸ En pause : le micro est coupé.</b></p>` + H.btn('▶ Reprendre', 'resume', {}, 'primary big');
    else html += H.btn(st.phase === 3 && st.q >= qs.length - 1 ? 'Terminer l\'oral' : 'Suivant →', 'next', {}, 'primary big') + (r.isRecording ? H.btn('⏸ Mettre en pause', 'pause', {}, 'secondary') : '');
    return html + '</div>';
  },
  live: { clock(c) { const e = c.s.rec.elapsed; return `<span style="color:${e > 1200 ? Theme.flame : 'inherit'}">${fmtTime(e)}</span>`; } },
  a: {
    async enterRoom(d, c) { c.s.started = true; V.minesExam.say(c); UI.render(); await c.s.rec.start({ record: true, recognize: true, continuous: true }); },
    pause(d, c) { Speaker.el.pause(); c.s.rec.pause(); },
    async resume(d, c) { await c.s.rec.resume(); },
    again(d, c) { V.minesExam.say(c); },
    next(d, c) {
      const st = c.s, qs = V.minesExam.questions(c);
      if (st.phase < 3) { st.phase++; V.minesExam.say(c); }
      else if (st.q < qs.length - 1) { st.q++; V.minesExam.say(c); }
      else { st.rec.stop(); st.done = true; P.record({ kind: 'mines' }); }
      UI.render(true);
    },
    playback(d, c) { c.s.rec.togglePlayback(); }
  }
};

// ---------- Créatures ----------
function creatureCard(c, isNew) {
  const stage = Math.max(1, P.stage(c)), owned = P.stage(c) > 0, col = Theme.typeColor(c.type);
  return `<button class="cc" data-a="push" data-v="creature" data-p='${esc(JSON.stringify({ id: c.id }))}' style="--rar:${Theme.rarity[c.rarity]};--rw:${c.rarity === 'legendary' ? 2.5 : 1.2}px;${owned ? '' : '--ro:.25'}">
    <div class="cc-art" style="background:${owned ? col + '24' : 'var(--fill)'}">${creatureSVG(c, stage, !owned)}
      ${isNew ? '<span class="new">NOUVEAU</span>' : owned && CreatureLogic.canEvolve(c) ? `<span class="up" style="color:${Theme.good}">⬆︎</span>` : ''}</div>
    <b>${owned ? esc(c.names[stage - 1]) : '???'}</b>
    <span class="cc-meta"><i style="background:${col}"></i>${Theme.typeName(c.type)}<span>${owned ? '×' + (P.state.collection[c.id] || 0) : ''}</span></span></button>`;
}

V.creatures = {
  title: 'Créatures', large: true,
  render(c) {
    const st = P.state, f = c.s.filter || 'all';
    const shown = C.creatures.filter(x => f === 'all' || x.type === f);
    const last = st.sessions[0], rm = Misc.state.reminders;
    return `<div class="pad">
      <button class="booster-hero" data-a="booster" ${st.boostersToOpen ? '' : 'disabled'}><span class="bc-ic">🎴</span>
        <span class="bc-main"><b>${st.boostersToOpen > 0 ? `${st.boostersToOpen} booster(s) à ouvrir` : 'Prochain booster'}</b>${H.progress(st.boosterGauge, Rewards.xpPerBooster, Theme.gold)}<small>${st.boosterGauge} / ${Rewards.xpPerBooster} XP</small></span></button>
      <div class="kv" style="margin:18px 2px 8px"><h2 class="t2" style="margin:0">Ma collection</h2><b class="muted">${Object.keys(st.stages).length} / ${C.creatures.length}</b></div>
      <div class="chips">${['all', 'son', 'grammaire', 'vocab', 'oral', 'ecrit', 'culture'].map(t => `<button class="chip ${f === t ? 'on' : ''}" style="${f === t ? `background:${t === 'all' ? Theme.accent : Theme.typeColor(t)}` : ''}" data-a="filter" data-t="${t}">${t === 'all' ? 'Toutes' : Theme.typeName(t)}</button>`).join('')}</div>
      <div class="grid3">${shown.map(x => creatureCard(x)).join('')}</div>
      ${H.card(`<div class="card-h">Mes chiffres</div>
        <div class="kv"><span>XP au total</span><b>${st.totalXP}</b></div><div class="kv"><span>Meilleure série</span><b>${st.bestStreak} jours</b></div>
        <div class="kv"><span>Séances d'oral</span><b>${st.sessions.length}</b></div>
        ${last ? `<div class="kv"><span>S oubliés (dernière séance)</span><b>${last.sForgotten}</b></div>${last.wpm ? `<div class="kv"><span>Débit (dernière séance)</span><b>${Math.round(last.wpm)} mots/min</b></div>` : ''}` : ''}`)}
      ${H.card(`<div class="card-h">Réglages</div>
        ${H.select([['30', '30 XP (5 min)'], ['50', '50 XP (10 min)'], ['80', '80 XP (15 min)'], ['120', '120 XP (25 min)']], String(st.dailyGoal), 'goal', 'Objectif du jour')}
        <div class="sub-h">Rappels dans le Calendrier</div>
        <p class="tiny muted">Une appli web ne peut pas t'envoyer de notification seule : ces liens ajoutent un rappel quotidien (avec alarme) à ton Calendrier iPhone.</p>
        <div class="hstack">${H.select([5, 6, 7, 8, 9, 10].map(h => [String(h), `Journal ${h} h 15`]), String(rm.morning), 'rmMorning')}${H.btn('Ajouter', 'ics', { k: 'journal', h: rm.morning }, 'secondary')}</div>
        <div class="hstack">${H.select([16, 17, 18, 19, 20, 21, 22].map(h => [String(h), `Dose ${h} h`]), String(rm.evening), 'rmEvening')}${H.btn('Ajouter', 'ics', { k: 'dose', h: rm.evening }, 'secondary')}</div>
        <div class="sub-h">Hors ligne</div>
        <div data-live="offline"></div>
        <div class="sub-h">Sauvegarde de ta progression</div>
        <p class="tiny muted">Tes progrès sont gardés dans Safari sur ce téléphone. Fais une copie de temps en temps : si Safari efface ses données, tu pourras tout récupérer.</p>
        <div class="hstack">${H.btn('Exporter', 'export', {}, 'secondary')}<label class="btn secondary">Importer<input type="file" accept=".json,application/json,text/plain" data-ch="import" hidden></label></div>
        ${H.btn('Tout remettre à zéro', 'reset', {}, 'link red-t')}
        <p class="tiny muted center">Anglais PT · version web ${APP_VERSION}</p>`)}
    </div>`;
  },
  live: {
    offline() {
      const s = OfflineState;
      if (s.busy) return `<p class="small">Téléchargement… ${s.done} / ${s.total}</p>${H.progress(s.done, s.total)}`;
      return `<p class="tiny muted">Les voix et l'appli marchent déjà sans réseau. Les ${C.subjects.length} sujets et les fiches d'actualité (65 Mo) se téléchargent quand tu les écoutes, ou d'un coup ici (en wifi).</p>${s.msg ? `<p class="small">${esc(s.msg)}</p>` : ''}${H.btn('Tout télécharger pour hors ligne', 'offline', {}, 'secondary')}`;
    }
  },
  ch: {
    goal(v) { P.setDailyGoal(+v); UI.render(); },
    rmMorning(v) { Misc.state.reminders.morning = +v; Misc.save(); UI.render(); },
    rmEvening(v) { Misc.state.reminders.evening = +v; Misc.save(); UI.render(); },
    import(v, c, el) {
      const f = el.files[0]; if (!f) return;
      f.text().then(t => UI.confirm('Remplacer ta progression actuelle par celle du fichier ?', 'Importer', () => { try { Backup.restore(t); UI.flash('Progression restaurée'); UI.render(); } catch (e) { UI.alert('Fichier illisible : ' + e.message); } }, false));
    }
  },
  a: {
    booster() { UI.openModal('booster'); },
    filter(d, c) { c.s.filter = d.t; UI.render(); },
    ics(d) { location.href = `ics/${d.k}-${d.h}.ics`; },
    export() {
      const blob = new Blob([Backup.dump()], { type: 'application/json' });
      const file = new File([blob], `anglais-pt-${DayKey.key()}.json`, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: 'Sauvegarde Anglais PT' }).catch(() => { });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); }
    },
    offline() { downloadAllAudio(); },
    reset() { UI.confirm('Effacer tous tes XP, ta série, tes créatures et tes séances ?', 'Tout effacer', () => { P.reset(); UI.render(); }); }
  }
};

const OfflineState = { busy: false, done: 0, total: 0, msg: '' };
async function downloadAllAudio() {
  if (OfflineState.busy || !('caches' in window)) { if (!('caches' in window)) UI.alert('Ce navigateur ne permet pas le téléchargement hors ligne.'); return; }
  const urls = [...C.subjects.map(s => C.audioURL(s.id)), ...C.news.map(n => C.audioURL(n.id))];
  Object.assign(OfflineState, { busy: true, done: 0, total: urls.length, msg: '' });
  const cache = await caches.open('apt-audio');
  let failed = 0;
  for (const u of urls) {
    try { if (!(await cache.match(u))) { const r = await fetch(u); if (r.ok) await cache.put(u, r); else failed++; } } catch { failed++; }
    OfflineState.done++;
  }
  OfflineState.busy = false;
  OfflineState.msg = failed ? `${failed} fichier(s) n'ont pas pu être téléchargés. Réessaie en wifi.` : 'Tout est disponible hors ligne.';
  UI.refresh();
}

V.creature = {
  title: '', bg: 'plain',
  render(c) {
    const cr = C.creatures.find(x => x.id === c.p.id), stage = P.stage(cr), col = Theme.typeColor(cr.type);
    let evo = '';
    if (stage >= 1 && stage < 3) {
      const need = cr.thresholds[stage - 1], have = CreatureLogic.value(cr), cards = P.state.collection[cr.id] || 0, needCards = Rewards.copiesToEvolve[stage - 1];
      const prow = (l, v, t, color) => `<div class="kv"><span>${esc(l)}</span><b class="mono">${Math.min(v, t)} / ${t}</b></div>${H.progress(Math.min(v, t), Math.max(1, t), color)}`;
      evo = H.card(`<div class="card-h">Pour évoluer en ${esc(cr.names[stage])}</div>${prow('Cartes', cards, needCards, Theme.gold)}<div style="height:10px"></div>${prow(capFirst(CreatureLogic.label(cr)), have, need, col)}`) +
        H.btn('✨ Faire évoluer', 'evolve', {}, 'primary big' + (CreatureLogic.canEvolve(cr) ? '' : ' disabled'));
    } else if (stage === 3) evo = `<p class="bold center" style="color:${Theme.gold}">👑 Forme finale atteinte</p>`;
    return `<div class="pad center">
      <div class="cd-art ${c.s.flash ? 'flash' : ''}" style="background:${col}29">${creatureSVG(cr, Math.max(1, stage), stage === 0)}</div>
      <h1 class="t1">${stage === 0 ? 'Pas encore capturée' : esc(cr.names[stage - 1])}</h1>
      <div class="hstack center-x"><span class="tag" style="background:${col};color:#fff">${Theme.typeName(cr.type)}</span><span class="tag" style="background:${Theme.rarity[cr.rarity]}33">${Theme.rarityLabel[cr.rarity]}</span>${stage > 0 ? `<b class="small">Stade ${stage}/3</b>` : ''}</div>
      <p>${esc(cr.lore)}</p>
      ${stage > 0 && cr.say[0] ? H.btn(`🔊 <i>« ${esc(cr.say[0])} »</i>`, 'say', { t: cr.say[0] }, 'link') : ''}
      <div class="evo-line">${[0, 1, 2].map(i => `<div><div class="evo-art">${creatureSVG(cr, i + 1, stage < i + 1)}</div><small class="bold">${stage >= i + 1 ? esc(cr.names[i]) : '?'}</small></div>${i < 2 ? '<span class="muted">›</span>' : ''}`).join('')}</div>
      <div style="text-align:left">${evo}</div></div>`;
  },
  a: {
    evolve(d, c) {
      const cr = C.creatures.find(x => x.id === c.p.id);
      if (!CreatureLogic.canEvolve(cr)) return;
      c.s.flash = true; UI.render(); if (navigator.vibrate) navigator.vibrate([20, 40, 60]);
      setTimeout(() => { P.evolve(cr); c.s.flash = false; UI.render(); }, 600);
    }
  }
};

V.booster = {
  title: 'Booster', hideNav: true, bg: 'hero-bg', noMini: true,
  render(c) {
    const st = c.s, r = st.result;
    let html = `<div class="bo"><div class="bo-top"><button class="bo-x" data-a="close">✕</button></div>`;
    if (r) {
      const all = st.revealed >= r.creatures.length;
      html += `<p class="bo-msg">${all ? 'Booster ouvert !' : 'Touche une carte pour la retourner'}</p><div class="bo-cards">${r.creatures.map((cr, i) => i < st.revealed
        ? `<div class="bo-card show" style="border-color:${Theme.rarity[cr.rarity]};border-width:${cr.rarity === 'legendary' ? 3 : 1.5}px"><div class="bo-art">${creatureSVG(cr, 1)}</div><b>${esc(cr.names[0])}</b><small style="color:${Theme.rarity[cr.rarity]}">${Theme.rarityLabel[cr.rarity]}</small><span class="${r.newIDs.has(cr.id) ? 'got' : 'plus'}">${r.newIDs.has(cr.id) ? 'Capturée !' : '+1 carte'}</span></div>`
        : `<button class="bo-card back ${i === st.revealed ? 'next' : ''}" data-a="flip" data-i="${i}">?</button>`).join('')}</div>`;
      if (all) {
        html += `<div class="bo-bonus">${r.joker ? '<p>🛡️ Bonus : un joker de série</p>' : ''}${r.doubleXP ? `<p style="color:${Theme.gold}">⚡ Bonus : XP x2 pendant 20 min</p>` : ''}
          <p class="small">Une créature évolue quand tu as assez de cartes ET que tu progresses vraiment sur son point de langue.</p></div><div class="flex1"></div>
          ${P.state.boostersToOpen > 0 ? `<button class="bo-btn" data-a="open">Ouvrir le suivant (${P.state.boostersToOpen})</button>` : '<button class="bo-btn" data-a="close">Voir ma collection</button>'}`;
      } else html += '<div class="flex1"></div>';
    } else {
      html += `<div class="flex1"></div><div class="pack ${st.tearing ? 'tear' : ''}"><span>✨</span><b>BOOSTER</b><small>3 créatures</small></div>
        <p class="bo-msg">${P.state.boostersToOpen} booster(s) à ouvrir</p><div class="flex1"></div>
        <button class="bo-btn" data-a="tear" ${P.state.boostersToOpen ? '' : 'disabled'}>Ouvrir</button>`;
    }
    return html + '</div>';
  },
  a: {
    close() { UI.closeModal(); },
    tear(d, c) { c.s.tearing = true; UI.render(); if (navigator.vibrate) navigator.vibrate(30); setTimeout(() => V.booster.a.open(d, c), 380); },
    open(d, c) { c.s.revealed = 0; c.s.tearing = false; c.s.result = P.openBooster(); UI.render(); },
    flip(d, c) {
      if (+d.i !== c.s.revealed) return;
      c.s.revealed++; if (navigator.vibrate) navigator.vibrate(25);
      const cr = c.s.result.creatures[+d.i]; if (cr.say[0]) Speaker.say(cr.say[0]);
      UI.render();
    }
  }
};
