/* Entry settings are resolved against this module, independently of page URL. */
(function () {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  window.GAME_SETTINGS = {
    game: 'trees',
    defaultCatalogue: new URL('Game_of_Trees.config.json', base).href,
    logoDataUri: new URL('logo.svg', base).href,
    sessionKey: 'dioscuri.trees.catalogue.v1'
  };
  document.getElementById('brand-logo').src = window.GAME_SETTINGS.logoDataUri;
})();
