'use strict';
const APP_VERSION = window.APP_VERSION;
(async function boot() {
  try {
    await loadContent();
  } catch (e) {
    document.getElementById('content').innerHTML = '<div class="pad"><p>Le contenu n\'a pas pu se charger. Vérifie ta connexion puis relance l\'appli.</p></div>';
    return;
  }
  Player.init();
  bindEvents();
  UI.enter();
  UI.render(true);
  if ('serviceWorker' in navigator) {
    // Nouvelle version prête : on recharge tout de suite si rien n'est en cours, sinon au prochain retour dans l'appli.
    let had = !!navigator.serviceWorker.controller, ready = false;
    const idle = () => !Player.playing && !UI.modal && UI.stacks[UI.tab].length === 1;
    const apply = () => { if (ready && idle()) { ready = false; location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } ready = true; if (idle()) apply(); else UI.flash('Mise à jour prête'); });
    navigator.serviceWorker.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { apply(); reg.update().catch(() => {}); } });
    }).catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { Journal.refresh(); UI.refresh(); } });
})();
