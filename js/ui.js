'use strict';
/* Mini-framework : une pile d'écrans par onglet, rendu HTML, actions déléguées. */

const V = {}; // vues

const Theme = {
  accent: '#5c3de6', ink: '#171f6e', coral: '#ff7859', gold: '#fab82e', flame: '#f56b33', good: '#1fb37a',
  type: { son: '#ff8540', grammaire: '#4085fa', vocab: '#2ebd73', oral: '#9e57f2', ecrit: '#ed4766', culture: '#1ab3c7' },
  typeLabel: { son: 'Son', grammaire: 'Grammaire', vocab: 'Vocabulaire', oral: 'Oral', ecrit: 'Écrit', culture: 'Culture' },
  rarity: { common: '#73859e', rare: '#5c3de6', legendary: '#fab82e' },
  rarityLabel: { common: 'Commune', rare: 'Rare', legendary: 'Légendaire' },
  typeColor(t) { return this.type[t] || this.type.culture; },
  typeName(t) { return this.typeLabel[t] || 'Culture'; }
};

const Icons = {
  today: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>',
  oral: '<svg viewBox="0 0 24 24"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5M8.5 21h7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  langue: '<svg viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor" font-family="ui-rounded,-apple-system,sans-serif">Aa</text><path d="M4 20.5h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  creatures: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><ellipse cx="5.5" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="18.5" cy="10.5" rx="2.2" ry="2.8"/><ellipse cx="9" cy="5.8" rx="2.1" ry="2.7"/><ellipse cx="15" cy="5.8" rx="2.1" ry="2.7"/></svg>',
  back: '<svg viewBox="0 0 12 20" width="12" height="20"><path d="M10 2 2 10l8 8" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>',
  back10: '<svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 1-7 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 2v6L8 5z" fill="currentColor"/><text x="12.5" y="15.5" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor">10</text></svg>',
  fwd10: '<svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 0 7 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 2v6l4-3z" fill="currentColor"/><text x="11.5" y="15.5" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor">10</text></svg>',
  speaker: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9h3.5L12 5v14l-4.5-4H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
  chevron: '<svg viewBox="0 0 8 14" width="8" height="14"><path d="m1.5 1.5 5 5.5-5 5.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '✓', cross: '✕'
};

const UI = {
  tab: 0,
  stacks: [[{ v: 'today', p: {}, s: {} }], [{ v: 'oral', p: {}, s: {} }], [{ v: 'langue', p: {}, s: {} }], [{ v: 'creatures', p: {}, s: {} }]],
  modal: null, sheet: null, scrolls: new Map(), pending: false,

  cur() { if (this.modal) return this.modal; const s = this.stacks[this.tab]; return s[s.length - 1]; },
  push(v, p = {}) { this.saveScroll(); this.leave(); this.stacks[this.tab].push({ v, p, s: {} }); this.enter(); this.render(true); },
  replace(v, p = {}) { this.leave(); const st = this.stacks[this.tab]; st[st.length - 1] = { v, p, s: {} }; this.enter(); this.render(true); },
  back() {
    if (this.modal) return this.closeModal();
    const st = this.stacks[this.tab]; if (st.length < 2) return;
    this.leave(); st.pop(); this.enter(); this.render(false, true);
  },
  goTab(i) {
    if (this.tab === i) { const st = this.stacks[i]; if (st.length > 1) { this.leave(); st.length = 1; this.enter(); this.render(true); } else { $('#content').scrollTo({ top: 0, behavior: 'smooth' }); } return; }
    this.saveScroll(); this.leave(); this.tab = i; this.enter(); this.render(false, true);
  },
  openModal(v, p = {}) { this.leave(); this.modal = { v, p, s: {} }; this.enter(); this.render(true); },
  closeModal() { this.leave(); this.modal = null; this.enter(); this.render(false, true); },
  enter() { const c = this.cur(); V[c.v]?.enter?.(c); },
  leave() { const c = this.cur(); V[c.v]?.leave?.(c); },
  saveScroll() { const c = this.cur(); const el = $('#content'); if (el) this.scrolls.set(c, el.scrollTop); },

  refresh() {
    if (this.scrub) { this.tickNow(); return; } // on ne redessine pas l'écran pendant qu'on fait glisser la barre
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      const a = document.activeElement;
      if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type !== 'checkbox')) && a.closest('#content')) { this.tickNow(); return; }
      this.render();
    });
  },

  render(scrollTop = false, restore = false) {
    const c = this.cur(), view = V[c.v];
    const el = $('#content');
    const keep = el ? el.scrollTop : 0;
    const title = typeof view.title === 'function' ? view.title(c) : (view.title || '');
    const canBack = !this.modal && this.stacks[this.tab].length > 1;
    const app = $('#app');
    app.classList.toggle('has-modal', !!this.modal);
    app.classList.toggle('large-title', !!view.large && !this.modal);
    $('#nav').innerHTML = view.hideNav || this.modal ? '' : `
      <div class="nav-inner">
        ${canBack ? `<button class="nav-back" data-a="back">${Icons.back}<span>${esc(this.backLabel())}</span></button>` : '<span></span>'}
        <div class="nav-title">${esc(title)}</div>
        <span class="nav-right">${view.navRight ? view.navRight(c) : ''}</span>
      </div>`;
    $('#nav').style.display = view.hideNav || this.modal ? 'none' : '';
    el.className = (view.bg || 'grouped') + (this.modal ? ' modal-content' : '');
    el.innerHTML = (view.large && !this.modal ? `<h1 class="large">${esc(title)}</h1>` : '') + view.render(c);
    if (scrollTop) el.scrollTop = 0;
    else if (restore) el.scrollTop = this.scrolls.get(c) || 0;
    else el.scrollTop = keep;
    view.mounted?.(c, el);
    this.renderMini();
    $('#tabs').innerHTML = [['today', "Aujourd'hui"], ['oral', 'Oral'], ['langue', 'Langue'], ['creatures', 'Créatures']]
      .map(([k, l], i) => `<button class="tab ${i === this.tab ? 'on' : ''}" data-a="tab" data-i="${i}">${Icons[k]}<span>${l}</span></button>`).join('');
    $('#tabs').style.display = this.modal ? 'none' : '';
    this.tickNow();
  },
  backLabel() { const st = this.stacks[this.tab]; const prev = st[st.length - 2]; const v = V[prev.v]; const t = typeof v.title === 'function' ? v.title(prev) : v.title; return t && t.length <= 14 ? t : 'Retour'; },

  renderMini() {
    const m = $('#mini');
    if (!Player.id || this.modal || V[this.cur().v].noMini) { m.innerHTML = ''; m.style.display = 'none'; return; }
    m.style.display = '';
    m.innerHTML = `<button class="mini-play" data-a="mini-toggle">${Player.playing ? Icons.pause : Icons.play}</button>
      <div class="mini-mid"><div class="mini-title">${esc(Player.title)}</div>${H.scrub()}</div>
      <span class="mini-time mono" data-live-mini-t></span>`;
  },

  tickNow() {
    const c = this.cur(), view = V[c.v];
    if (view.live) for (const el of document.querySelectorAll('[data-live]')) {
      const fn = view.live[el.dataset.live]; if (!fn) continue;
      const html = fn(c, el); if (html !== undefined && el.innerHTML !== html) el.innerHTML = html;
    }
    for (const el of document.querySelectorAll('[data-pl]')) {
      const id = el.dataset.pl, isCur = Player.id === id;
      const pos = isCur ? Player.position : 0, dur = isCur ? Player.duration : 0;
      const s = el.querySelector('.scrub'); if (s) this.paintScrub(s, isCur, pos, dur);
      const t = el.querySelector('.pl-pos'); if (t) t.textContent = fmtTime(this.scrub && this.scrub.el === s ? this.scrub.f * dur : pos);
      const d = el.querySelector('.pl-dur'); if (d) d.textContent = isCur && Player.error ? Player.error : isCur && Player.loading ? 'Chargement de l\'audio…' : dur ? '-' + fmtTime(dur - (this.scrub && this.scrub.el === s ? this.scrub.f * dur : pos)) : '';
      const b = el.querySelector('.pl-main'); if (b) { const h = isCur && Player.playing ? Icons.pause : Icons.play; if (b.dataset.st !== h.length + '' + (isCur && Player.playing)) { b.innerHTML = h; b.dataset.st = h.length + '' + (isCur && Player.playing); } }
      const rate = el.querySelector('.pl-rate'); if (rate) rate.textContent = '×' + String(Player.rate).replace('.', ',');
    }
    const ms = $('#mini .scrub'); if (ms) this.paintScrub(ms, !!Player.id, Player.position, Player.duration);
    const mt = document.querySelector('[data-live-mini-t]'); if (mt) mt.textContent = Player.error ? '⚠︎' : Player.loading ? '…' : fmtTime(this.scrub && this.scrub.el === ms ? this.scrub.f * Player.duration : Player.position);
  },
  paintScrub(s, on, pos, dur) {
    const f = this.scrub && this.scrub.el === s ? this.scrub.f : (dur ? clamp(pos / dur, 0, 1) : 0);
    s.style.setProperty('--p', f * 100 + '%'); s.classList.toggle('off', !on || !dur);
    s.setAttribute('aria-valuenow', Math.round(f * 100)); s.setAttribute('aria-valuetext', fmtTime(f * dur));
  },

  toast(g) {
    const t = $('#toast');
    t.innerHTML = `<b>+${g.xp} XP</b><span>${esc(g.label)}</span>${g.boosters ? `<em>🎁 ${g.boosters}</em>` : ''}${g.goal ? '<em>🔥</em>' : ''}`;
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('show'), 2300);
    if (navigator.vibrate) navigator.vibrate(15);
    this.refresh();
  },
  flash(msg) {
    const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>`;
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('show'), 2000);
  },
  alert(msg) { this.showSheet({ msg, buttons: [{ label: 'OK' }] }); },
  confirm(msg, label, fn, destructive = true) { this.showSheet({ msg, buttons: [{ label, fn, destructive }, { label: 'Annuler', cancel: true }] }); },
  showSheet(sheet) {
    this.sheet = sheet;
    const el = $('#sheet');
    el.innerHTML = `<div class="sheet-back" data-a="sheet-close"></div><div class="sheet-box">
      ${sheet.msg ? `<div class="sheet-msg">${esc(sheet.msg)}</div>` : ''}
      <div class="sheet-group">${sheet.buttons.filter(b => !b.cancel).map((b, i) => `<button class="sheet-btn ${b.destructive ? 'danger' : ''}" data-a="sheet-btn" data-i="${sheet.buttons.indexOf(b)}">${esc(b.label)}</button>`).join('')}</div>
      ${sheet.buttons.some(b => b.cancel) ? `<button class="sheet-btn cancel" data-a="sheet-close">Annuler</button>` : ''}
    </div>`;
    el.classList.add('show');
  },
  closeSheet() { $('#sheet').classList.remove('show'); this.sheet = null; }
};

// ---------- Composants ----------
const H = {
  card(inner, cls = '') { return `<div class="card ${cls}">${inner}</div>`; },
  section(title, inner, footer) { return `${title ? `<div class="sec-h">${esc(title)}</div>` : ''}<div class="list">${inner}</div>${footer ? `<div class="sec-f">${footer}</div>` : ''}`; },
  row({ a, x = {}, icon, color, title, detail, right = '', chevron = true, html = false }) {
    const data = Object.entries(x).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
    return `<${a ? 'button' : 'div'} class="row" ${a ? `data-a="${a}"` : ''} ${data}>
      ${icon ? `<span class="row-ic" style="background:${color || Theme.accent}">${icon}</span>` : ''}
      <span class="row-main"><span class="row-t">${html ? title : esc(title)}</span>${detail ? `<span class="row-d">${html ? detail : esc(detail)}</span>` : ''}</span>
      ${right ? `<span class="row-r">${right}</span>` : ''}${a && chevron ? `<span class="chev">${Icons.chevron}</span>` : ''}
    </${a ? 'button' : 'div'}>`;
  },
  btn(label, a, x = {}, cls = 'primary') {
    const data = Object.entries(x).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
    return `<button class="btn ${cls}" data-a="${a}" ${data}>${label}</button>`;
  },
  link(label, a, x = {}) { return H.btn(label, a, x, 'link'); },
  progress(v, total, color = Theme.accent) { const p = total > 0 ? clamp(v / total, 0, 1) * 100 : 0; return `<div class="bar"><i style="width:${p}%;background:${color}"></i></div>`; },
  steps(labels, current) { return `<div class="steps">${labels.map((l, i) => `<div class="${i <= current ? 'on' : ''} ${i === current ? 'cur' : ''}"><i></i><span>${esc(l)}</span></div>`).join('')}</div>`; },
  // Barre de lecture : on touche ou on glisse n'importe où dessus.
  scrub() { return '<div class="scrub off" role="slider" tabindex="0" aria-label="Position dans l\'audio" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div>'; },
  player(id, title, url) {
    if (!url) return '<div class="muted">Pas d\'audio pour ce sujet.</div>';
    return `<div class="player" data-pl="${esc(id)}">
      ${H.scrub()}
      <div class="pl-times mono"><span class="pl-pos">0:00</span><span class="pl-dur"></span></div>
      <div class="pl-ctrls">
        <button class="pl-rate" data-a="pl-rate"></button>
        <button class="pl-skip" data-a="pl-skip" data-d="-10" data-id="${esc(id)}">${Icons.back10}</button>
        <button class="pl-main" data-a="pl-toggle" data-id="${esc(id)}" data-t="${esc(title)}" data-u="${esc(url)}">${Icons.play}</button>
        <button class="pl-skip" data-a="pl-skip" data-d="10" data-id="${esc(id)}">${Icons.fwd10}</button>
        <span class="pl-rate-sp"></span>
      </div></div>`;
  },
  pill(text, color) { return `<span class="pill" style="color:${color};background:${color}1f">${esc(text)}</span>`; },
  disclosure(id, label, inner, open) { return `<details class="disc" ${open ? 'open' : ''} data-disc="${id}"><summary>${esc(label)}</summary><div class="disc-in">${inner}</div></details>`; },
  segmented(options, value, a) { return `<div class="seg">${options.map(([v, l]) => `<button class="${v === value ? 'on' : ''}" data-a="${a}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`; },
  select(options, value, ch, label) { return `<label class="select">${label ? `<span>${esc(label)}</span>` : ''}<select data-ch="${ch}">${options.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`; },
  ring(p, done) {
    const r = 36, c = 2 * Math.PI * r;
    return `<svg class="ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="${r}" stroke="rgba(255,255,255,.2)" stroke-width="11" fill="none"/>
      <circle cx="42" cy="42" r="${r}" stroke="${done ? Theme.good : Theme.gold}" stroke-width="11" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 42 42)"/>
      <text x="42" y="47" text-anchor="middle" fill="#fff" font-size="20" font-weight="900">${Math.round(p * 100)}<tspan font-size="10" fill-opacity=".7">%</tspan></text></svg>`;
  },
  underline(s) { return esc(s.replace(/\|/g, '·')).replace(/&lt;u&gt;(.*?)&lt;\/u&gt;/g, '<u>$1</u>'); }
};

// ---------- Créatures dessinées en SVG ----------
function creatureSVG(c, stage, silhouette = false) {
  const col = Theme.typeColor(c.type), s = 100, b = s * (stage === 1 ? 0.5 : stage === 2 ? 0.6 : 0.66), cx = 50, cy = 50;
  const dark = 'rgba(0,0,0,.85)', id = 'g' + c.id + stage + (silhouette ? 's' : '');
  let o = `<svg viewBox="0 0 100 100" class="creature"><defs>
    <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="${col}" stop-opacity=".65"/></linearGradient>
    <radialGradient id="${id}r"><stop offset="0" stop-color="${Theme.gold}" stop-opacity=".55"/><stop offset="1" stop-color="${Theme.gold}" stop-opacity="0"/></radialGradient></defs>`;
  if (stage === 3 && !silhouette) o += `<circle cx="50" cy="50" r="50" fill="url(#${id}r)"/>`;
  if (stage === 3) for (const side of [-1, 1]) {
    const x = cx + side * b * 0.52, y = cy - b * 0.08;
    o += `<ellipse cx="${x}" cy="${y}" rx="${b * 0.275}" ry="${b * 0.475}" fill="${silhouette ? 'rgba(0,0,0,.75)' : col}" fill-opacity="${silhouette ? 1 : 0.55}" transform="rotate(${side * 35} ${x} ${y})"/>`;
  }
  if (stage >= 2) for (const side of [-1, 1]) {
    const w = b * 0.3, h = b * 0.42, x = cx + side * b * 0.3, y = cy - b * 0.48;
    const shape = c.shape % 3 === 1 ? `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}"/>` : `<path d="M0 ${h} Q0 ${h / 2} ${w / 2} 0 Q${w} ${h / 2} ${w} ${h}Z"/>`;
    o += `<g transform="translate(${x} ${y}) rotate(${side * 22}) translate(${-w / 2} ${-h / 2})" fill="${silhouette ? dark : col}" fill-opacity="${silhouette ? 1 : 0.9}">${shape}</g>`;
  }
  const bw = b, bh = b * 0.92, bx = cx - bw / 2, by = cy - bh / 2;
  const fill = silhouette ? dark : `url(#${id})`;
  if (c.shape % 3 === 0) o += `<ellipse cx="${cx}" cy="${cy}" rx="${bw / 2}" ry="${bh / 2}" fill="${fill}"/>`;
  else if (c.shape % 3 === 1) o += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${bw * 0.32}" fill="${fill}"/>`;
  else o += `<path transform="translate(${bx} ${by})" d="M${bw / 2} 0 C${bw * 0.95} 0 ${bw} ${bh / 2} ${bw} ${bh * 0.82} Q${bw / 2} ${bh * 1.12} 0 ${bh * 0.82} C0 ${bh / 2} ${bw * 0.05} 0 ${bw / 2} 0Z" fill="${fill}"/>`;
  if (!silhouette) {
    const ey = by + bh - b * 0.08 - b * 0.18;
    o += `<ellipse cx="${cx}" cy="${ey}" rx="${b * 0.275}" ry="${b * 0.18}" fill="#fff" fill-opacity=".85"/>`;
    const fs = Math.min(b * 0.15, (b * 0.5) / Math.max(1, c.glyph.length * 0.62));
    o += `<text x="${cx}" y="${ey - b * 0.08 + fs * 0.36}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="${col}" font-family="ui-rounded,-apple-system,sans-serif">${esc(c.glyph)}</text>`;
    const sp = b * (c.shape === 1 ? 0.10 : 0.16), eyY = cy - b * 0.2;
    for (const side of [-1, 1]) {
      const ex = cx + side * (sp / 2 + b * 0.1);
      o += `<circle cx="${ex}" cy="${eyY}" r="${b * 0.1}" fill="#fff"/><circle cx="${ex + b * 0.02}" cy="${eyY + b * 0.02}" r="${b * 0.055}" fill="${Theme.ink}"/><circle cx="${ex - b * 0.01}" cy="${eyY - b * 0.02}" r="${b * 0.02}" fill="#fff"/>`;
    }
    if (stage === 3) {
      const w = b * 0.26, y = cy - b * 0.62, x = cx - w / 2;
      o += `<path d="M${x} ${y + w * 0.35} L${x + w * 0.2} ${y - w * 0.25} L${x + w * 0.5} ${y + w * 0.12} L${x + w * 0.8} ${y - w * 0.25} L${x + w} ${y + w * 0.35} Z" fill="${Theme.gold}"/>`;
    }
  }
  return o + '</svg>';
}

const CreatureLogic = {
  value(c) {
    const m = c.metric;
    if (m === 'palier') return P.state.palier;
    if (m.startsWith('grammar-')) return S.state.grammarBest[m.slice(8)] || 0;
    if (m.startsWith('vocab-')) return S.learned(m.slice(6));
    return P.state.counters[m] || 0;
  },
  label(c) {
    const m = c.metric;
    if (m === 'palier') return "palier d'oral atteint";
    if (m.startsWith('grammar-')) return 'meilleur score sur ce point de grammaire';
    if (m.startsWith('vocab-')) return 'mots sus dans ce paquet';
    return { wpm: 'séances avec un bon débit', interview: "questions d'entretien", mines: 'oraux Mines-Télécom', 'writing-synthese': 'synthèses terminées', 'writing-b': 'essays ou contractions', news: 'journaux écoutés' }[m] || 'mots réussis au micro';
  },
  canEvolve(c) {
    const s = P.stage(c); if (s < 1 || s >= 3) return false;
    return (P.state.collection[c.id] || 0) >= Rewards.copiesToEvolve[s - 1] && this.value(c) >= c.thresholds[s - 1];
  }
};

// ---------- Événements ----------
const A = { // actions globales
  back() { UI.back(); },
  tab(d) { UI.goTab(+d.i); },
  'mini-toggle'() { Player.toggle(); },
  'pl-toggle'(d) { Player.toggle(d.id, d.t, d.u); },
  'pl-skip'(d) { if (Player.id === d.id) Player.skip(+d.d); },
  'pl-rate'() { const rates = [0.85, 1, 1.1, 1.25]; Player.setRate(rates[(rates.indexOf(Player.rate) + 1) % rates.length]); UI.tickNow(); },
  'sheet-close'() { UI.closeSheet(); },
  'sheet-btn'(d) { const b = UI.sheet.buttons[+d.i]; UI.closeSheet(); b.fn && b.fn(); },
  say(d) { if (!Speaker.say(d.t)) UI.flash("Pas de voix enregistrée pour ce texte."); },
  push(d) { UI.push(d.v, d.p ? JSON.parse(d.p) : {}); },
  copy(d) { copyText(d.t).then(ok => UI.flash(ok ? 'Copié, prêt à coller dans Claude' : 'Copie impossible')); }
};
const IN = {};

function bindEvents() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    const name = el.dataset.a, c = UI.cur(), view = V[c.v];
    if (view?.a?.[name]) view.a[name](el.dataset, c, el, e);
    else if (A[name]) A[name](el.dataset, c, el, e);
  });
  document.addEventListener('input', e => {
    const el = e.target.closest('[data-in]'); if (!el) return;
    const c = UI.cur(), view = V[c.v];
    if (view?.in?.[el.dataset.in]) view.in[el.dataset.in](el.value, c, el);
    else if (IN[el.dataset.in]) IN[el.dataset.in](el.value, el);
    UI.tickNow();
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-ch]'); if (!el) return;
    const c = UI.cur(), view = V[c.v];
    const val = el.type === 'checkbox' ? el.checked : el.value;
    if (view?.ch?.[el.dataset.ch]) view.ch[el.dataset.ch](val, c, el);
  });
  document.addEventListener('toggle', e => {
    const el = e.target; if (!el.dataset || !el.dataset.disc) return;
    const c = UI.cur(); c.s.disc = c.s.disc || {}; c.s.disc[el.dataset.disc] = el.open;
  }, true);
  // Barre de lecture : le son se déplace quand on lâche.
  const frac = (el, x) => { const r = el.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1); };
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.scrub'); if (!el || el.classList.contains('off') || UI.scrub) return;
    UI.scrub = { el, id: e.pointerId, f: frac(el, e.clientX) }; el.classList.add('drag');
    try { el.setPointerCapture(e.pointerId); } catch { }
    UI.tickNow();
  });
  document.addEventListener('pointermove', e => { const s = UI.scrub; if (s && s.id === e.pointerId) { s.f = frac(s.el, e.clientX); UI.tickNow(); } });
  const drop = ok => e => {
    const s = UI.scrub; if (!s || s.id !== e.pointerId) return;
    UI.scrub = null; s.el.classList.remove('drag');
    if (ok) Player.seek(s.f * Player.duration);
    UI.refresh();
  };
  document.addEventListener('pointerup', drop(true));
  document.addEventListener('pointercancel', drop(false));
  document.addEventListener('keydown', e => { if (e.target.closest?.('.scrub') && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); Player.skip(e.key === 'ArrowLeft' ? -5 : 5); } });
  // Balayage depuis le bord gauche pour revenir en arrière, comme sur iOS.
  let sx = null, sy = null;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; if (t.clientX < 24 && !e.target.closest('.scrub')) { sx = t.clientX; sy = t.clientY; } else sx = null; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (sx === null) return; const t = e.changedTouches[0];
    if (t.clientX - sx > 80 && Math.abs(t.clientY - sy) < 60) UI.back(); sx = null;
  }, { passive: true });
  setInterval(() => UI.tickNow(), 500);
}
const isOpen = (c, id, def = false) => (c.s.disc && id in c.s.disc) ? c.s.disc[id] : def;
