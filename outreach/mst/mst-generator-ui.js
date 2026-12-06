(function () {
  'use strict';
  const G = window.MSTGenerator;
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const STORAGE_KEY = 'dioscuri.mst.catalogue.v1';
  let language = new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'pl';
  let catalogue = null, previewIndex = 0, busy = false;
  let status = {key: '', args: [], error: null};

  const text = {
    pl: {
      brand: 'Twórz i odkrywaj', game: 'Gra MST', eyebrow: 'Minimalne drzewa rozpinające',
      title: 'Zbuduj własny zestaw plansz.', pageTitle: 'Generator plansz MST · Dioscuri TDA',
      intro: 'Wybierz strukturę i parametry. Pobierz katalog JSON albo od razu otwórz go w grze.',
      parameters: '1. Parametry nowej serii', family: 'Rodzina grafów',
      outerplanar: 'Pierścień z cięciwami', grid: 'Siatka bez przekątnych', bridge: 'Dwie części i most',
      vertices: 'Liczba wierzchołków', edges: 'Liczba krawędzi', count: 'Liczba nowych plansz',
      weightMin: 'Najmniejsza dopuszczalna waga', weightMax: 'Największa dopuszczalna waga',
      mode: 'Liczba optymalnych drzew', any: 'Dowolna', unique: 'Dokładnie jedno MST',
      multiple: 'Co najmniej dwa MST', level: 'Poziom w menu gry', level0: '0 · Rozgrzewka',
      level1: '1 · Klasyczny', level2: '2 · Trudny', level3: '3 · Ekspercki', seed: 'Ziarno losowania',
      generate: 'Wygeneruj nowy zestaw', append: 'Wygeneruj i dołącz do zestawu', newSeed: 'Nowe ziarno',
      replaceHint: '„Nowy zestaw” zastępuje podgląd. „Dołącz” zachowuje obecne plansze i dodaje nową serię. Aby otrzymać nową serię przy tych samych ustawieniach, zmień ziarno.',
      catalogue: '2. Twój katalog', import: 'Wczytaj i dołącz JSON',
      importHint: 'Możesz zacząć od istniejącego katalogu. Poprawny plik zostanie dołączony, a powtórzone identyfikatory plansz zostaną zgłoszone. Limit całego katalogu: 500 plansz.',
      empty: 'Wygeneruj plansze lub wczytaj katalog JSON. Tutaj pojawi się podgląd.',
      preview: 'Podgląd planszy', showSolution: 'Pokaż rozwiązanie', download: 'Pobierz katalog JSON',
      openGame: 'Otwórz zestaw w grze',
      saveHint: 'Pobierz JSON, aby zachować katalog na później. Otwieranie w grze przekazuje go tylko do bieżącej sesji przeglądarki.',
      helpTitle: 'Generowanie i dalsza rozbudowa',
      familiesHelp: 'Pierścień zawiera boki wielokąta i nieprzecinające się cięciwy. Siatka ma tylko poziome i pionowe połączenia. W trzeciej rodzinie dwie części łączy dokładnie jeden most.',
      guarantees: 'Generator sprawdza spójność, brak przecięć i wymagany rodzaj MST. Zadaną liczbę wierzchołków i krawędzi zachowuje dokładnie. Poziom jest etykietą wybraną przez autora zestawu.',
      reproducibility: 'Te same parametry i ziarno dają ten sam zestaw. Losowanie nie jest jednostajne wśród wszystkich grafów planarnych. Przed drukowaniem obejrzyj gęstsze plansze i czytelność etykiet.',
      pythonHelp: 'Do większych serii i własnych rodzin grafów użyj programu Python lub notebooka. Wszystkie narzędzia korzystają z tego samego formatu katalogu JSON.',
      python: 'Program Python', notebook: 'Notebook Jupyter', instructions: 'Instrukcja generatora (PL)',
      materials: 'Katalogi JSON i pozostałe materiały', local: 'Generowanie odbywa się w tej przeglądarce · PL / EN',
      bounds: (minimum, maximum) => `Dla tej rodziny i liczby wierzchołków wybierz dokładnie od ${minimum} do ${maximum} krawędzi.`,
      impossibleFamily: 'Przy tej liczbie wierzchołków wybrana rodzina tworzy drzewo, więc nie może mieć kilku MST. Zwiększ liczbę wierzchołków albo zmień rodzinę.',
      working: 'Tworzę i sprawdzam plansze…', reading: 'Wczytuję i sprawdzam katalog…',
      created: count => `Utworzono katalog: ${count} plansz.`,
      appended: (added, total) => `Dołączono ${added} plansz. Cały katalog: ${total} plansz.`,
      imported: (added, total) => `Wczytano ${added} plansz. Cały katalog: ${total} plansz.`,
      summary: (total, vertices, edges, level) => `Katalog: ${total} plansz · Podgląd: ${vertices} wierzchołków, ${edges} krawędzi · Poziom ${level}`,
      graphTitle: name => `Podgląd: ${name}`,
      graphDescription: 'Graf z oznaczonymi wierzchołkami i wagami krawędzi. Tekstowa lista połączeń jest dostępna w grze.',
      optimum: (cost, unique) => `Koszt optimum: ${cost}. ${unique ? 'To MST jest jedyne.' : 'Istnieje kilka MST; pokazano jedno z nich.'}`,
      downloaded: 'Przygotowano katalog JSON do pobrania.',
      storage: 'Przeglądarka nie pozwala przekazać tego katalogu między stronami. Pobierz JSON i wczytaj go w grze przyciskiem „Wybierz plik konfiguracji”.',
      retained: ' Dotychczasowy katalog pozostaje bez zmian.',
      errors: {
        range: d => `${text.pl[d.field] || d.field}: podaj liczbę całkowitą od ${d.minimum} do ${d.maximum}.`,
        weightOrder: 'Najmniejsza waga nie może być większa od największej.',
        needsCycle: 'Kilka MST wymaga cyklu. Wybierz co najmniej tyle krawędzi, ile jest wierzchołków.',
        uniqueWeights: 'Graf z cyklem i jednakowymi wagami ma kilka MST. Poszerz zakres wag albo wybierz inną liczbę optymalnych drzew.',
        seed: 'Podaj ziarno losowania: od 1 do 64 znaków.',
        duplicateId: d => `Plansza o identyfikatorze „${d.id}” już jest w katalogu. Zmień ziarno nowej serii albo identyfikator w importowanym JSON.`,
        catalogueLimit: 'Po scaleniu katalog przekroczyłby 500 plansz. Zmniejsz serię lub utwórz osobny katalog.',
        catalogueBytes: 'Katalog przekroczyłby 5 MB. Podziel go na mniejsze zestawy, aby można było wczytać go w grze.',
        catalogueSize: 'Katalog musi zawierać od 1 do 500 plansz.',
        graphIdDuplicate: 'W pliku powtarza się identyfikator planszy. Każda plansza musi mieć własne id.',
        fileSize: 'Plik przekracza 5 MB. Wybierz mniejszy katalog JSON.',
        json: 'Nie udało się odczytać JSON. Sprawdź składnię pliku.',
        cross: 'Na jednej z plansz przecinają się krawędzie.',
        vertexOnEdge: 'Wierzchołek leży wewnątrz innej krawędzi.',
        close: 'Niektóre wierzchołki leżą zbyt blisko siebie.',
        disconnected: 'Jedna z plansz nie jest spójna.',
        generic: 'Nie udało się utworzyć lub wczytać poprawnego katalogu. Sprawdź parametry oraz format JSON.'
      }
    },
    en: {
      brand: 'Create and explore', game: 'MST game', eyebrow: 'Minimum spanning trees',
      title: 'Build your own collection of puzzles.', pageTitle: 'MST puzzle generator · Dioscuri TDA',
      intro: 'Choose a structure and parameters. Download a JSON catalogue or open it directly in the game.',
      parameters: '1. New series parameters', family: 'Graph family', outerplanar: 'Ring with chords',
      grid: 'Grid without diagonals', bridge: 'Two parts and a bridge', vertices: 'Number of vertices',
      edges: 'Number of edges', count: 'Number of new puzzles', weightMin: 'Minimum allowed weight',
      weightMax: 'Maximum allowed weight', mode: 'Number of optimal trees', any: 'Any',
      unique: 'Exactly one MST', multiple: 'At least two MSTs', level: 'Level in the game menu',
      level0: '0 · Warm-up', level1: '1 · Classic', level2: '2 · Hard', level3: '3 · Expert',
      seed: 'Random seed', generate: 'Generate a new catalogue', append: 'Generate and append to catalogue',
      newSeed: 'New seed',
      replaceHint: '“New catalogue” replaces the preview. “Append” keeps the current puzzles and adds the new series. Change the seed to obtain a different series with the same settings.',
      catalogue: '2. Your catalogue', import: 'Import and append JSON',
      importHint: 'You can start with an existing catalogue. A valid file will be appended; duplicate puzzle identifiers are reported. The whole catalogue is limited to 500 puzzles.',
      empty: 'Generate puzzles or import a JSON catalogue. The preview will appear here.',
      preview: 'Puzzle preview', showSolution: 'Show solution', download: 'Download JSON catalogue',
      openGame: 'Open catalogue in game',
      saveHint: 'Download the JSON to keep your catalogue for later. Opening it in the game only passes it to the current browser session.',
      helpTitle: 'Generation and extension',
      familiesHelp: 'A ring uses polygon sides and non-crossing chords. A grid uses only horizontal and vertical connections. In the third family, exactly one bridge connects the two parts.',
      guarantees: 'The generator checks connectivity, a crossing-free drawing and the requested MST type. It keeps the exact vertex and edge counts. The level is a label chosen by the catalogue author.',
      reproducibility: 'The same parameters and seed produce the same catalogue. Sampling is not uniform over all planar graphs. Inspect denser drawings and label readability before printing.',
      pythonHelp: 'Use the Python program or notebook for larger batches and custom graph families. All tools use the same JSON catalogue format.',
      python: 'Python program', notebook: 'Jupyter notebook', instructions: 'Generator instructions (PL)',
      materials: 'JSON catalogues and other materials', local: 'Generation runs in this browser · PL / EN',
      bounds: (minimum, maximum) => `For this family and vertex count, choose an exact edge count between ${minimum} and ${maximum}.`,
      impossibleFamily: 'With this vertex count, the selected family is a tree and cannot have several MSTs. Increase the vertex count or choose another family.',
      working: 'Generating and validating puzzles…', reading: 'Reading and validating catalogue…',
      created: count => `Created a catalogue of ${count} puzzles.`,
      appended: (added, total) => `Appended ${added} puzzles. The catalogue now has ${total} puzzles.`,
      imported: (added, total) => `Imported ${added} puzzles. The catalogue now has ${total} puzzles.`,
      summary: (total, vertices, edges, level) => `Catalogue: ${total} puzzles · Preview: ${vertices} vertices, ${edges} edges · Level ${level}`,
      graphTitle: name => `Preview: ${name}`,
      graphDescription: 'A graph with labelled vertices and edge weights. A textual edge list is available in the game.',
      optimum: (cost, unique) => `Optimal cost: ${cost}. ${unique ? 'This MST is unique.' : 'Several MSTs exist; one is shown.'}`,
      downloaded: 'The JSON catalogue is ready to download.',
      storage: 'This browser cannot pass the catalogue between pages. Download the JSON, then load it in the game using “Choose configuration file”.',
      retained: ' The current catalogue is unchanged.',
      errors: {
        range: d => `${text.en[d.field] || d.field}: enter an integer from ${d.minimum} to ${d.maximum}.`,
        weightOrder: 'The minimum weight cannot exceed the maximum weight.',
        needsCycle: 'Several MSTs require a cycle. Choose at least as many edges as vertices.',
        uniqueWeights: 'A cyclic graph with equal weights has several MSTs. Widen the weight range or choose another MST option.',
        seed: 'Enter a random seed containing 1 to 64 characters.',
        duplicateId: d => `Puzzle identifier “${d.id}” is already present. Change the new series seed or the identifier in the imported JSON.`,
        catalogueLimit: 'The merged catalogue would exceed 500 puzzles. Reduce the batch or create a separate catalogue.',
        catalogueBytes: 'The catalogue would exceed 5 MB. Split it into smaller catalogues that can be loaded by the game.',
        catalogueSize: 'A catalogue must contain 1 to 500 puzzles.',
        graphIdDuplicate: 'A puzzle identifier is repeated in this file. Every puzzle must have its own id.',
        fileSize: 'This file exceeds 5 MB. Choose a smaller JSON catalogue.',
        json: 'The JSON could not be parsed. Check the file syntax.',
        cross: 'Edges intersect in one of the puzzle drawings.',
        vertexOnEdge: 'A vertex lies inside another edge.', close: 'Some vertices are too close together.',
        disconnected: 'One of the puzzle graphs is disconnected.',
        generic: 'The catalogue could not be generated or validated. Check the parameters and JSON format.'
      }
    }
  };

  function t(key, ...args) {
    const value = text[language][key];
    return typeof value === 'function' ? value(...args) : value || key;
  }

  function errorMessage(error) {
    const messages = text[language].errors;
    const value = messages[error.code || error.message] || messages.generic;
    let message = typeof value === 'function' ? value(error.details || {}) : value;
    if (Number.isInteger(error.graphIndex)) message += ` (${language === 'pl' ? 'Plansza' : 'Puzzle'} ${error.graphIndex + 1}.)`;
    if (catalogue) message += t('retained');
    return message;
  }

  function renderStatus() {
    $('generatorStatus').textContent = status.error ? errorMessage(status.error) :
      (status.key ? t(status.key, ...status.args) : '');
    $('generatorStatus').className = 'generator-status' + (status.error ? ' error' : '');
  }

  function setStatus(key, args = [], error = null) {
    status = {key, args, error};
    renderStatus();
  }

  function constraints() {
    let impossible = false;
    try {
      const bounds = G.edgeBounds({family: $('family').value, vertices: Number($('vertices').value)});
      const needsCycle = $('mode').value === 'multiple';
      impossible = needsCycle && !bounds.cyclePossible;
      const minimum = needsCycle && bounds.cyclePossible ? bounds.min + 1 : bounds.min;
      $('edges').min = String(minimum);
      $('edges').max = String(bounds.max);
      $('edgeLimits').textContent = impossible ? t('impossibleFamily') : t('bounds', minimum, bounds.max);
      $('edgeLimits').className = 'small-note generator-limits' + (impossible ? ' error' : '');
    } catch (error) {
      $('edgeLimits').textContent = errorMessage(error);
      $('edgeLimits').className = 'small-note generator-limits error';
      impossible = true;
    }
    $('generateBtn').disabled = busy || impossible;
    $('appendBtn').disabled = busy || impossible || !catalogue;
    $('importCatalogue').disabled = busy;
    $('newSeedBtn').disabled = busy;
    $('downloadBtn').disabled = busy || !catalogue;
    $('openGameBtn').disabled = busy || !catalogue;
  }

  function options() {
    const result = {family: $('family').value, mode: $('mode').value,
      seed: $('seed').value, language, automaticSum: false};
    for (const id of ['vertices', 'edges', 'count', 'weightMin', 'weightMax', 'level']) result[id] = Number($(id).value);
    return result;
  }

  function svgElement(tag, attributes = {}, value) {
    const element = document.createElementNS(NS, tag);
    for (const [key, content] of Object.entries(attributes)) element.setAttribute(key, String(content));
    if (value !== undefined) element.textContent = value;
    return element;
  }

  function drawPreview(graph) {
    const svg = $('generatorGraph');
    svg.replaceChildren();
    svg.append(svgElement('title', {id: 'previewTitle'}, t('graphTitle', graph.name[language])),
      svgElement('desc', {id: 'previewDescription'}, t('graphDescription')));
    const nodes = new Map(graph.nodes.map(node => [node.id, node]));
    const solution = $('showSolution').checked ? new Set(graph.oneMST) : new Set();
    for (let i = 0; i < graph.edges.length; i++) {
      const edge = graph.edges[i], a = nodes.get(edge.u), b = nodes.get(edge.v);
      svg.append(svgElement('line', {x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        class: 'generated-edge' + (solution.has(i) ? ' solution' : '')}));
    }
    for (const edge of graph.edges) {
      const a = nodes.get(edge.u), b = nodes.get(edge.v);
      const x = (a.x + b.x) / 2 + (edge.labelDx || 0), y = (a.y + b.y) / 2 + (edge.labelDy || 0);
      const width = String(edge.w).length * 12 + 15;
      svg.append(svgElement('rect', {x: x - width / 2, y: y - 15, width, height: 30, rx: 7, class: 'weight-box'}),
        svgElement('text', {x, y, class: 'edge-weight'}, String(edge.w)));
    }
    for (const node of graph.nodes) {
      svg.append(svgElement('circle', {cx: node.x, cy: node.y, r: 19, class: 'generated-node'}),
        svgElement('text', {x: node.x, y: node.y, class: 'node-name'}, node.id));
    }
  }

  function renderResult() {
    $('emptyResult').hidden = !!catalogue;
    $('resultArea').hidden = !catalogue;
    constraints();
    if (!catalogue) return;
    previewIndex = Math.max(0, Math.min(previewIndex, catalogue.graphs.length - 1));
    const select = $('previewSelect');
    select.replaceChildren();
    catalogue.graphs.forEach((graph, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `${index + 1}. ${graph.name[language]}`;
      select.append(option);
    });
    select.value = String(previewIndex);
    const graph = catalogue.graphs[previewIndex];
    $('catalogueSummary').textContent = t('summary', catalogue.graphs.length,
      graph.nodes.length, graph.edges.length, graph.level);
    $('solutionInfo').hidden = !$('showSolution').checked;
    $('solutionInfo').textContent = $('showSolution').checked ? t('optimum', graph.optimumWeight, graph.unique) : '';
    drawPreview(graph);
  }

  function setLanguage(next) {
    language = next;
    document.documentElement.lang = language;
    document.title = t('pageTitle');
    document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
    $('languagePL').setAttribute('aria-pressed', String(language === 'pl'));
    $('languageEN').setAttribute('aria-pressed', String(language === 'en'));
    renderStatus();
    renderResult();
  }

  async function generate(append) {
    if (busy || !$('generatorForm').reportValidity()) return;
    const requested = options();
    busy = true;
    constraints();
    setStatus('working');
    await new Promise(resolve => setTimeout(resolve, 0));
    try {
      const generated = G.generateCatalogue(requested);
      const oldLength = catalogue ? catalogue.graphs.length : 0;
      const next = append && catalogue ? G.mergeCatalogues(catalogue, generated) : generated;
      catalogue = next;
      previewIndex = append ? oldLength : 0;
      $('showSolution').checked = false;
      setStatus(append ? 'appended' : 'created', append ? [generated.graphs.length, catalogue.graphs.length] : [catalogue.graphs.length]);
    } catch (error) {
      setStatus('', [], error);
    } finally {
      busy = false;
      renderResult();
    }
  }

  async function importCatalogue(event) {
    const file = event.target.files[0];
    if (!file || busy) return;
    busy = true;
    constraints();
    setStatus('reading');
    try {
      if (file.size > 5000000) throw new G.GeneratorError('fileSize');
      let raw;
      try { raw = JSON.parse(await file.text()); }
      catch (_) { throw new G.GeneratorError('json'); }
      const incoming = G.validateCatalogue(raw);
      const oldLength = catalogue ? catalogue.graphs.length : 0;
      const next = catalogue ? G.mergeCatalogues(catalogue, incoming) : incoming;
      catalogue = next;
      previewIndex = oldLength;
      $('showSolution').checked = false;
      setStatus('imported', [incoming.graphs.length, catalogue.graphs.length]);
    } catch (error) {
      setStatus('', [], error);
    } finally {
      event.target.value = '';
      busy = false;
      renderResult();
    }
  }

  function exportText() {
    return JSON.stringify({...catalogue,
      defaults: {...catalogue.defaults, language}}, null, 2) + '\n';
  }

  $('generatorForm').addEventListener('submit', event => { event.preventDefault(); generate(false); });
  $('appendBtn').addEventListener('click', () => generate(true));
  $('family').addEventListener('change', constraints);
  $('vertices').addEventListener('input', constraints);
  $('mode').addEventListener('change', constraints);
  $('importCatalogue').addEventListener('change', importCatalogue);
  $('previewSelect').addEventListener('change', event => { previewIndex = Number(event.target.value); renderResult(); });
  $('showSolution').addEventListener('change', renderResult);
  $('languagePL').addEventListener('click', () => setLanguage('pl'));
  $('languageEN').addEventListener('click', () => setLanguage('en'));
  $('newSeedBtn').addEventListener('click', () => {
    if (window.crypto && window.crypto.getRandomValues) {
      const random = new Uint32Array(2);
      window.crypto.getRandomValues(random);
      $('seed').value = Array.from(random, value => value.toString(36)).join('-');
    } else $('seed').value = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  });
  $('downloadBtn').addEventListener('click', () => {
    if (!catalogue || busy) return;
    const url = URL.createObjectURL(new Blob([exportText()], {type: 'application/json;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'MST_catalogue.config.json';
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('downloaded');
  });
  $('openGameBtn').addEventListener('click', () => {
    if (!catalogue || busy) return;
    try { window.sessionStorage.setItem(STORAGE_KEY, exportText()); }
    catch (_) { setStatus('storage'); return; }
    window.location.href = new URL('MST.html?catalogue=generated', window.location.href).href;
  });

  setLanguage(language);
})();
