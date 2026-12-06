/* Downloadable teaching materials and tabletop instructions.
 * Mount: <section id="tabletop" class="outreach-tabletop" data-tabletop="trees"></section>
 * Data and downloads are resolved inside outreach/<module>/, never from the public URL.
 */
(function () {
  'use strict';
  const SCRIPT_URL = new URL(document.currentScript.src);
  const SHARED_URL = new URL('.', SCRIPT_URL);
  const MAX_BYTES = 256 * 1024;
  const instances = new Map();
  let nextId = 0;
  const text = {
    pl: {
      eyebrow: 'Materiały dla prowadzących i uczestników',
      title: 'Do druku i gry przy stole',
      sectionLanguage: 'Język tej sekcji',
      downloadHeading: '1. Pobierz materiały',
      downloadHelp: 'Wybierz język materiału i użyj przycisku „Pobierz”. Pliki PDF możesz najpierw obejrzeć w nowej karcie.',
      printHeading: '2. Wydrukuj i przygotuj',
      playHeading: '3. Zagraj przy stole',
      equipment: 'Co przygotować',
      notes: 'Wersje materiałów i wskazówki',
      download: 'Pobierz', preview: 'Podgląd PDF',
      editable: 'Plik do edycji',
      loading: 'Wczytywanie materiałów do druku…',
      error: 'Nie udało się wczytać materiałów. Spróbuj ponownie lub odśwież stronę.',
      retry: 'Spróbuj ponownie',
      noFiles: 'Dla tego modułu nie ma jeszcze gotowych plików do pobrania.',
      noText: 'Bez tekstu',
      languageNames: {pl: 'Polski', en: 'Angielski', 'pl-en': 'Polski i angielski', none: 'Bez tekstu'}
    },
    en: {
      eyebrow: 'Materials for teachers and participants',
      title: 'Print and play at a table',
      sectionLanguage: 'Language of this section',
      downloadHeading: '1. Download the materials',
      downloadHelp: 'Choose the language of the material and use Download. You can preview PDF files in a new tab first.',
      printHeading: '2. Print and prepare',
      playHeading: '3. Play at a table',
      equipment: 'What you need',
      notes: 'Material versions and practical notes',
      download: 'Download', preview: 'Preview PDF',
      editable: 'File for editing',
      loading: 'Loading printable materials…',
      error: 'The materials could not be loaded. Please try again or refresh this page.',
      retry: 'Try again',
      noFiles: 'There are no ready-to-download files for this module yet.',
      noText: 'No text',
      languageNames: {pl: 'Polish', en: 'English', 'pl-en': 'Polish and English', none: 'No text'}
    }
  };

  function pageLanguage() {
    return (document.documentElement.getAttribute('lang') || 'pl').toLowerCase().startsWith('en') ? 'en' : 'pl';
  }
  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function string(value, label, maximum = 4000, allowEmpty = false) {
    if (typeof value !== 'string' || value.length > maximum || (!allowEmpty && !value.trim())) {
      throw new Error('Invalid text: ' + label);
    }
    return value;
  }
  function localized(value, label, maximum = 4000, allowEmpty = false) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid bilingual field: ' + label);
    return {pl: string(value.pl, label + '.pl', maximum, allowEmpty), en: string(value.en, label + '.en', maximum, allowEmpty)};
  }
  function paragraphs(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid instruction list: ' + label);
    const result = {};
    for (const language of ['pl', 'en']) {
      if (!Array.isArray(value[language]) || value[language].length > 40) throw new Error('Invalid instruction list: ' + label + '.' + language);
      result[language] = value[language].map((line, index) => string(line, label + '.' + language + '[' + index + ']'));
    }
    return result;
  }
  function downloadURL(file, moduleURL) {
    string(file, 'download.file', 600);
    let decoded;
    try { decoded = decodeURIComponent(file); } catch (_) { throw new Error('Invalid download path.'); }
    if (/^[a-z][a-z0-9+.-]*:/i.test(decoded) || /[\\?#\u0000-\u001f]/.test(decoded) || decoded.startsWith('/') || decoded.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new Error('Downloads must be files inside their module folder.');
    }
    const url = new URL(file, moduleURL);
    if (url.origin !== moduleURL.origin || !url.pathname.startsWith(moduleURL.pathname)) throw new Error('Download leaves its module folder.');
    return url;
  }
  function validate(raw, moduleURL) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.version !== 1) throw new Error('Unsupported tabletop manifest.');
    if (!Array.isArray(raw.downloads) || raw.downloads.length > 64) throw new Error('Invalid downloads list.');
    const used = new Set();
    const downloads = raw.downloads.map((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Invalid download entry.');
      if (!['pl', 'en', 'pl-en', 'none'].includes(item.language) || typeof item.editable !== 'boolean') throw new Error('Invalid download language or editability.');
      const format = string(item.format, 'download.format', 16).toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9 -]*$/.test(format)) throw new Error('Invalid file format label.');
      const url = downloadURL(item.file, moduleURL);
      if (used.has(url.href)) throw new Error('Duplicate download file.');
      used.add(url.href);
      return {
        label: localized(item.label, 'downloads[' + index + '].label', 240),
        description: localized(item.description, 'downloads[' + index + '].description', 2000, true),
        file: item.file, url: url.href, format, language: item.language, editable: item.editable
      };
    });
    return {
      version: 1,
      title: raw.title ? localized(raw.title, 'title', 240) : {pl: text.pl.title, en: text.en.title},
      intro: localized(raw.intro, 'intro', 6000, true), downloads,
      print: paragraphs(raw.print, 'print'), play: paragraphs(raw.play, 'play'),
      equipment: localized(raw.equipment, 'equipment', 4000, true),
      notes: paragraphs(raw.notes || {pl: [], en: []}, 'notes')
    };
  }

  function header(state) {
    const t = text[state.language];
    const heading = element('header', 'tt-header');
    const copy = element('div', 'tt-heading-copy');
    copy.append(element('p', 'tt-eyebrow', t.eyebrow));
    const title = element('h2', 'tt-title', state.data ? state.data.title[state.language] : t.title);
    title.id = state.id + '-title';
    copy.append(title);
    const languages = element('div', 'tt-languages');
    languages.setAttribute('role', 'group');
    languages.setAttribute('aria-label', t.sectionLanguage);
    for (const language of ['pl', 'en']) {
      const button = element('button', 'tt-language', language.toUpperCase());
      button.type = 'button';
      button.setAttribute('lang', language);
      button.setAttribute('data-tt-language', language);
      button.setAttribute('aria-label', language === 'pl' ? 'Instrukcje po polsku' : 'Instructions in English');
      button.setAttribute('aria-pressed', String(language === state.language));
      button.addEventListener('click', function () {
        state.manualLanguage = true;
        state.language = language;
        render(state);
        const replacement = state.mount.querySelector('[data-tt-language="' + language + '"]');
        if (replacement) replacement.focus();
      });
      languages.append(button);
    }
    heading.append(copy, languages);
    return heading;
  }
  function listSection(heading, lines, ordered) {
    const section = element('section', 'tt-instruction-block');
    section.append(element('h3', 'tt-subtitle', heading));
    const list = element(ordered ? 'ol' : 'ul', 'tt-steps');
    for (const line of lines) list.append(element('li', '', line));
    section.append(list);
    return section;
  }
  function renderDownload(item, state, index) {
    const t = text[state.language];
    const card = element('article', 'tt-download-card');
    const badges = element('div', 'tt-badges');
    badges.append(element('span', 'tt-badge tt-format', item.format));
    const languageLabel = item.language === 'none' ? t.noText : item.language === 'pl-en' ? 'PL / EN' : item.language.toUpperCase();
    const language = element('span', 'tt-badge', languageLabel);
    language.title = t.languageNames[item.language];
    badges.append(language);
    if (item.editable) badges.append(element('span', 'tt-badge tt-editable', t.editable));
    const label = element('h4', 'tt-file-title', item.label[state.language]);
    label.id = state.id + '-file-' + index;
    card.setAttribute('aria-labelledby', label.id);
    card.append(badges, label);
    if (item.description[state.language]) card.append(element('p', 'tt-file-description', item.description[state.language]));
    const actions = element('div', 'tt-file-actions');
    const link = element('a', 'tt-download', t.download + ' ' + item.format);
    link.href = item.url;
    link.setAttribute('download', '');
    link.setAttribute('aria-label', t.download + ': ' + item.label[state.language] + ' (' + item.format + ', ' + t.languageNames[item.language] + ')');
    actions.append(link);
    if (item.format === 'PDF') {
      const preview = element('a', 'tt-preview', t.preview);
      preview.href = item.url;
      preview.setAttribute('target', '_blank');
      preview.setAttribute('rel', 'noopener');
      preview.setAttribute('aria-label', t.preview + ': ' + item.label[state.language]);
      actions.append(preview);
    }
    card.append(actions);
    return card;
  }
  function render(state) {
    const t = text[state.language];
    const fragment = document.createDocumentFragment();
    fragment.append(header(state));
    state.mount.classList.add('outreach-tabletop');
    state.mount.setAttribute('lang', state.language);
    state.mount.setAttribute('aria-labelledby', state.id + '-title');
    state.mount.setAttribute('aria-busy', String(state.status === 'loading'));
    if (state.status !== 'ready') {
      const status = element('p', 'tt-status', state.status === 'loading' ? t.loading : t.error);
      status.setAttribute('role', state.status === 'loading' ? 'status' : 'alert');
      fragment.append(status);
      if (state.status === 'error') {
        const retry = element('button', 'tt-retry', t.retry);
        retry.type = 'button';
        retry.addEventListener('click', () => { state.promise = load(state); return state.promise; });
        fragment.append(retry);
      }
      state.mount.replaceChildren(fragment);
      return;
    }
    const data = state.data;
    if (data.intro[state.language]) fragment.append(element('p', 'tt-intro', data.intro[state.language]));
    const downloads = element('section', 'tt-download-block');
    downloads.append(element('h3', 'tt-subtitle', t.downloadHeading));
    if (data.downloads.length) {
      downloads.append(element('p', 'tt-download-help', t.downloadHelp));
      const cards = element('div', 'tt-download-grid');
      data.downloads.forEach((item, index) => cards.append(renderDownload(item, state, index)));
      downloads.append(cards);
    } else downloads.append(element('p', 'tt-download-help', t.noFiles));
    fragment.append(downloads);
    const instructions = element('div', 'tt-instruction-grid');
    if (data.print[state.language].length) instructions.append(listSection(t.printHeading, data.print[state.language], true));
    if (data.play[state.language].length || data.equipment[state.language]) {
      const play = listSection(t.playHeading, data.play[state.language], true);
      if (data.equipment[state.language]) {
        const equipment = element('div', 'tt-equipment');
        equipment.append(element('h4', 'tt-equipment-title', t.equipment), element('p', '', data.equipment[state.language]));
        const steps = play.querySelector('ol');
        if (steps) steps.remove();
        play.append(equipment);
        if (steps) play.append(steps);
      }
      instructions.append(play);
    }
    if (instructions.children.length) fragment.append(instructions);
    if (data.notes[state.language].length) {
      const notes = listSection(t.notes, data.notes[state.language], false);
      notes.classList.add('tt-notes');
      fragment.append(notes);
    }
    state.mount.replaceChildren(fragment);
  }

  async function load(state) {
    const serial = ++state.serial;
    state.status = 'loading';
    if (!state.manualLanguage) state.language = pageLanguage();
    render(state);
    let timer;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    if (controller) timer = setTimeout(() => controller.abort(), 15000);
    try {
      if (!/^[a-z][a-z0-9_-]*$/.test(state.slug)) throw new Error('Invalid tabletop module id.');
      const moduleURL = new URL('../' + state.slug + '/', SHARED_URL);
      const response = await fetch(new URL('tabletop.json', moduleURL), {
        credentials: 'same-origin', cache: 'no-cache', ...(controller ? {signal: controller.signal} : {})
      });
      if (!response.ok) throw new Error('Tabletop manifest HTTP ' + response.status);
      const source = await response.text();
      if (source.length > MAX_BYTES || new TextEncoder().encode(source).length > MAX_BYTES) throw new Error('Tabletop manifest exceeds 256 KiB.');
      const data = validate(JSON.parse(source.replace(/^\uFEFF/, '')), moduleURL);
      if (serial !== state.serial) return;
      state.data = data;
      state.status = 'ready';
      state.error = null;
    } catch (error) {
      if (serial !== state.serial) return;
      state.status = 'error';
      state.error = String(error.message || error);
      console.error('Outreach tabletop:', state.slug, error);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      if (serial === state.serial) render(state);
    }
    return {module: state.slug, status: state.status, downloads: state.data ? state.data.downloads.length : 0};
  }
  function init(scope = document) {
    const mounts = Array.from(scope.querySelectorAll('[data-tabletop]'));
    if (scope.matches && scope.matches('[data-tabletop]')) mounts.unshift(scope);
    return Promise.all(mounts.map(mount => {
      if (instances.has(mount)) return instances.get(mount).promise;
      const state = {mount, slug: mount.dataset.tabletop, id: 'outreach-tabletop-' + (++nextId), language: pageLanguage(), manualLanguage: false, status: 'loading', data: null, serial: 0};
      instances.set(mount, state);
      state.promise = load(state);
      return state.promise;
    }));
  }
  function syncLanguage() {
    for (const state of instances.values()) {
      if (!state.manualLanguage && state.language !== pageLanguage()) {
        state.language = pageLanguage();
        render(state);
      }
    }
  }
  if (typeof MutationObserver === 'function') {
    new MutationObserver(syncLanguage).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  }
  document.addEventListener('outreach:language', syncLanguage);
  globalThis.OutreachTabletop = Object.freeze({
    init,
    validate,
    getState() {
      return Array.from(instances.values(), state => ({module: state.slug, language: state.language, manualLanguage: state.manualLanguage, status: state.status, downloads: state.data ? state.data.downloads.length : 0, error: state.error || null}));
    }
  });
  globalThis.OutreachTabletopReady = init();
})();
