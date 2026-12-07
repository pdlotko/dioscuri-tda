(function () {
  'use strict';
  const ASSET_BASE = new URL('.', document.currentScript.src);
  const E = globalThis.GraphGameEngine;
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const WIDTH = 800, HEIGHT = 520, MAX_FILE_BYTES = 20 * 1024 * 1024;
  const state = {
    deck: null, index: 0, boards: new Map(), mode: 'connect', selected: null,
    live: false, revision: 0, analysis: null, showCounts: false, worker: null,
    timer: null, deadline: null, task: 0, importToken: 0, pointer: null, busy: false,
    solutionLimit: 12, toastTimer: null, dragDepth: 0, lastTap: null
  };
  function node(tag, attrs, content) {
    const element = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs || {})) element.setAttribute(key, String(value));
    if (content !== undefined) element.textContent = content;
    return element;
  }
  function html(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;
    return element;
  }
  function polish(number, one, few, many) {
    return number === 1 ? one : number % 10 >= 2 && number % 10 <= 4 && (number % 100 < 12 || number % 100 > 14) ? few : many;
  }
  function num(value) { return Number(value).toLocaleString('pl-PL'); }
  function card() { return state.deck && state.deck.cards[state.index]; }
  function blankBoard() { return { nodes: [], edges: [], nextId: 0, undo: [], redo: [], found: new Set(), solved: false, hintUsed: false }; }
  function board() {
    const c = card();
    if (!c) return null;
    if (!state.boards.has(c.id)) state.boards.set(c.id, blankBoard());
    return state.boards.get(c.id);
  }
  function snapshot(b = board()) {
    return { nodes: b.nodes.map(p => ({ ...p })), edges: b.edges.map(e => [...e]), nextId: b.nextId };
  }
  function graphInput() {
    const b = board(), indexes = new Map(b.nodes.map((p, i) => [p.id, i]));
    return { n: b.nodes.length, edges: b.edges.map(([a, z]) => [indexes.get(a), indexes.get(z)]) };
  }
  function loadSnapshot(s) {
    const b = board();
    b.nodes = s.nodes.map(p => ({ ...p })); b.edges = s.edges.map(e => [...e]); b.nextId = s.nextId;
  }
  function remember(before) {
    // A command during a drag starts from the committed board, not its preview.
    endGesture(true); state.lastTap = null;
    const b = board(); b.undo.push(before || snapshot()); if (b.undo.length > 100) b.undo.shift(); b.redo = [];
  }
  function toast(message) {
    clearTimeout(state.toastTimer); $('toast').textContent = message; $('toast').hidden = false;
    state.toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3300);
  }
  function setLoadStatus(message = '', error = false) {
    $('loadStatus').textContent = message; $('loadStatus').className = 'load-status' + (error ? ' error' : '');
  }
  function feedback(title, message, success = false) {
    $('feedback').hidden = false; $('feedback').className = 'feedback' + (success ? '' : ' warning');
    $('feedbackTitle').textContent = title; $('feedbackText').textContent = message;
    $('feedbackIcon').textContent = success ? '✓' : '!';
    $('nextAfterSuccess').hidden = !success || state.index === state.deck.cards.length - 1;
  }
  function cancelCalculation() {
    clearTimeout(state.timer); state.timer = null; state.task += 1;
    clearTimeout(state.deadline); state.deadline = null;
    if (state.worker) state.worker.terminate(); state.worker = null; state.busy = false;
    $('check').disabled = false; $('check').textContent = 'Sprawdź graf →';
    $('countStatus').textContent = ''; $('countStatus').className = 'count-status';
  }
  function changed(structural = true) {
    endGesture(false);
    state.selected = null;
    if (structural) {
      state.revision += 1; cancelCalculation(); state.analysis = null; state.showCounts = state.live;
      $('feedback').hidden = true;
    }
    renderBoard(); renderCounters(); renderSignature();
    if (structural && state.live) {
      $('countStatus').textContent = 'Liczenie…';
      state.timer = setTimeout(() => calculate(false), 180);
    }
  }
  function lastPositive(counts) {
    let end = counts.length;
    while (end && counts[end - 1] === 0) end -= 1;
    return Math.max(2, end);
  }
  function chain(length) {
    const svg = node('svg', { viewBox: '0 0 128 15', 'aria-hidden': 'true' });
    const visible = Math.min(length, 12), width = Math.min(120, visible * 17), start = 4;
    svg.appendChild(node('line', { x1: start, x2: start + width, y1: 7.5, y2: 7.5, stroke: '#183d30', 'stroke-width': 2 }));
    for (let i = 0; i <= visible; i++) svg.appendChild(node('circle', { cx: start + width * i / visible, cy: 7.5, r: 3, fill: '#183d30' }));
    if (length > 12) { svg.setAttribute('viewBox', '0 0 145 15'); svg.appendChild(node('text', { x: 132, y: 10, 'font-size': 12, fill: '#607269' }, '…')); }
    return svg;
  }
  function renderSignature() {
    const c = card(); if (!c) return;
    const body = $('signatureBody'); body.replaceChildren();
    $('actualHeading').hidden = !state.showCounts;
    const end = lastPositive(c.trail_counts);
    for (let k = 2; k <= end; k++) {
      const tr = html('tr'), label = html('td');
      label.append(html('span', '', `${k} ${polish(k, 'krawędź', 'krawędzie', 'krawędzi')}`), chain(k));
      tr.append(label, html('td', '', num(c.trail_counts[k - 1] || 0)));
      if (state.showCounts) {
        const actual = state.analysis ? state.analysis.trail_counts[k - 1] || 0 : null;
        const cell = html('td', 'actual-cell' + (actual === null ? '' : actual === (c.trail_counts[k - 1] || 0) ? ' match' : ' miss'), actual === null ? '—' : num(actual));
        cell.setAttribute('aria-label', actual === null ? 'Jeszcze nie policzono' : `Twój graf: ${actual}`); tr.append(cell);
      }
      body.append(tr);
    }
    const longer = state.analysis ? state.analysis.trail_counts.slice(end).reduce((a, b) => a + b, 0) : null;
    $('longerTrails').textContent = 'Dłuższych szlaków: 0' + (state.showCounts ? ` · Twój graf: ${longer === null ? '—' : num(longer)}` : '');
    const cycleValue = $('targetCycles'); cycleValue.textContent = num(c.simple_cycle_count);
    if (state.showCounts && state.analysis) cycleValue.append(html('span', 'current-cycles', `Twój: ${num(state.analysis.simple_cycle_count)}`));
  }
  function renderChallenge() {
    const c = card(), b = board();
    $('cardNumber').textContent = `Zadanie ${String(state.index + 1).padStart(2, '0')} / ${state.deck.cards.length}`;
    $('targetVertices').textContent = c.vertex_count;
    $('verticesWord').textContent = polish(c.vertex_count, 'wierzchołek', 'wierzchołki', 'wierzchołków');
    $('cyclesWord').textContent = polish(c.simple_cycle_count, 'cykl prosty', 'cykle proste', 'cykli prostych');
    $('targetEdges').textContent = c.edge_count;
    $('sticksWord').textContent = polish(c.edge_count, 'patyczka', 'patyczków', 'patyczków');
    $('solutionCount').textContent = `${c.solutions.length} ${polish(c.solutions.length, 'możliwe rozwiązanie', 'możliwe rozwiązania', 'możliwych rozwiązań')}`;
    $('foundCount').textContent = `Znalezione: ${b.found.size} / ${c.solutions.length}` + (b.hintUsed ? ' · z podglądem' : '');
    $('solvedBadge').hidden = !b.solved;
    $('solvedBadge').textContent = b.hintUsed ? '✓ Z podglądem' : '✓ Rozwiązane';
    renderSignature();
  }
  function renderNavigation() {
    const options = $('cardSelect').options;
    state.deck.cards.forEach((c, i) => {
      const b = state.boards.get(c.id), solved = b && b.solved;
      options[i].textContent = `${solved ? '✓ ' : ''}${String(i + 1).padStart(2, '0')} · ${c.vertex_count} ${polish(c.vertex_count, 'punkt', 'punkty', 'punktów')} · ${c.edge_count} ${polish(c.edge_count, 'patyczek', 'patyczki', 'patyczków')}`;
    });
    $('cardSelect').value = String(state.index); $('previous').disabled = state.index === 0;
    $('next').disabled = state.index === state.deck.cards.length - 1;
    $('random').disabled = state.deck.cards.length < 2;
    const solved = [...state.boards.values()].filter(b => b.solved).length;
    $('progressText').textContent = `Rozwiązane: ${solved} / ${state.deck.cards.length}`;
    $('progressFill').style.width = `${100 * solved / state.deck.cards.length}%`;
  }
  function setMode(mode) {
    endGesture(true);
    state.mode = mode === 'erase' ? 'erase' : 'connect'; state.selected = null; state.lastTap = null;
    document.querySelectorAll('[data-mode]').forEach(button => {
      const active = button.dataset.mode === state.mode;
      button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    $('board').setAttribute('class', 'mode-' + state.mode);
    $('boardHint').textContent = state.mode === 'erase'
      ? 'Kliknij lub dotknij punktu albo patyczka, aby go usunąć. Wróć do „Buduj”, aby dodawać, łączyć i przesuwać.'
      : 'Klik: dodaj punkt · Przeciągnij punkt: połącz lub przesuń · Przeciągnij krawędź: przesuń oba końce · Dwuklik: usuń';
    if (card()) renderBoard();
  }
  function selectCard(index) {
    if (!state.deck || index < 0 || index >= state.deck.cards.length) return;
    endGesture(true);
    state.lastTap = null;
    cancelCalculation(); state.revision += 1; state.index = index; state.selected = null; state.pointer = null;
    state.analysis = null; state.showCounts = state.live; state.solutionLimit = 12;
    $('ghostEdge').setAttribute('hidden', ''); $('feedback').hidden = true; $('solutionsPanel').hidden = true;
    $('showSolutions').setAttribute('aria-expanded', 'false'); $('showSolutions').textContent = 'Pokaż rozwiązania';
    renderNavigation(); renderChallenge(); renderBoard(); renderCounters();
    if (state.live) calculate(false);
  }
  function loadDeck(raw, filename = 'graphs.json') {
    const validated = E.validateDeck(raw); // Keep the current game untouched if validation fails.
    endGesture(false); state.lastTap = null;
    cancelCalculation(); state.importToken += 1; state.deck = validated; state.boards = new Map(); state.index = 0;
    state.revision += 1; state.selected = null; state.pointer = null;
    const options = $('cardSelect'); options.replaceChildren();
    validated.cards.forEach((c, i) => { const option = html('option'); option.value = String(i); options.append(option); });
    $('deckInfo').textContent = `${validated.cards.length} ${polish(validated.cards.length, 'zadanie', 'zadania', 'zadań')} · grafy z cyklami`;
    $('deckInfo').title = validated.title || filename;
    $('welcome').hidden = true; $('game').hidden = false; setLoadStatus(); selectCard(0);
    return validated.cards.length;
  }
  async function importFile(file) {
    if (!file) return;
    const token = ++state.importToken;
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error('Plik jest większy niż 20 MB. Podziel talię na mniejsze pliki.');
      const source = await file.text(); if (token !== state.importToken) return;
      const value = JSON.parse(source.replace(/^\uFEFF/, ''));
      const count = loadDeck(value, file.name);
      toast(`Wczytano ${count} ${polish(count, 'zadanie', 'zadania', 'zadań')}. Możesz zaczynać.`);
    } catch (error) {
      if (token !== state.importToken) return;
      setLoadStatus(error instanceof SyntaxError ? 'Nie udało się odczytać JSON-u. Sprawdź, czy wybrano plik konfiguracji z generatora.' : error.message, true);
    } finally { $('fileInput').value = ''; }
  }
  async function loadDefault() {
    if (location.protocol === 'file:') {
      $('welcomeNote').textContent = 'Po otwarciu z dysku wybierz plik graphs.json przyciskiem powyżej.';
      return;
    }
    const token = state.importToken;
    try {
      const response = await fetch(new URL('graphs.json', ASSET_BASE), { cache: 'no-cache', credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Odczyt konfiguracji nie powiódł się (${response.status}).`);
      const raw = await response.text();
      if (token !== state.importToken) return;
      if (raw.length > MAX_FILE_BYTES) throw new Error('Talia jest zbyt duża do jednorazowego wczytania.');
      loadDeck(JSON.parse(raw.replace(/^\uFEFF/, '')));
    } catch (error) {
      if (token !== state.importToken) return;
      $('welcomeNote').textContent = 'Nie udało się automatycznie wczytać talii. Wybierz graphs.json z dysku.';
      if (error.code === 'VALIDATION') setLoadStatus(error.message, true);
    }
  }

  function boardScale() {
    const rect = $('board').getBoundingClientRect();
    return Math.min((rect.width || WIDTH) / WIDTH, (rect.height || HEIGHT) / HEIGHT);
  }
  function pointFromEvent(event) {
    const rect = $('board').getBoundingClientRect(), scale = boardScale();
    return { x: (event.clientX - rect.left - (rect.width - WIDTH * scale) / 2) / scale,
      y: (event.clientY - rect.top - (rect.height - HEIGHT * scale) / 2) / scale };
  }
  function clampPoint(p) { return { x: Math.max(26, Math.min(WIDTH - 26, p.x)), y: Math.max(26, Math.min(HEIGHT - 26, p.y)) }; }
  function nearest(p, touch = false, ignore = null) {
    let best = null, distance = Math.max(22, (touch ? 23 : 21) / boardScale());
    for (const v of board().nodes) { if (v.id === ignore) continue; const d = Math.hypot(v.x - p.x, v.y - p.y); if (d < distance) { best = v.id; distance = d; } }
    return best;
  }
  function nearestEdge(p) {
    const b = board(), points = new Map(b.nodes.map(v => [v.id, v]));
    let best = null, distance = 22 / boardScale();
    for (const [a, z] of b.edges) {
      const u = points.get(a), v = points.get(z), dx = v.x - u.x, dy = v.y - u.y;
      const t = Math.max(0, Math.min(1, ((p.x - u.x) * dx + (p.y - u.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(p.x - u.x - t * dx, p.y - u.y - t * dy);
      if (d < distance) { best = [a, z].sort((x, y) => x - y).join(':'); distance = d; }
    }
    return best;
  }
  function endGesture(restore) {
    const p = state.pointer; state.pointer = null;
    $('ghostEdge').setAttribute('hidden', '');
    $('board').classList.remove('dragging');
    if (p && $('board').hasPointerCapture && $('board').hasPointerCapture(p.id)) $('board').releasePointerCapture(p.id);
    if (restore && p && p.before && p.moved && card()) { loadSnapshot(p.before); state.selected = p.selectedBefore; }
  }
  function focusedGraphItem() {
    const active = document.activeElement;
    return active && active.getAttribute ? { node: active.getAttribute('data-node'), edge: active.getAttribute('data-edge') } : {};
  }
  function renderBoard() {
    const b = board(); if (!b) return;
    const focus = focusedGraphItem(), vertices = new Map(b.nodes.map(p => [p.id, p]));
    const edges = $('edgeLayer'), nodes = $('nodeLayer'); edges.replaceChildren(); nodes.replaceChildren();
    const radius = Math.max(12, 9.5 / boardScale()), hit = Math.max(22, 21 / boardScale());
    for (const [a, z] of b.edges) {
      const p = vertices.get(a), q = vertices.get(z), key = [a, z].sort((x, y) => x - y).join(':');
      const group = node('g', { class: 'edge-group' + (state.pointer && state.pointer.moved && state.pointer.edge === key ? ' dragging' : ''), 'data-edge': key, tabindex: 0, role: 'button',
        'aria-label': `Patyczek między punktami ${b.nodes.findIndex(v => v.id === a) + 1} i ${b.nodes.findIndex(v => v.id === z) + 1}. ${state.mode === 'erase' ? 'Enter lub spacja usuwa.' : 'Przeciągnięcie przesuwa oba końce.'} Delete usuwa.` });
      group.append(node('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'graph-edge' }), node('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'edge-hit' }));
      edges.append(group);
    }
    b.nodes.forEach((p, i) => {
      const dragging = state.pointer && state.pointer.moved && state.pointer.ids.includes(p.id);
      const target = state.pointer && state.pointer.target === p.id;
      const group = node('g', { class: 'vertex-group' + (state.selected === p.id ? ' selected' : '') + (dragging ? ' dragging' : '') + (target ? ' connection-target' : ''), 'data-node': p.id, tabindex: 0, role: 'button', 'aria-pressed': String(state.selected === p.id), 'aria-label': `Punkt ${i + 1}${state.selected === p.id ? ', wybrany' : ''}. Strzałki przesuwają. Enter lub spacja ${state.mode === 'erase' ? 'usuwa punkt' : 'wybiera koniec połączenia'}. Delete usuwa.` });
      group.append(node('circle', { cx: p.x, cy: p.y, r: hit, class: 'vertex-hit' }), node('circle', { cx: p.x, cy: p.y, r: radius, class: 'vertex' }));
      nodes.append(group);
    });
    $('boardEmpty').hidden = b.nodes.length > 0;
    $('placeVertices').hidden = b.nodes.length >= card().vertex_count;
    $('placeVertices').textContent = b.nodes.length ? 'Dodaj pozostałe punkty' : 'Rozstaw punkty za mnie';
    $('undo').disabled = !b.undo.length; $('redo').disabled = !b.redo.length; $('clear').disabled = !b.nodes.length;
    if (focus.node !== null && focus.node !== undefined) {
      const target = nodes.querySelector(`[data-node="${focus.node}"]`); if (target) target.focus({ preventScroll: true });
    } else if (focus.edge) { const target = edges.querySelector(`[data-edge="${focus.edge}"]`); if (target) target.focus({ preventScroll: true }); }
  }
  function renderCounters() {
    const b = board(), c = card(); if (!b || !c) return;
    $('remainingVertices').textContent = `Punkty: ${b.nodes.length} / ${c.vertex_count}`;
    $('remainingEdges').textContent = `Patyczki: ${b.edges.length} / ${c.edge_count}`;
    $('remainingVertices').classList.toggle('complete', b.nodes.length === c.vertex_count);
    $('remainingEdges').classList.toggle('complete', b.edges.length === c.edge_count);
    $('connectivity').textContent = state.analysis && b.nodes.length > 1 ? (state.analysis.connected ? 'Jedna całość ✓' : 'Połącz wszystkie punkty') : '';
    $('connectivity').classList.toggle('complete', !!state.analysis && state.analysis.connected && b.nodes.length === c.vertex_count);
  }
  function renderSelection() {
    // Selection changes do not need to rebuild the SVG or lose keyboard focus.
    $('nodeLayer').querySelectorAll('[data-node]').forEach((group, i) => {
      const selected = Number(group.getAttribute('data-node')) === state.selected;
      group.classList.toggle('selected', selected);
      group.setAttribute('aria-pressed', String(selected));
      group.setAttribute('aria-label', `Punkt ${i + 1}${selected ? ', wybrany' : ''}. Strzałki przesuwają. Enter lub spacja ${state.mode === 'erase' ? 'usuwa punkt' : 'wybiera koniec połączenia'}. Delete usuwa.`);
    });
  }
  function addVertex(point) {
    const b = board(), c = card();
    if (b.nodes.length >= c.vertex_count) { toast('Masz już wszystkie punkty. Możesz je łączyć, przesuwać lub usuwać.'); return; }
    remember(); b.nodes.push({ id: b.nextId++, ...clampPoint(point) }); changed();
  }
  function addEdge(a, z) {
    const b = board();
    if (a === z) { state.selected = null; renderBoard(); return; }
    if (b.edges.some(([p, q]) => p === a && q === z || p === z && q === a)) { state.selected = null; renderBoard(); toast('Te punkty są już połączone.'); return; }
    if (b.edges.length >= card().edge_count) { state.selected = null; renderBoard(); toast('Wykorzystano już wszystkie patyczki. Usuń połączenie, aby ułożyć inne.'); return; }
    remember(); b.edges.push(a < z ? [a, z] : [z, a]); changed();
  }
  function chooseVertex(id) {
    if (state.mode === 'erase') { removeVertex(id); return; }
    if (state.selected === null) { state.selected = id; renderSelection(); }
    else if (state.selected === id) { state.selected = null; renderSelection(); }
    else addEdge(state.selected, id);
  }
  function removeVertex(id) {
    const b = board(); if (!b.nodes.some(p => p.id === id)) return;
    remember(); b.nodes = b.nodes.filter(p => p.id !== id); b.edges = b.edges.filter(e => !e.includes(id)); changed();
  }
  function removeEdge(key) {
    const [a, z] = key.split(':').map(Number), b = board();
    const index = b.edges.findIndex(([p, q]) => p === a && q === z || p === z && q === a);
    if (index < 0) return; remember(); b.edges.splice(index, 1); changed();
  }
  function placeVertices() {
    const b = board(), count = card().vertex_count;
    if (b.nodes.length >= count) return;
    remember();
    const points = [];
    if (count <= 14) {
      for (let i = 0; i < count; i++) points.push({ x: WIDTH / 2 + 220 * Math.cos(-Math.PI / 2 + 2 * Math.PI * i / count), y: HEIGHT / 2 + 180 * Math.sin(-Math.PI / 2 + 2 * Math.PI * i / count) });
    } else {
      const cols = Math.ceil(Math.sqrt(count * 1.5)), rows = Math.ceil(count / cols);
      for (let i = 0; i < count; i++) points.push({ x: 45 + (WIDTH - 90) * (i % cols) / Math.max(1, cols - 1), y: 40 + (HEIGHT - 80) * Math.floor(i / cols) / Math.max(1, rows - 1) });
    }
    while (b.nodes.length < count) {
      let candidate = points[b.nodes.length];
      let bestDistance = -1;
      for (const p of points) {
        const distance = b.nodes.length ? Math.min(...b.nodes.map(q => Math.hypot(q.x - p.x, q.y - p.y))) : 1000;
        if (distance > bestDistance) { bestDistance = distance; candidate = p; }
      }
      b.nodes.push({ id: b.nextId++, ...candidate });
    }
    changed();
  }
  function undo(redo = false) {
    endGesture(true); state.lastTap = null;
    const b = board(), source = redo ? b.redo : b.undo, dest = redo ? b.undo : b.redo;
    if (!source.length) { renderBoard(); return; }
    const current = snapshot(), previous = source.pop();
    const topology = s => JSON.stringify([s.nodes.map(p => p.id), s.edges]);
    dest.push(current); loadSnapshot(previous); changed(topology(current) !== topology(previous));
  }
  function clearBoard() {
    const b = board(); if (!b.nodes.length) return;
    remember(); b.nodes = []; b.edges = []; b.nextId = 0; changed();
  }
  function pointerDown(event) {
    if (!card() || event.button > 0 || event.isPrimary === false || state.pointer) return;
    const point = pointFromEvent(event), vertex = event.target.closest && event.target.closest('[data-node]');
    const id = vertex ? Number(vertex.getAttribute('data-node')) : nearest(point, event.pointerType === 'touch');
    const edge = event.target.closest && event.target.closest('[data-edge]');
    const edgeKey = id === null ? (edge ? edge.getAttribute('data-edge') : nearestEdge(point)) : null;
    state.pointer = { id: event.pointerId, node: id, edge: edgeKey, start: point,
      cx: event.clientX, cy: event.clientY, moved: false, before: snapshot(), selectedBefore: state.selected,
      touch: event.pointerType === 'touch', pointerType: event.pointerType || 'mouse', target: null,
      ids: id !== null ? [id] : edgeKey ? edgeKey.split(':').map(Number) : [] };
    const focus = id !== null ? $('nodeLayer').querySelector(`[data-node="${id}"]`)
      : edgeKey ? $('edgeLayer').querySelector(`[data-edge="${edgeKey}"]`) : $('board');
    if (focus) focus.focus({ preventScroll: true });
    if (id === null && !edgeKey) state.lastTap = null;
    if ($('board').setPointerCapture) $('board').setPointerCapture(event.pointerId);
    event.preventDefault();
  }
  function updateGesture(event) {
    const pointer = state.pointer;
    if (!pointer || event.pointerId !== pointer.id) return;
    const p = pointFromEvent(event);
    if (Math.hypot(event.clientX - pointer.cx, event.clientY - pointer.cy) > 6) pointer.moved = true;
    if (!pointer.moved) return;
    state.lastTap = null;
    if (state.mode !== 'connect' || !pointer.ids.length) return;
    const original = pointer.before.nodes.filter(v => pointer.ids.includes(v.id));
    if (original.length !== pointer.ids.length) { endGesture(true); renderBoard(); return; }
    let dx = p.x - pointer.start.x, dy = p.y - pointer.start.y;
    dx = Math.max(26 - Math.min(...original.map(v => v.x)), Math.min(dx, WIDTH - 26 - Math.max(...original.map(v => v.x))));
    dy = Math.max(26 - Math.min(...original.map(v => v.y)), Math.min(dy, HEIGHT - 26 - Math.max(...original.map(v => v.y))));
    state.selected = null;
    const b = board();
    b.nodes = pointer.before.nodes.map(v => pointer.ids.includes(v.id) ? { ...v, x: v.x + dx, y: v.y + dy } : { ...v });
    pointer.target = pointer.node === null ? null : nearest(p, pointer.touch, pointer.node);
    if (pointer.node !== null) {
      const origin = original[0], ghost = $('ghostEdge');
      if (pointer.target !== null) b.nodes = pointer.before.nodes.map(v => ({ ...v }));
      const destination = b.nodes.find(v => v.id === (pointer.target === null ? pointer.node : pointer.target));
      ghost.setAttribute('x1', origin.x); ghost.setAttribute('y1', origin.y);
      ghost.setAttribute('x2', destination.x); ghost.setAttribute('y2', destination.y); ghost.removeAttribute('hidden');
    }
    $('board').classList.add('dragging'); renderBoard();
  }
  function pointerMove(event) {
    if (!state.pointer || event.pointerId !== state.pointer.id) return;
    updateGesture(event);
    event.preventDefault();
  }
  function tapEntity(p, event) {
    const identity = p.node !== null ? `node:${p.node}` : p.edge ? `edge:${p.edge}` : null;
    if (!identity) { state.lastTap = null; return; }
    const time = performance.now(), last = state.lastTap;
    if (last && last.identity === identity && last.pointerType === p.pointerType && time - last.time <= 420
      && Math.hypot(event.clientX - last.x, event.clientY - last.y) <= 24) {
      state.lastTap = null;
      if (p.node !== null) removeVertex(p.node); else removeEdge(p.edge);
      $('board').focus({ preventScroll: true });
    } else {
      state.lastTap = { identity, time, x: event.clientX, y: event.clientY, pointerType: p.pointerType };
      if (p.node !== null) chooseVertex(p.node);
    }
  }
  function pointerUp(event) {
    if (!state.pointer || event.pointerId !== state.pointer.id) return;
    // The final release may arrive without an intervening pointermove.
    updateGesture(event);
    const p = state.pointer; if (!p) return;
    endGesture(false);
    const point = pointFromEvent(event);
    if (p.moved) {
      state.lastTap = null;
      if (state.mode === 'connect' && p.node !== null && p.target !== null) {
        loadSnapshot(p.before); addEdge(p.node, p.target); renderBoard();
      } else if (state.mode === 'connect' && p.ids.length && JSON.stringify(board().nodes) !== JSON.stringify(p.before.nodes)) {
        remember(p.before); changed(false);
      } else renderBoard();
    } else if (state.mode === 'erase') {
      if (p.node !== null) removeVertex(p.node); else if (p.edge) removeEdge(p.edge);
    } else if (p.node !== null || p.edge) tapEntity(p, event);
    else {
      state.selected = null; renderSelection();
      if (point.x >= 0 && point.x <= WIDTH && point.y >= 0 && point.y <= HEIGHT) addVertex(point);
    }
    event.preventDefault();
  }
  function pointerCancel(event) {
    if (event && state.pointer && event.pointerId !== state.pointer.id) return;
    endGesture(true); state.lastTap = null; if (card()) renderBoard();
  }
  function doubleClick(event) {
    // Semantic pointer taps support both mouse and touch even after SVG redraws.
    // A native dblclick after the second tap must not delete another element.
    event.preventDefault(); event.stopPropagation();
  }
  function boardKeyboard(event) {
    if (!card()) return;
    const vertex = event.target.closest && event.target.closest('[data-node]'), edge = event.target.closest && event.target.closest('[data-edge]');
    if (event.key === 'Escape') { pointerCancel(); state.selected = null; renderBoard(); event.preventDefault(); return; }
    if ((event.key === 'Delete' || event.key === 'Backspace') && (vertex || edge)) {
      if (vertex) removeVertex(Number(vertex.getAttribute('data-node'))); else removeEdge(edge.getAttribute('data-edge'));
      $('board').focus(); event.preventDefault(); return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && vertex) {
      pointerCancel();
      chooseVertex(Number(vertex.getAttribute('data-node'))); event.preventDefault(); return;
    }
    if (state.mode === 'erase' && (event.key === 'Enter' || event.key === ' ') && edge) { removeEdge(edge.getAttribute('data-edge')); event.preventDefault(); return; }
    if (vertex && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      pointerCancel();
      const id = Number(vertex.getAttribute('data-node')), target = board().nodes.find(p => p.id === id), step = event.shiftKey ? 30 : 10;
      if (target) {
        const next = clampPoint({ x: target.x + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0), y: target.y + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0) });
        if (next.x !== target.x || next.y !== target.y) { remember(); Object.assign(target, next); changed(false); }
      }
      event.preventDefault();
    }
  }

  function differenceMessage(result) {
    const differences = result.differences;
    const first = field => differences.find(d => d.field === field);
    let d = first('vertex_count');
    if (d) return `Punktów: ${d.actual}. Potrzebujesz dokładnie ${d.expected}.`;
    d = first('edge_count');
    if (d) return `Patyczków: ${d.actual}. Potrzebujesz dokładnie ${d.expected}.`;
    if (first('connected')) return 'Połącz wszystkie punkty w jedną całość.';
    d = first('simple_cycle_count');
    if (d) return `Cykli prostych: ${num(d.actual)}. Cel: ${num(d.expected)}. Zmień połączenia i spróbuj ponownie.`;
    d = first('trail_counts');
    if (d) return `Szlaków długości ${d.length} jest ${num(d.actual)}, a potrzebujesz ${num(d.expected)}. Zmień połączenia; w kolumnie „Twój” zobaczysz bieżące wyniki.`;
    return 'Sprawdź połączenia i porównaj liczby szlaków oraz cykli z kartą.';
  }
  function showCheckResult(result) {
    const b = board(), c = card();
    if (!result.correct) { feedback('Jeszcze nie — popraw graf', differenceMessage(result)); return; }
    const index = result.matchingSolutionIndex;
    b.solved = true;
    if (index < 0) {
      feedback('Graf spełnia warunki zadania', 'Tego typu grafu brakuje w katalogu odpowiedzi wczytanej talii. Lista rozwiązań w JSON-ie wymaga ponownego sprawdzenia.');
    } else {
      const alreadyFound = b.found.has(index); b.found.add(index);
      const all = b.found.size === c.solutions.length;
      let title = 'Zgadza się!';
      let message = 'Graf spełnia wszystkie warunki zadania.';
      if (c.solutions.length > 1) {
        title = all ? 'Wszystkie rozwiązania znalezione!' : alreadyFound ? 'Ten typ grafu już masz' : 'Nowe rozwiązanie!';
        message = alreadyFound && !all ? 'Graf jest poprawny, ale zmiana rysunku nie daje nowego typu. Poszukaj innych połączeń.'
          : `Znalezione różne typy: ${b.found.size} z ${c.solutions.length}.` + (all ? '' : ' Wyczyść planszę i poszukaj kolejnego.');
      }
      if (b.hintUsed) message += ' W tym zadaniu korzystano z podglądu odpowiedzi.';
      feedback(title, message, true);
    }
    renderChallenge(); renderNavigation();
    if (!$('solutionsPanel').hidden) renderSolutions();
  }
  function calculate(checking) {
    if (!card()) return;
    cancelCalculation();
    const task = state.task, revision = state.revision, targetId = card().id, input = graphInput(), target = card();
    state.busy = true; state.analysis = null; state.showCounts = true;
    $('check').disabled = true; $('check').textContent = checking ? 'Sprawdzanie…' : 'Liczenie…';
    $('countStatus').textContent = checking ? 'Sprawdzam szlaki, cykle i typ grafu…' : 'Liczenie…';
    $('countStatus').className = 'count-status'; renderSignature(); renderCounters();
    let timer = null, completed = false;
    function finish(error, result) {
      if (completed) return; completed = true; clearTimeout(timer);
      if (state.deadline === timer) state.deadline = null;
      if (task !== state.task || revision !== state.revision || !card() || card().id !== targetId) return;
      if (state.worker) state.worker.terminate(); state.worker = null; state.busy = false;
      $('check').disabled = false; $('check').textContent = 'Sprawdź graf →';
      if (error) {
        state.analysis = null; renderSignature(); renderCounters();
        $('countStatus').className = 'count-status error';
        $('countStatus').textContent = error.code === 'BUDGET'
          ? 'Obliczenia przekroczyły limit tej przeglądarki. Wynik nie został sprawdzony; żadne szlaki nie zostały pominięte w ocenie.'
          : `Nie udało się dokończyć obliczeń: ${error.message}`;
        if (checking) feedback('Nie udało się sprawdzić grafu', 'Obliczenia nie zakończyły się. Spróbuj prostszego układu lub wyłącz liczenie na bieżąco.');
        return;
      }
      state.analysis = checking ? result.analysis : result;
      $('countStatus').textContent = '';
      renderSignature(); renderCounters();
      if (checking) showCheckResult(result);
    }
    const payload = { checking, n: input.n, edges: input.edges, target, maxStates: 2000000 };
    function fallback() {
      // Older or restricted browsers still work, under a smaller synchronous budget.
      state.timer = setTimeout(() => {
        if (task !== state.task || revision !== state.revision) return;
        try {
          const options = { maxStates: 250000 };
          finish(null, checking ? E.checkGraph(target, input.n, input.edges, options) : E.analyzeGraph(input.n, input.edges, options));
        } catch (error) { finish(error); }
      }, 20);
    }
    try {
      if (typeof Worker === 'undefined') { fallback(); return; }
      state.worker = new Worker(new URL('graph_worker.js', ASSET_BASE));
      state.worker.onmessage = event => finish(event.data.ok ? null : event.data.error, event.data.result);
      state.worker.onerror = () => {
        if (task !== state.task) return;
        if (state.worker) state.worker.terminate(); state.worker = null; fallback();
      };
      timer = setTimeout(() => finish({ code: 'BUDGET', message: 'Przekroczono czas obliczeń.' }), 15000);
      state.deadline = timer;
      state.worker.postMessage(payload);
    } catch (error) { fallback(); }
  }
  function solutionPositions(c, solution) {
    return solution.positions || Array.from({ length: c.vertex_count }, (_, i) => [0.5 + 0.4 * Math.cos(-Math.PI / 2 + i * Math.PI * 2 / c.vertex_count), 0.5 + 0.4 * Math.sin(-Math.PI / 2 + i * Math.PI * 2 / c.vertex_count)]);
  }
  function solutionSVG(c, solution, index) {
    const titleId = `solution-title-${index}`, descriptionId = `solution-description-${index}`;
    const svg = node('svg', { viewBox: '0 0 340 260', role: 'img', 'aria-labelledby': `${titleId} ${descriptionId}` });
    svg.append(node('title', { id: titleId }, `Rozwiązanie ${index + 1}: ${c.vertex_count} punktów i ${c.edge_count} krawędzi`));
    svg.append(node('desc', { id: descriptionId }, 'Punkty są ponumerowane od 1. Połączenia: ' + solution.edges.map(([a, b]) => `${a + 1} z ${b + 1}`).join('; ') + '. Numeracja nie zmienia typu grafu.'));
    const points = solutionPositions(c, solution).map(([x, y]) => [25 + 290 * x, 20 + 220 * y]);
    for (const [a, z] of solution.edges) svg.append(node('line', { x1: points[a][0], y1: points[a][1], x2: points[z][0], y2: points[z][1], stroke: '#183d30', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    for (const [x, y] of points) svg.append(node('circle', { cx: x, cy: y, r: 8, fill: '#33ad75', stroke: '#183d30', 'stroke-width': 2.5 }));
    return svg;
  }
  function renderSolutions() {
    const c = card(), b = board(), grid = $('solutionGrid'); grid.replaceChildren();
    $('solutionsHeading').textContent = `Wszystkie rozwiązania zadania ${state.index + 1} (${c.solutions.length})`;
    c.solutions.slice(0, state.solutionLimit).forEach((solution, index) => {
      const figure = html('figure', 'solution-figure'), caption = html('figcaption');
      caption.append(html('strong', '', `Rozwiązanie ${index + 1}`));
      if (b.found.has(index)) caption.append(html('span', 'found-label', '✓ Znalezione'));
      const button = html('button', 'outline', 'Ułóż na planszy'); button.type = 'button'; button.dataset.solution = String(index);
      button.addEventListener('click', () => copySolution(index));
      figure.append(caption, solutionSVG(c, solution, index), button); grid.append(figure);
    });
    if (state.solutionLimit < c.solutions.length) {
      const more = html('button', 'outline', `Pokaż kolejne rozwiązania (${Math.min(state.solutionLimit, c.solutions.length)} z ${c.solutions.length})`);
      more.type = 'button'; more.addEventListener('click', () => { state.solutionLimit += 12; renderSolutions(); }); grid.append(more);
    }
  }
  function showSolutions(show = true) {
    if (!card()) return;
    $('solutionsPanel').hidden = !show;
    $('showSolutions').setAttribute('aria-expanded', String(show));
    $('showSolutions').textContent = show ? 'Ukryj rozwiązania' : 'Pokaż rozwiązania';
    if (show) {
      board().hintUsed = true; renderChallenge(); renderSolutions();
      $('solutionsHeading').setAttribute('tabindex', '-1'); $('solutionsHeading').focus({ preventScroll: true });
      $('solutionsHeading').scrollIntoView({ block: 'start', behavior: 'auto' });
    } else $('showSolutions').focus();
  }
  function copySolution(index) {
    const c = card(), b = board(), solution = c.solutions[index]; if (!solution) return;
    remember(); b.hintUsed = true;
    b.nodes = solutionPositions(c, solution).map(([x, y], i) => ({ id: i, x: 90 + 620 * x, y: 42 + 436 * y }));
    b.edges = solution.edges.map(e => [...e]); b.nextId = c.vertex_count;
    setMode('connect'); changed(); renderChallenge();
    feedback('Rozwiązanie na planszy', 'Możesz przesuwać punkty i sprawdzić jego szlaki oraz cykle. Podgląd nie jest zaliczany jako samodzielne odkrycie.');
    $('board').focus({ preventScroll: true });
    $('board').scrollIntoView({ block: 'center', behavior: 'auto' });
  }

  $('loadButton').addEventListener('click', () => $('fileInput').click());
  $('welcomeLoad').addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', event => importFile(event.target.files[0]));
  $('rulesButton').addEventListener('click', () => { $('rules').open = true; $('rules').querySelector('summary').focus(); $('rules').scrollIntoView({ block: 'start', behavior: 'auto' }); });
  $('cardSelect').addEventListener('change', event => selectCard(Number(event.target.value)));
  $('previous').addEventListener('click', () => selectCard(state.index - 1));
  $('next').addEventListener('click', () => selectCard(state.index + 1));
  $('nextAfterSuccess').addEventListener('click', () => selectCard(state.index + 1));
  $('random').addEventListener('click', () => {
    if (!state.deck || state.deck.cards.length < 2) return;
    const offset = 1 + Math.floor(Math.random() * (state.deck.cards.length - 1));
    selectCard((state.index + offset) % state.deck.cards.length);
  });
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
  $('placeVertices').addEventListener('click', placeVertices);
  $('clear').addEventListener('click', clearBoard);
  $('undo').addEventListener('click', () => undo(false));
  $('redo').addEventListener('click', () => undo(true));
  $('check').addEventListener('click', () => { pointerCancel(); calculate(true); });
  $('liveCounts').addEventListener('change', event => {
    state.live = event.target.checked;
    if (state.live) calculate(false);
    else { cancelCalculation(); state.analysis = null; state.showCounts = false; renderSignature(); renderCounters(); }
  });
  $('showSolutions').addEventListener('click', () => showSolutions($('solutionsPanel').hidden));
  $('hideSolutions').addEventListener('click', () => showSolutions(false));
  $('board').addEventListener('pointerdown', pointerDown);
  $('board').addEventListener('pointermove', pointerMove);
  $('board').addEventListener('pointerup', pointerUp);
  $('board').addEventListener('pointercancel', pointerCancel);
  $('board').addEventListener('lostpointercapture', event => { if (state.pointer) pointerCancel(event); });
  $('board').addEventListener('dblclick', doubleClick);
  $('board').addEventListener('keydown', boardKeyboard);
  document.addEventListener('keydown', event => {
    if (!card() || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
    if (event.key === 'Escape') { pointerCancel(); state.selected = null; renderBoard(); event.preventDefault(); }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { undo(event.shiftKey); event.preventDefault(); }
    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { undo(true); event.preventDefault(); }
  });
  window.addEventListener('resize', () => { if (card()) renderBoard(); });
  function isFileDrag(event) { return event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files'); }
  window.addEventListener('dragenter', event => { if (isFileDrag(event)) { event.preventDefault(); state.dragDepth++; $('dropCover').hidden = false; } });
  window.addEventListener('dragover', event => { if (isFileDrag(event)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('dragleave', event => { if (isFileDrag(event)) { state.dragDepth = Math.max(0, state.dragDepth - 1); if (!state.dragDepth) $('dropCover').hidden = true; } });
  window.addEventListener('drop', event => {
    if (!isFileDrag(event)) return;
    event.preventDefault(); state.dragDepth = 0; $('dropCover').hidden = true;
    importFile(event.dataTransfer.files[0]);
  });
  // A small public integration API; no graph configurations are embedded here.
  globalThis.GraphGameApp = Object.freeze({
    loadDeck,
    getCurrentGraph: () => card() ? JSON.parse(JSON.stringify(graphInput())) : null,
    getProgress: () => state.deck ? { cards: state.deck.cards.length, index: state.index,
      solved: [...state.boards.values()].filter(b => b.solved).length,
      found: Object.fromEntries([...state.boards.entries()].map(([key, b]) => [key, [...b.found]])) } : null
  });
  setMode('connect'); loadDefault();
})();
