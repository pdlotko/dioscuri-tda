(function () {
  'use strict';

  const assets = new URL('./', document.currentScript.src);
  const storageKey = 'dioscuri.mst.catalogue.v1';
  const app = window.MSTApp;
  const $ = id => document.getElementById(id);
  const maxBytes = 5000000;
  let entries = [];
  let selectedId = '';
  let requestSerial = 0;
  let requestController = null;
  let busy = false;
  let status = { key: 'choose', args: [], error: false };

  const messages = {
    pl: {
      catalogueHeading: 'Zestaw plansz', catalogueSelect: 'Wybierz zestaw',
      loading: 'Wczytywanie katalogów…', load: 'Wczytaj zestaw',
      loadFile: 'Wczytaj własny JSON', saveCurrent: 'Zapisz używany katalog JSON',
      generator: 'Generator plansz', toolkitHeading: 'Generator, katalogi i materiały',
      toolkitIntro: 'Graj, twórz nowe plansze i zapisuj własne zestawy.',
      completePackage: 'Pobierz cały pakiet ZIP', createHeading: 'Twórz własne plansze',
      createIntro: 'Ustaw wielkość grafu, wagi i rodzaj zadania. Generator przygotuje plik JSON gotowy do gry.',
      generatorOnline: 'Otwórz generator w przeglądarce', python: 'Pobierz program Python',
      notebook: 'Pobierz notebook Jupyter', generatorGuide: 'Instrukcja generatora (PL)',
      jsonHeading: 'Katalogi JSON', jsonIntro: 'Pobierz zestaw, zmodyfikuj go albo wybierz go w grze.',
      registry: 'Spis katalogów', schema: 'Schemat formatu JSON', teachingHeading: 'Materiały do zajęć',
      boardsPDF: 'Plansze i klucz odpowiedzi (PDF)', report: 'Opis matematyczny i metodyczny (PDF, PL)',
      instructions: 'Instrukcja gry i pakietu (PL)', extension: 'Jak rozbudować zestaw (PL)',
      printNote: 'Gotowe PDF-y i SVG dotyczą 12 plansz podstawowych. Nowe plansze można wydrukować i wyeksportować z gry.',
      choose: 'Wczytanie zestawu rozpoczyna nową próbę. Własne pliki są odczytywane na Twoim urządzeniu.',
      active: n => `W używanym katalogu: ${n} plansz`,
      boards: n => `${n} plansz`, download: 'Pobierz JSON', play: 'Otwórz w grze',
      loadingSet: 'Wczytywanie zestawu…', loaded: (name, n) => `Wczytano: ${name} (${n} plansz).`,
      loadedLocal: n => `Wczytano własny katalog: ${n} plansz. Pobierz JSON, aby zachować go na później.`,
      loadedGenerated: n => `Wczytano katalog z generatora: ${n} plansz. Pobierz JSON, aby zachować go na później.`,
      registryFailed: 'Spis katalogów jest niedostępny. Nadal możesz grać w zestaw podstawowy, pobrać pliki poniżej albo wczytać własny JSON.',
      loadFailed: 'Nie udało się wczytać tego katalogu. Sprawdź plik i spróbuj ponownie. Dotychczasowy zestaw pozostaje dostępny.',
      unknown: 'Nie znaleziono tego zestawu w spisie. Wybierz dostępny katalog.',
      missingGenerated: 'Katalog z generatora nie jest dostępny w tej karcie. Otwórz generator ponownie albo wczytaj zapisany JSON.',
      tooLarge: 'Katalog może mieć najwyżej 5 MB.', saved: 'Zapisano używany katalog JSON.'
    },
    en: {
      catalogueHeading: 'Board catalogue', catalogueSelect: 'Choose a catalogue',
      loading: 'Loading catalogues…', load: 'Load catalogue',
      loadFile: 'Load your JSON', saveCurrent: 'Save the active catalogue as JSON',
      generator: 'Board generator', toolkitHeading: 'Generator, catalogues and materials',
      toolkitIntro: 'Play, create new boards and save your own collections.',
      completePackage: 'Download the complete ZIP', createHeading: 'Create your own boards',
      createIntro: 'Choose the graph size, weights and type of puzzle. The generator produces a JSON file ready for the game.',
      generatorOnline: 'Open the browser generator', python: 'Download the Python program',
      notebook: 'Download the Jupyter notebook', generatorGuide: 'Generator instructions (Polish)',
      jsonHeading: 'JSON catalogues', jsonIntro: 'Download a collection, edit it or open it in the game.',
      registry: 'Catalogue registry', schema: 'JSON format schema', teachingHeading: 'Teaching materials',
      boardsPDF: 'Printable boards and answer key (PDF)', report: 'Mathematical and teaching notes (PDF, Polish)',
      instructions: 'Game and package instructions (Polish)', extension: 'How to extend the collection (Polish)',
      printNote: 'The prepared PDFs and SVGs cover the 12 basic boards. New boards can be printed and exported from the game.',
      choose: 'Loading a catalogue starts a new attempt. Your files are read on your device.',
      active: n => `Active catalogue: ${n} boards`,
      boards: n => `${n} boards`, download: 'Download JSON', play: 'Open in the game',
      loadingSet: 'Loading catalogue…', loaded: (name, n) => `Loaded: ${name} (${n} boards).`,
      loadedLocal: n => `Loaded your catalogue: ${n} boards. Download the JSON to keep it for later.`,
      loadedGenerated: n => `Loaded the generated catalogue: ${n} boards. Download the JSON to keep it for later.`,
      registryFailed: 'The catalogue registry is unavailable. You can still play the basic set, download the files below or load your own JSON.',
      loadFailed: 'This catalogue could not be loaded. Check the file and try again. The previous collection remains available.',
      unknown: 'This collection is not in the registry. Choose an available catalogue.',
      missingGenerated: 'The generated collection is not available in this tab. Open the generator again or load a saved JSON file.',
      tooLarge: 'A catalogue can be at most 5 MB.', saved: 'Saved the active catalogue as JSON.'
    }
  };

  function language() { return app.getLanguage() === 'en' ? 'en' : 'pl'; }
  function text(key, ...args) {
    const value = messages[language()][key];
    return typeof value === 'function' ? value(...args) : value;
  }
  function caption(value) { return value[language()] || value.pl || value.en; }
  function setStatus(key, args = [], error = false) {
    status = { key, args, error };
    renderStatus();
  }
  function renderStatus() {
    $('catalogueStatus').textContent = text(status.key, ...status.args);
    $('catalogueStatus').className = 'small-note' + (status.error ? ' error' : '');
    const count = app.getState().catalogueSize;
    $('activeCatalogue').textContent = count ? text('active', count) : '';
    $('downloadActiveCatalogue').disabled = !count;
    $('loadPublishedCatalogue').disabled = busy || !entries.length;
    $('catalogueSelect').disabled = !entries.length;
  }
  function render() {
    document.querySelectorAll('[data-library]').forEach(node => {
      node.textContent = text(node.dataset.library);
    });
    if (entries.length) {
      const select = $('catalogueSelect');
      select.replaceChildren();
      entries.forEach(entry => {
        const option = document.createElement('option');
        option.value = entry.id;
        option.textContent = `${caption(entry.name)} · ${text('boards', entry.boards)}`;
        select.append(option);
      });
      select.value = selectedId;
      const list = $('publishedCatalogues');
      list.replaceChildren();
      entries.forEach(entry => {
        const li = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = `${caption(entry.name)} (${text('boards', entry.boards)})`;
        const actions = document.createElement('div');
        actions.className = 'catalogue-downloads';
        const download = document.createElement('a');
        download.href = entry.url.href;
        download.download = `${entry.id}.config.json`;
        download.textContent = text('download');
        const play = document.createElement('a');
        const destination = new URL(window.location.href);
        destination.searchParams.set('catalogue', entry.id);
        destination.hash = '';
        play.href = destination.href;
        play.textContent = text('play');
        actions.append(download, play);
        li.append(name, actions);
        list.append(li);
      });
    }
    renderStatus();
  }

  function catalogueURL(file) {
    if (typeof file !== 'string' || !file.endsWith('.json')) throw Error('registry');
    const url = new URL(file, assets);
    if (url.origin !== assets.origin || !url.pathname.startsWith(assets.pathname) || url.search || url.hash) {
      throw Error('registry');
    }
    return url;
  }
  function parseJSON(source) {
    if (new TextEncoder().encode(source).length > maxBytes) throw Error('tooLarge');
    return JSON.parse(source);
  }
  async function fetchJSON(url, controller) {
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw Error('fetch');
      if (Number(response.headers.get('content-length')) > maxBytes) throw Error('tooLarge');
      return parseJSON(await response.text());
    } finally { clearTimeout(timer); }
  }
  function updateAddress(id) {
    const url = new URL(window.location.href);
    url.searchParams.set('catalogue', id);
    try { history.replaceState(null, '', url.href); } catch (_) { /* file:// may restrict history. */ }
  }
  function rememberGenerated(raw) {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(raw));
      updateAddress('generated');
    } catch (_) {
      // Saving a JSON remains available when session storage is disabled or full.
    }
  }
  async function loadEntry(entry, updateURL = true) {
    const serial = ++requestSerial;
    const appSerial = app.getLoadSerial();
    if (requestController) requestController.abort();
    const controller = new AbortController();
    requestController = controller;
    busy = true;
    setStatus('loadingSet');
    try {
      const raw = await fetchJSON(entry.url, controller);
      if (serial !== requestSerial) return;
      if (appSerial !== app.getLoadSerial()) { setStatus('choose'); return; }
      const catalogue = app.loadCatalogue(raw, { preserveLanguage: true });
      selectedId = entry.id;
      if (updateURL) updateAddress(entry.id);
      setStatus('loaded', [caption(entry.name), catalogue.graphs.length]);
    } catch (error) {
      if (serial !== requestSerial) return;
      setStatus(error.message === 'tooLarge' ? 'tooLarge' : 'loadFailed', [], true);
    } finally {
      if (serial === requestSerial) {
        busy = false;
        requestController = null;
        render();
      }
    }
  }

  $('catalogueSelect').addEventListener('change', event => { selectedId = event.target.value; });
  $('loadPublishedCatalogue').addEventListener('click', () => {
    const entry = entries.find(item => item.id === $('catalogueSelect').value);
    if (entry) loadEntry(entry);
  });
  $('localCatalogue').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    const serial = ++requestSerial;
    const appSerial = app.getLoadSerial();
    if (requestController) requestController.abort();
    busy = true;
    setStatus('loadingSet');
    try {
      if (file.size > maxBytes) throw Error('tooLarge');
      const raw = parseJSON(await file.text());
      if (serial !== requestSerial) return;
      if (appSerial !== app.getLoadSerial()) { setStatus('choose'); return; }
      const catalogue = app.loadCatalogue(raw, { preserveLanguage: true });
      rememberGenerated(raw);
      setStatus('loadedLocal', [catalogue.graphs.length]);
    } catch (error) {
      if (serial === requestSerial) setStatus(error.message === 'tooLarge' ? 'tooLarge' : 'loadFailed', [], true);
    } finally {
      event.target.value = '';
      if (serial === requestSerial) { busy = false; renderStatus(); }
    }
  });
  $('downloadActiveCatalogue').addEventListener('click', () => {
    const catalogue = app.getCatalogue();
    if (!catalogue) return;
    let payload = JSON.stringify(catalogue, null, 2) + '\n';
    if (new TextEncoder().encode(payload).length > maxBytes) payload = JSON.stringify(catalogue);
    if (new TextEncoder().encode(payload).length > maxBytes) { setStatus('tooLarge', [], true); return; }
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'MST_moj_katalog.config.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('saved');
  });
  document.addEventListener('mst:language', render);
  document.addEventListener('mst:catalogue', renderStatus);

  async function initialize() {
    const initialRequestSerial = requestSerial;
    const initialAppSerial = app.getLoadSerial();
    let requested = new URL(window.location.href).searchParams.get('catalogue');
    if (requested === 'generated') {
      try {
        const value = sessionStorage.getItem(storageKey);
        if (!value) throw Error('missing');
        const catalogue = app.loadCatalogue(parseJSON(value));
        setStatus('loadedGenerated', [catalogue.graphs.length]);
      } catch (_) { setStatus('missingGenerated', [], true); }
    }
    try {
      const registry = await fetchJSON(new URL('catalogues.json', assets), new AbortController());
      if (registry.version !== 1 || !Array.isArray(registry.catalogues) || !registry.catalogues.length) throw Error('registry');
      const seen = new Set();
      entries = registry.catalogues.map(entry => {
        if (!entry || typeof entry.id !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/.test(entry.id) || entry.id === 'generated' || seen.has(entry.id) ||
            !entry.name || typeof entry.name.pl !== 'string' || !entry.name.pl.trim() ||
            typeof entry.name.en !== 'string' || !entry.name.en.trim() ||
            !Number.isInteger(entry.boards) || entry.boards < 1 || entry.boards > 500) throw Error('registry');
        seen.add(entry.id);
        return { ...entry, url: catalogueURL(entry.file) };
      });
      if (!seen.has(registry.default)) throw Error('registry');
      selectedId = seen.has(requested) ? requested : registry.default;
      render();
      if (requested === 'generated') return;
      if (requestSerial !== initialRequestSerial || app.getLoadSerial() !== initialAppSerial) return;
      if (requested && !seen.has(requested)) { setStatus('unknown', [], true); return; }
      const selected = entries.find(entry => entry.id === selectedId);
      const initialURL = new URL('MST.config.json', assets).href;
      if (selected.url.href !== initialURL) await loadEntry(selected, Boolean(requested));
    } catch (_) {
      entries = [];
      if (requested !== 'generated') setStatus('registryFailed', [], true);
      renderStatus();
    }
  }
  render();
  initialize();
})();
