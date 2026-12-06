/* A selected JSON persists in this tab; reload reinitializes all game controls. */
(function () {
  'use strict';
  const settings = window.GAME_SETTINGS;
  const status = document.getElementById('trees-import-status');
  const input = document.getElementById('trees-import');
  const isEnglish = new URLSearchParams(location.search).get('lang') === 'en';
  const words = isEnglish ? {
    ready: 'Custom catalogue active in this tab. Restore the default set to return to the original 45 challenges.',
    loading: 'Validating catalogue…',
    failed: 'The current game is unchanged. Could not import: ',
    large: 'The JSON file is larger than 5 MB.',
    empty: 'The catalogue contains no challenges.'
  } : {
    ready: 'W tej karcie działa własny katalog. Przywróć zestaw podstawowy, aby wrócić do oryginalnych 45 zadań.',
    loading: 'Sprawdzanie katalogu…',
    failed: 'Bieżąca gra pozostaje bez zmian. Nie udało się wczytać: ',
    large: 'Plik JSON jest większy niż 5 MB.',
    empty: 'Katalog nie zawiera zadań.'
  };
  function validate(raw) {
    const data = window.GameCatalogue.validateCatalogue(raw, {game: 'trees', engine: window.GoTMath});
    if (!data.tasks.length) throw new Error(words.empty);
    return data;
  }
  try {
    const saved = sessionStorage.getItem(settings.sessionKey);
    if (saved && !new URLSearchParams(location.search).has('catalogue')) {
      const raw = JSON.parse(saved);
      validate(raw);
      settings.initialCatalogue = raw;
      status.textContent = words.ready;
    }
  } catch (error) {
    status.textContent = words.failed + error.message;
  }
  let serial = 0;
  input.addEventListener('change', async function () {
    const file = input.files && input.files[0];
    if (!file) return;
    const token = ++serial;
    status.textContent = words.loading;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error(words.large);
      const raw = JSON.parse(await file.text());
      if (token !== serial) return;
      validate(raw);
      sessionStorage.setItem(settings.sessionKey, JSON.stringify(raw));
      const url = new URL(location.href);
      url.searchParams.delete('catalogue');
      history.replaceState(null, '', url.href);
      location.reload();
    } catch (error) {
      if (token === serial) status.textContent = words.failed + error.message;
    } finally { if (token === serial) input.value = ''; }
  });
  document.getElementById('trees-default').addEventListener('click', function () {
    serial += 1;
    try {
      sessionStorage.removeItem(settings.sessionKey);
      const url = new URL(location.href);
      url.searchParams.delete('catalogue');
      history.replaceState(null, '', url.href);
      location.reload();
    } catch (error) { status.textContent = words.failed + error.message; }
  });
})();
