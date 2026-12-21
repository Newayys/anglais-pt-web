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
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { Journal.refresh(); UI.refresh(); } });
})();
