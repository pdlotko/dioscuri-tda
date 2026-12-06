/* The catalogue is readable without this script. Only language and navigation
 * enhancements are handled here; game logic remains in the individual modules.
 */
(function () {
  'use strict';
  const root = document.documentElement;
  const languageKey = 'dioscuri-outreach-language';
  const languageButtons = Array.from(document.querySelectorAll('[data-set-language]'));
  const titles = {
    en: 'Outreach · Games, cards and workshops · Dioscuri TDA',
    pl: 'Outreach · Gry, karty i warsztaty · Dioscuri TDA'
  };
  const descriptions = {
    en: 'Explore seven mathematics games and simulations from Dioscuri TDA. Play online, download printable cards, prepare workshops and create your own activities.',
    pl: 'Poznaj siedem gier i symulacji matematycznych Dioscuri TDA. Zagraj online, pobierz karty, przygotuj warsztaty i twórz własne zadania.'
  };

  function setLanguage(language, remember) {
    if (language !== 'pl' && language !== 'en') return;
    root.lang = language;
    document.title = titles[language];
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = descriptions[language];
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.setLanguage === language));
    }
    if (remember) {
      try { localStorage.setItem(languageKey, language); } catch (_) { /* Optional preference. */ }
    }
  }

  let initialLanguage = new URLSearchParams(location.search).get('lang');
  if (initialLanguage !== 'pl' && initialLanguage !== 'en') {
    try { initialLanguage = localStorage.getItem(languageKey); } catch (_) { /* Keep English. */ }
  }
  setLanguage(initialLanguage === 'pl' ? 'pl' : 'en', false);
  for (const button of languageButtons) {
    button.addEventListener('click', () => setLanguage(button.dataset.setLanguage, true));
  }

  // Native <details> makes the seminar menu usable without JavaScript too.
  const menu = document.querySelector('.nav-dropdown');
  if (menu) {
    document.addEventListener('click', event => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  }

  // Preserve the Centre's existing Statcounter project. Loading asynchronously
  // avoids document.write, which is unsafe after the shared page loader runs.
  // Local and downloadable previews must not contribute visits to the site.
  if (['dioscuri-tda.org', 'www.dioscuri-tda.org'].includes(location.hostname)) {
    window.sc_project = 12325532;
    window.sc_invisible = 0;
    window.sc_security = 'a77028f7';
    const counter = document.createElement('script');
    counter.src = 'https://statcounter.com/counter/counter.js';
    counter.async = true;
    document.body.append(counter);
  }
})();
