'use strict';
/* Aujourd'hui, Oral, séances. */

const suggestedSubject = () => C.subjects.find(s => !P.status(s.id).done && s.y !== '2026');

function doseRow(a, x, icon, color, title, detail, xp) {
  const data = Object.entries(x).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<button class="dose" data-a="${a}" ${data}>
    <span class="dose-ic" style="background:linear-gradient(160deg,${color},${color}cc)">${icon}</span>
    <span class="dose-main"><b>${esc(title)}</b><small>${esc(detail)}</small></span>
    <span class="xp" style="color:${color};background:${color}1f">${esc(xp)}</span></button>`;
}

V.today = {
  title: "Aujourd'hui", bg: 'grouped',
  enter() { Journal.refresh(); },
  render() {
    const lv = P.level, st = P.state, h = new Date().getHours();
    const greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const exam = DayKey.date('2027-05-03'), today = DayKey.date(DayKey.key());
    const n = Math.round((exam - today) / 86400000);
    const s = suggestedSubject();
    const due = S.dueCount();
    return `<div class="pad">
      <div class="hero">
        <div class="hero-top"><div><h2>${greet}</h2><p>${n > 0 ? `J-${n} avant les écrits` : 'Bonne chance pour les concours'}</p></div>
          <div class="flame"><span>🔥</span><b>${P.currentStreak}</b></div></div>
        <div class="hero-row">${H.ring(P.goalProgress, P.goalProgress >= 1)}
          <div class="hero-goal"><b>${P.goalProgress >= 1 ? 'Objectif du jour atteint' : 'Objectif du jour'}</b>
            <p>${P.todayXP} / ${st.dailyGoal} XP · environ 10 min</p>
            <div class="hero-chips"><span>⭐ Niv. ${lv.level}</span><span>🛡️ ${st.jokers}</span>${P.doubleXPActive ? '<span class="gold">⚡ x2</span>' : ''}</div>
            ${H.progress(lv.current, lv.next, '#fff')}</div></div>
      </div>
      <button class="booster-card" data-a="booster" ${st.boostersToOpen ? '' : 'disabled'}>
        <span class="bc-ic">🎴</span>
        <span class="bc-main"><b>${st.boostersToOpen > 0 ? `${st.boostersToOpen} booster(s) de créatures` : 'Prochain booster'}</b>
          ${H.progress(st.boosterGauge, Rewards.xpPerBooster, Theme.gold)}<small>${st.boosterGauge} / ${Rewards.xpPerBooster} XP</small></span>
        ${st.boostersToOpen ? '<span class="bc-open">Ouvrir</span>' : ''}</button>
      ${pausedRow()}
      <h3 class="h3">Ta dose de 10 min</h3>
      ${doseRow('push', { v: 'journal' }, '🎧', '#14b8b8', 'Le journal du matin', Journal.latest?.title || "L'actualité du jour en 5 brèves", '+8 XP')}
      ${doseRow('push', { v: 'vocabSession', p: '{}' }, '🗂️', Theme.good, 'Vocabulaire', due ? `${due} mot(s) à revoir aujourd'hui` : 'De nouveaux mots du concours', '+2 à 4 XP / mot')}
      ${doseRow('push', { v: 'phono' }, '〰️', Theme.flame, 'Prononciation (point faible, XP x2)', 'Les -s, -ed, TH et l\'accent de mot', '+4 XP / mot')}
      ${s ? doseRow('push', { v: 'session', p: JSON.stringify({ id: s.id, palier: st.palier }) }, '🎙️', Theme.accent, `Séance palier ${st.palier}`, `${s.id} · ${s.t}`, `+${20 + 4 * st.palier} XP`) : ''}
      ${doseRow('push', { v: 'interview' }, '🗣️', '#a855f7', "Une question d'entretien", '1 min pour répondre à voix haute', '+6 XP')}
      ${st.recent.length ? H.card(`<div class="card-h">Derniers gains</div>${st.recent.slice(0, 6).map(e => `<div class="kv"><span>${esc(e.label)}</span><b class="accent mono">+${e.xp}</b></div>`).join('')}`) : ''}
      ${installHint()}
    </div>`;
  },
  a: { booster() { UI.openModal('booster'); } }
};

// Séance mise en pause pendant la préparation : gardée même si l'iPhone ferme l'appli.
const PausedSession = {
  get() { const m = Store.load('sessionPause', () => ({})); return m.id ? m : null; },
  set(m) { Store.save('sessionPause', m); }
};
function pausedRow() {
  const m = PausedSession.get(); if (!m) return '';
  return H.card(`<div class="card-h">⏸ Séance en pause</div><p class="small muted">Sujet ${esc(m.id)} · palier ${m.palier} · préparation arrêtée à ${fmtTime(m.prep)}</p>${H.btn('▶ Retrouver ma séance', 'push', { v: 'session', p: JSON.stringify({ id: m.id, palier: m.palier, resume: true }) }, 'primary')}`, 'tint-orange');
}

function installHint() {
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (standalone) return '';
  return H.card(`<div class="card-h">📲 Installe l'appli</div><p class="small">Dans Safari, touche le bouton Partager <b>⬆︎</b>, puis « Sur l'écran d'accueil ». L'appli s'ouvre alors en plein écran, marche hors ligne et garde ta progression.</p>`, 'tint-accent');
}

// ---------- Oral ----------
V.oral = {
  title: 'Oral', large: true,
  render() {
    const p = C.palier(P.state.palier), s = suggestedSubject(), st = P.state;
    const paused = pausedRow();
    let html = `${paused ? `<div class="pad-x">${paused}</div>` : ''}<div class="list"><div class="row-block">
      <div class="kv"><span class="cap accent">Palier ${p.n} sur 5</span><span class="cap">${Math.min(3, P.successes(p.n))}/3 réussies</span></div>
      <div class="caps">${[1, 2, 3, 4, 5].map(i => `<i style="background:${i < p.n ? Theme.good : i === p.n ? Theme.accent : 'var(--fill)'}"></i>`).join('')}</div>
      <div class="t3">${esc(p.t)}</div><p>${esc(p.do)}</p>
      <p class="small muted">Préparation : ${esc(p.prepTxt)} · Parole : ${esc(p.talkTxt)}</p>
      <p class="small muted">Réussie si : ${esc(p.ok)}</p>
      ${P.canLevelUpPalier ? H.btn(`Passer au palier ${p.n + 1} (+1 booster)`, 'levelup', {}, 'primary green') : ''}
    </div>
    ${s ? H.row({ a: 'push', x: { v: 'session', p: JSON.stringify({ id: s.id, palier: p.n }) }, icon: '▶', title: `Séance sur un sujet pas encore fait (${s.id})` }) : ''}
    ${H.row({ a: 'push', x: { v: 'library' }, icon: '📚', color: '#ff9f0a', title: 'Choisir un sujet dans la bibliothèque' })}</div>`;
    html += H.section('Méthode',
      H.row({ a: 'push', x: { v: 'method' }, icon: '🔢', color: '#0a84ff', title: "Les 4 plans et l'algorithme du commentaire" }) +
      H.row({ a: 'push', x: { v: 'demo' }, icon: '🚆', color: '#30b0c7', title: 'Démo pas à pas : le sujet sur les trains' }) +
      H.row({ a: 'push', x: { v: 'gabarit' }, icon: '📄', color: '#8e8e93', title: 'Gabarit du compte rendu' }));
    html += H.section('Autres concours', H.row({ a: 'push', x: { v: 'mines' }, icon: '🖼️', color: '#a855f7', title: 'Oral Mines-Télécom (document, sans préparation)' }));
    html += H.section('Entraînement rapide',
      H.row({ a: 'push', x: { v: 'interview' }, icon: '🗣️', color: '#a855f7', title: "Questions d'entretien (1 min)" }) +
      H.row({ a: 'push', x: { v: 'phono' }, icon: '〰️', color: Theme.flame, title: 'Prononciation' }));
    if (st.sessions.length) html += H.section('Mes dernières séances', st.sessions.slice(0, 8).map(s => H.row({
      title: `${s.subjectID} · palier ${s.palier}`, detail: new Date(s.date).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
      right: `<span class="r-col"><span class="mono small">${fmtTime(s.talkSeconds)} · ${s.sForgotten} S</span>${s.wpm ? `<small class="muted">${Math.round(s.wpm)} mots/min</small>` : ''}</span><span style="color:${s.success ? Theme.good : 'var(--muted)'}">${s.success ? '✔︎' : '✕'}</span>`, html: false
    })).join(''));
    return html;
  },
  a: { levelup() { P.levelUpPalier(); UI.render(); } }
};

V.library = {
  title: 'Bibliothèque',
  render(c) {
    const f = Object.assign({ year: 'all', theme: 'all', type: 'all', status: 'all' }, c.s);
    const list = C.subjects.filter(s => {
      const st = P.status(s.id);
      return (f.year === 'all' || s.y === f.year) && (f.theme === 'all' || s.th.includes(f.theme)) && (f.type === 'all' || s.ty === f.type) &&
        (f.status === 'all' || (f.status === 'new' && !st.done) || (f.status === 'done' && st.done) || (f.status === 'review' && st.review));
    });
    return `<div class="list filters">
      ${H.select([['all', 'Toutes'], ['2023', '2023'], ['2024', '2024'], ['2025', '2025']], f.year, 'year', 'Année')}
      ${H.select([['all', 'Tous'], ...Labels.themes], f.theme, 'theme', 'Thème')}
      ${H.select([['all', 'Tous'], ...['M', 'I', 'P', 'T'].map(k => [k, Labels.types[k]])], f.type, 'type', 'Type de plan')}
      ${H.select([['all', 'Tous'], ['new', 'Pas encore faits'], ['done', 'Faits'], ['review', 'À revoir']], f.status, 'status', 'Statut')}
    </div>` + H.section(`${list.length} sujets`, list.map(s => {
      const st = P.status(s.id);
      return H.row({ a: 'push', x: { v: 'subject', p: JSON.stringify({ id: s.id }) }, title: s.t, detail: `${s.id} · ${Labels.types[s.ty] || ''} · ${s.th.map(t => Labels.theme(t)).join(', ')}`, right: `${st.review ? '🔖' : ''}${st.done ? `<span style="color:${Theme.good}">✔︎</span>` : ''}` });
    }).join(''));
  },
  ch: { year(v, c) { c.s.year = v; UI.render(); }, theme(v, c) { c.s.theme = v; UI.render(); }, type(v, c) { c.s.type = v; UI.render(); }, status(v, c) { c.s.status = v; UI.render(); } }
};

function planCard(plan) {
  const axis = (t, a) => `<div class="axis"><b>${esc(t)}</b>${a.q.map(q => `<div class="small">• ${esc(q)}</div>`).join('')}${a.p.map(p => `<div class="small accent"><i>${esc(p)}</i></div>`).join('')}</div>`;
  return H.card(`<div class="card-h">Plan ${esc(plan.name)}</div><p class="muted small">${esc(plan.t)}</p><p><i>${esc(plan.prob)}</i></p>
    ${axis('I. ' + plan.a1.t, plan.a1)}${axis('II. ' + plan.a2.t, plan.a2)}<p><b>Conclusion : </b><i>${esc(plan.c)}</i></p>
    <p class="small warn">⚠️ ${esc(plan.trap)}</p>`, 'tint-accent');
}

V.subject = {
  title: c => `Sujet ${c.p.id}`,
  render(c) {
    const s = C.subject(c.p.id), st = P.status(s.id);
    return `<div class="pad">
      <div class="cap accent">${s.id} · ${s.y} · plan ${esc(Labels.types[s.ty] || '')}</div>
      <h2 class="t2">${st.unlocked ? esc(s.t) : 'Titre masqué, comme au concours'}</h2>
      ${H.card(H.player(s.id, `Sujet ${s.id}`, C.audioURL(s.id)))}
      <p class="small muted">Écoutes : ${st.listens}</p>
      ${H.btn(`🎙️ Faire une séance palier ${P.state.palier} sur ce sujet`, 'push', { v: 'session', p: JSON.stringify({ id: s.id, palier: P.state.palier }) }, 'primary big')}
      ${st.done ? `<p style="color:${Theme.good}"><b>✔︎ Sujet fait</b></p>${H.link('Remettre dans « Pas encore faits »', 'done')}` : H.btn('✔︎ Marquer comme fait', 'done', {}, 'secondary')}
      ${H.link(st.review ? '🔖 Retirer de « À revoir »' : '🔖 Mettre dans « À revoir »', 'review')}
      ${st.unlocked ? planCard(C.plan(s)) + H.card(`<div class="card-h">Le texte</div><p class="small muted">${esc(s.s)}</p><p class="text">${esc(s.x)}</p>`)
        : H.card(`<div class="card-h">🔒 Texte et pistes verrouillés</div><p class="small">Ils s'ouvrent quand tu as fait une séance sur ce sujet. Règle d'or : enregistre-toi avant de regarder.</p>${H.link('Ouvrir quand même', 'unlock')}`)}
    </div>`;
  },
  a: {
    done(d, c) { P.toggleDone(c.p.id); UI.render(); },
    review(d, c) { P.toggleReview(c.p.id); UI.render(); },
    unlock(d, c) { UI.confirm('Si tu lis le texte maintenant, une séance sur ce sujet ne comptera plus comme honnête.', 'Ouvrir le texte', () => { P.unlockText(c.p.id); UI.render(); }); }
  }
};

V.method = {
  title: 'Méthode',
  enter() { setTimeout(() => P.record({ kind: 'readMethod', id: 'plans' }), 400); },
  render() {
    const f = C.plans.finder;
    let html = H.section('Choisir son plan en 10 secondes', `<div class="row-block"><p>${esc(C.plans.order)}</p></div>`);
    for (const k of ['M', 'T', 'I', 'P']) {
      const p = C.plans.plans[k]; if (!p) continue;
      html += `<div class="sec-h">Plan ${esc(p.name)}</div><div class="pad-x"><p class="small muted">${esc(p.spot)}</p>${planCard(p)}
        ${H.card(`<b>Exemple : sujet ${esc(p.ex.id)}</b><p class="small"><i>${esc(p.ex.prob)}</i></p><p class="small">I. ${esc(p.ex.a1)}</p><p class="small">II. ${esc(p.ex.a2)}</p><p class="small"><i>${esc(p.ex.c)}</i></p>`)}</div>`;
    }
    html += H.section('Trouver ses idées', `<div class="row-block"><b>${esc(f.rule)}</b><p class="small">${esc(f.peste_how)}</p>
      ${f.peste.filter(r => r.length >= 2).map(r => `<p class="small"><b>${esc(r[0])} : </b>${esc(r[1])}</p>`).join('')}
      <p class="small" style="margin-top:8px">${esc(f.conseq_how)}</p>${f.conseq.map(x => `<p class="small">• ${esc(x)}</p>`).join('')}
      <p class="small" style="margin-top:8px">${esc(f.where_how)}</p>${f.where.map(x => `<p class="small">• ${esc(x)}</p>`).join('')}</div>`);
    return html;
  }
};

V.demo = {
  title: 'Démo : les trains', bg: 'plain',
  render(c) {
    const steps = C.extra.demoSteps, i = c.s.step || 0;
    return `<div class="pad">${H.progress(i + 1, steps.length)}
      <div class="cap accent" style="margin-top:10px">Étape ${i + 1} sur ${steps.length}</div>
      <div class="demo-step"><h2 class="t2">${esc(steps[i].t)}</h2><p class="text">${esc(steps[i].th)}</p></div>
      <div class="hstack">${H.btn('Précédent', 'prev', {}, 'secondary' + (i === 0 ? ' disabled' : ''))}${H.btn(i === steps.length - 1 ? 'Terminé' : 'Suivant', 'next')}</div></div>`;
  },
  a: {
    prev(d, c) { if ((c.s.step || 0) > 0) { c.s.step--; UI.render(true); } },
    next(d, c) { const n = C.extra.demoSteps.length; if ((c.s.step || 0) < n - 1) { c.s.step = (c.s.step || 0) + 1; UI.render(true); } else { P.record({ kind: 'readMethod', id: 'demo' }); UI.back(); } }
  }
};

V.gabarit = {
  title: 'Compte rendu',
  render() {
    return H.section('', C.extra.gabaritCR.map(r => `<div class="row-block"><div class="cap accent">${esc(r.label)}</div><p>${esc(r.text)}</p></div>`).join(''),
      'Le compte rendu dure 4 min au maximum. Il est hiérarchisé, pas linéaire (rapport du jury 2026).');
  }
};

// ---------- Séance ----------
const STEP_LABELS = ['Écoute', 'Prépa', 'Parole', 'Bilan'];
V.session = {
  title: c => `Palier ${c.p.palier} · ${c.p.id}`, noMini: false,
  enter(c) {
    if (!c.s.init) {
      Object.assign(c.s, { init: true, step: 0, notes: ['', '', '', ''], sCount: 0, honest: !P.status(c.p.id).unlocked, wasUnlocked: P.status(c.p.id).unlocked });
      c.s.rec = new Recorder();
      const m = c.p.resume && PausedSession.get();
      if (m && m.id === c.p.id) Object.assign(c.s, { step: 1, notes: m.notes, prepBase: m.prep, paused: true });
    }
  },
  prepTime(st) { return (st.prepBase || 0) + (st.paused ? 0 : (Date.now() - st.prepStart) / 1000); },
  render(c) {
    const s = C.subject(c.p.id), p = C.palier(c.p.palier), st = c.s;
    let body = '';
    if (st.step === 0) body = `<div class="t3">${esc(p.t)}</div><p>${esc(p.do)}</p>
      <p class="small muted">Comme au concours : pas de titre ni de source. Écoute 1 sans rien noter, puis remplis tes 4 cases.</p>
      ${H.card(H.player(s.id, `Séance ${s.id}`, C.audioURL(s.id)))}
      ${H.btn('⏱️ Lancer la préparation', 'startPrep', {}, 'primary big')}`;
    else if (st.step === 1 && st.paused) body = `<div class="center"><div class="big-emoji">⏸</div><h2 class="t2">Séance en pause</h2>
      <div class="timer huge mono" data-live="prep"></div>
      <p class="small muted">Le chrono est arrêté et tes notes sont gardées. Tu peux quitter l'appli : tu retrouveras ta séance dans l'onglet Oral.</p>
      ${H.btn('▶ Reprendre', 'resumePrep', {}, 'primary big')}
      ${H.link('Abandonner cette séance', 'dropPrep')}</div>`;
    else if (st.step === 1) {
      const plan = C.plan(s);
      body = `<div class="timer-row"><span class="timer mono" data-live="prep"></span><span class="small muted">${p.prep > 0 ? `de préparation (${esc(p.prepTxt)})` : 'chrono libre'}</span></div>
      ${H.btn('⏸ Mettre en pause', 'pausePrep', {}, 'secondary')}
      ${H.card(H.player(s.id, `Séance ${s.id}`, C.audioURL(s.id)))}
      <div class="card-h">Tes 4 cases (des mots-clés, pas de phrases)</div>
      ${['Qui / quoi', 'Faits et chiffres', 'Ce qui pousse (POUR)', 'Ce qui coince (CONTRE)'].map((l, i) => `<label class="field"><span>${l}</span><textarea rows="2" data-in="note" data-i="${i}" placeholder="…">${esc(st.notes[i])}</textarea></label>`).join('')}
      ${p.com > 0 ? H.disclosure('plan', `Aide : ton plan ${plan.name} (choisis-le toi-même d'abord)`, planCard(plan), isOpen(c, 'plan')) : ''}
      ${H.disclosure('gab', 'Aide : gabarit du compte rendu', C.extra.gabaritCR.map(r => `<p class="small"><b>${esc(r.label)}</b><br>${esc(r.text)}</p>`).join(''), isOpen(c, 'gab'))}
      ${H.btn('🎙️ Je parle (enregistrement)', 'startTalk', {}, 'primary big')}`;
    } else if (st.step === 2) {
      body = `<div class="center">
        ${st.rec.denied ? `<p class="warn">Le micro est refusé. Autorise-le dans Réglages › Safari › Micro.</p>` : ''}
        <div class="timer huge mono" data-live="talk"></div>
        <p>Objectif : ${esc(p.talkTxt)}. Minimum pour réussir : ${fmtTime(p.min)}.</p>
        <div data-live="talkbar"></div>
        <p class="small muted">Pense aux -s : the journalist explainS, it dependS on, costS.</p>
        <p class="small muted">Finis par : « That's the end of my commentary. »</p>
        ${st.rec.paused ? `<p><b>⏸ En pause : le micro est coupé.</b></p><p class="small muted">Laisse l'appli ouverte en arrière-plan. Si l'iPhone la ferme, ce que tu viens d'enregistrer est perdu.</p>` : ''}
        ${st.rec.isRecording ? (st.rec.paused ? H.btn('▶ Reprendre', 'resumeTalk', {}, 'primary big') : H.btn('⏸ Mettre en pause', 'pauseTalk', {}, 'secondary big')) : ''}
        ${st.rec.isRecording ? H.btn('⏹ J\'ai fini', 'stopTalk', {}, 'primary big red') : H.btn('🎙️ Démarrer l\'enregistrement', 'startTalk', {}, 'primary big')}
        ${SR ? '' : '<p class="small muted">La transcription n\'est pas disponible dans ce navigateur : le débit ne sera pas mesuré.</p>'}
      </div>`;
    } else if (st.step === 3) body = this.review(c, s, p);
    else body = this.done(c, s, p);
    return `<div class="pad">${H.steps(STEP_LABELS, Math.min(3, st.step))}${body}</div>`;
  },
  wpm(st) { return st.rec.transcript ? Rewards.wpm(st.rec.transcript, st.rec.elapsed) : null; },
  success(st, p) { return st.honest && Math.floor(st.rec.elapsed) >= p.min; },
  review(c, s, p) {
    const st = c.s, w = this.wpm(st), last = P.state.sessions[0], ok = this.success(st, p);
    return `${H.card(`<div class="kv"><div><small class="muted">Temps de parole</small><div class="t2 mono">${fmtTime(st.rec.elapsed)}</div></div>
      <div style="text-align:right"><small class="muted">Débit</small><div class="t2" style="color:${w ? (w >= 115 && w <= 165 ? Theme.good : Theme.flame) : 'inherit'}">${w ? Math.round(w) + ' mots/min' : (st.rec.transcript === null && SR ? 'calcul…' : '—')}</div></div></div>`)}
      ${w ? `<p class="small">${w < 115 ? 'Un peu lent : vise 120 à 160 mots par minute, sans « euh » entre chaque mot.' : w > 165 ? 'Trop rapide : ralentis, articule les fins de mots.' : 'Bon débit, naturel et clair.'}</p>` : ''}
      ${st.rec.url ? H.btn(st.rec.playing ? '⏹ Arrêter' : '▶ Réécouter mon oral', 'playback', {}, 'secondary big') : ''}
      ${H.card(`<div class="card-h">Compte tes S oubliés en réécoutant</div><div class="counter"><button class="round" data-a="sMinus">−</button><b class="mono">${st.sCount}</b><button class="round" data-a="sPlus">+</button>
        ${last ? `<span class="small muted">La dernière fois : ${last.sForgotten}</span>` : ''}</div>`)}
      ${st.rec.transcript ? H.disclosure('tr', 'Ce que le téléphone a compris', `<p class="small">${esc(st.rec.transcript)}</p><p class="tiny muted">La transcription corrige parfois tes fautes toute seule : elle sert au débit, pas à la grammaire.</p>`, isOpen(c, 'tr')) + H.btn('📋 Copier pour la correction', 'copy', { t: this.prompt(c, st.rec.transcript) }, 'link') : (st.rec.note ? `<p class="small muted">${esc(st.rec.note)}</p>` : '')}
      <label class="toggle ${st.wasUnlocked ? 'disabled' : ''}"><span>Je n'ai regardé ni le texte ni les pistes avant de parler</span><input type="checkbox" data-ch="honest" ${st.honest ? 'checked' : ''} ${st.wasUnlocked ? 'disabled' : ''}><i></i></label>
      ${st.wasUnlocked ? '<p class="small muted">Tu avais déjà ouvert le texte de ce sujet : la séance compte, mais pas comme réussie.</p>' : ''}
      <p class="bold" style="color:${ok ? Theme.good : 'var(--muted)'}">${ok ? `Séance réussie (${esc(p.ok)}).` : `Pas encore réussie : ${esc(p.ok)}.`}</p>
      ${H.btn('✓ Enregistrer la séance', 'save', {}, 'primary big')}`;
  },
  prompt(c, t) { return `Corrige mon oral d'anglais (banque PT), séance palier ${c.p.palier} sur le sujet ${c.p.id}.\nTemps de parole : ${fmtTime(c.s.rec.elapsed)}. S oubliés comptés : ${c.s.sCount}.\nTranscription automatique (elle peut avoir corrigé certaines fautes) :\n${t}`; },
  done(c, s, p) {
    const ok = c.s.success;
    return `<div class="center" style="padding-top:20px"><div class="big-emoji">${ok ? '🏅' : '👍'}</div>
      <h2 class="t2">${ok ? 'Séance réussie' : 'Séance enregistrée'}</h2>
      <p>${Math.min(3, P.successes(c.p.palier))}/3 séances réussies au palier ${c.p.palier}</p>
      ${P.canLevelUpPalier && c.p.palier === P.state.palier ? H.btn(`Passer au palier ${c.p.palier + 1}`, 'levelup', {}, 'primary green') : ''}
      <p class="small muted">Le texte et les pistes de ce sujet sont maintenant ouverts.</p>
      ${H.btn('📄 Voir le texte et le plan', 'push', { v: 'subject', p: JSON.stringify({ id: s.id }) }, 'secondary')}</div>`;
  },
  live: {
    prep(c) { const p = C.palier(c.p.palier); const el = V.session.prepTime(c.s); const left = p.prep - el; return `<span style="color:${p.prep > 0 && left < 60 ? Theme.flame : 'inherit'}">${p.prep > 0 ? fmtTime(Math.max(0, left)) : fmtTime(el)}</span>`; },
    talk(c) { const p = C.palier(c.p.palier), e = c.s.rec.elapsed; const col = e > (p.talk[p.talk.length - 1] || 600) ? Theme.flame : e >= p.min ? Theme.good : 'inherit'; return `<span style="color:${col}">${fmtTime(e)}</span>`; },
    talkbar(c) { const p = C.palier(c.p.palier); return H.progress(Math.min(c.s.rec.elapsed, p.min), p.min, Theme.good); }
  },
  in: { note(v, c, el) { c.s.notes[+el.dataset.i] = v; } },
  ch: { honest(v, c) { c.s.honest = v; UI.render(); } },
  a: {
    startPrep(d, c) { c.s.prepBase = 0; c.s.prepStart = Date.now(); c.s.step = 1; UI.render(true); },
    pausePrep(d, c) {
      const st = c.s; st.prepBase = V.session.prepTime(st); st.paused = true; Player.pause();
      PausedSession.set({ id: c.p.id, palier: c.p.palier, prep: st.prepBase, notes: st.notes }); UI.render(true);
    },
    resumePrep(d, c) { c.s.prepStart = Date.now(); c.s.paused = false; PausedSession.set({}); UI.render(true); },
    dropPrep() { UI.confirm('Abandonner cette séance ? Tes notes seront effacées.', 'Abandonner', () => { PausedSession.set({}); UI.back(); }); },
    pauseTalk(d, c) { c.s.rec.pause(); },
    async resumeTalk(d, c) { await c.s.rec.resume(); },
    async startTalk(d, c) {
      if (c.s.step === 1) c.s.prepElapsed = V.session.prepTime(c.s);
      Player.pause(); c.s.step = 2; UI.render(true);
      await c.s.rec.start({ record: true, recognize: true, continuous: true });
    },
    stopTalk(d, c) { c.s.rec.stop(); c.s.step = 3; UI.render(true); },
    playback(d, c) { c.s.rec.togglePlayback(); },
    sMinus(d, c) { if (c.s.sCount > 0) c.s.sCount--; UI.render(); },
    sPlus(d, c) { c.s.sCount++; UI.render(); },
    save(d, c) {
      const p = C.palier(c.p.palier), st = c.s, success = V.session.success(st, p);
      st.success = success;
      P.logSession({ id: uid(), date: Date.now(), subjectID: c.p.id, palier: c.p.palier, prepSeconds: Math.round(st.prepElapsed || 0), talkSeconds: Math.round(st.rec.elapsed), sForgotten: st.sCount, wpm: V.session.wpm(st), honest: st.honest, success });
      st.step = 4; UI.render(true);
    },
    levelup(d, c) { P.levelUpPalier(); UI.render(); }
  }
};
