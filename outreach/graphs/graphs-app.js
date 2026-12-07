(function () {
  'use strict';
  const ASSET_BASE = new URL('.', document.currentScript.src);
  const E = globalThis.GraphGameEngine;
  const I = globalThis.GraphGameI18n;
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const WIDTH = 800, HEIGHT = 520, MAX_FILE_BYTES = 20 * 1024 * 1024;
  const state = {
    deck: null, index: 0, boards: new Map(), mode: 'connect', selected: null,
    live: false, revision: 0, analysis: null, showCounts: false, worker: null,
    timer: null, deadline: null, task: 0, importToken: 0, pointer: null, busy: false,
    solutionLimit: 12, toastTimer: null, dragDepth: 0, lastTap: null,
    language: I.initialLanguage(location, (() => { try { return globalThis.localStorage; } catch (_) { return null; } })())
  };
  const messages = new Map();
  const t = (key, params) => I.tr(state.language, key, params);
  const word = (number, kind) => I.plural(state.language, number, kind);
  const message = (key, params = {}) => ({ key, params });
  function resolveMessage(ref) {
    if (Array.isArray(ref)) return ref.map(resolveMessage).join('');
    if (typeof ref === 'string') return ref ? t(ref) : '';
    if (!ref) return '';
    if (ref.key === '$error') return I.errorMessage(ref.params.error, state.language);
    const params = { ...ref.params };
    if (ref.key === 'loadedDeck' || ref.key === 'deckSummary') params.word = word(Number(params.n), 'tasks');
    if (ref.key === 'possibleSolutions') params.word = word(Number(params.n), 'solutions');
    for (const key of Object.keys(params)) if (typeof params[key] === 'number') params[key] = num(params[key]);
    return t(ref.key, params);
  }
  function setText(id, ref, params = {}) {
    const value = typeof ref === 'string' ? message(ref, params) : ref;
    if (ref) messages.set(id, value); else messages.delete(id);
    if ($(id)) $(id).textContent = ref ? resolveMessage(value) : '';
  }
  function uiError(key, params = {}) { const error = new Error(t(key, params)); error.uiKey = key; error.params = params; return error; }
  function pointLabel(index) {
    let result = '';
    for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) result = String.fromCharCode(65 + (value - 1) % 26) + result;
    return result;
  }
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
  function num(value) { return Number(value).toLocaleString(state.language === 'en' ? 'en-GB' : 'pl-PL'); }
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
  function toast(ref, params = {}) {
    clearTimeout(state.toastTimer); setText('toast', ref, params); $('toast').hidden = false;
    state.toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3300);
  }
  function setLoadStatus(ref = '', error = false) {
    setText('loadStatus', ref); $('loadStatus').className = 'load-status' + (error ? ' error' : '');
  }
  function feedback(title, body, success = false) {
    $('feedback').hidden = false; $('feedback').className = 'feedback' + (success ? '' : ' warning');
    setText('feedbackTitle', title); setText('feedbackText', body);
    $('feedbackIcon').textContent = success ? '✓' : '!';
    $('nextAfterSuccess').hidden = !success || state.index === state.deck.cards.length - 1;
  }
  function cancelCalculation() {
    clearTimeout(state.timer); state.timer = null; state.task += 1;
    clearTimeout(state.deadline); state.deadline = null;
    if (state.worker) state.worker.terminate(); state.worker = null; state.busy = false;
    $('check').disabled = false; setText('check', 'check');
    setText('countStatus', ''); $('countStatus').className = 'count-status';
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
      setText('countStatus', 'counting');
      state.timer = setTimeout(() => calculate(false), 180);
    }
  }
  function updateSignatureOverflow() {
    const scroll = $('signatureScroll'), hint = $('signatureScrollHint');
    if (scroll && hint) hint.hidden = scroll.scrollWidth <= scroll.clientWidth + 2;
  }
  function renderSignature() {
    const c = card(); if (!c) return;
    const head = $('signatureHead'), body = $('signatureBody'); head.replaceChildren(); body.replaceChildren();
    const columns = c.edge_count, header = html('tr'), first = html('th', '', t('length'));
    const values = [c.vertex_count, ...c.trail_counts, ...(state.showCounts && state.analysis ? [state.analysis.vertex_count, ...state.analysis.trail_counts] : [])];
    const digits = Math.max(1, ...values.map(value => num(value).length));
    const table = $('signatureTable');
    table.style.setProperty('--cols', columns + 1);
    table.style.setProperty('--cell-width', Math.max(28, digits * 17 + 10) + 'px');
    table.dataset.compact = String(columns + 1 >= 7);
    $('signatureColumns').replaceChildren(...Array.from({ length: columns + 2 }, () => html('col')));
    first.setAttribute('scope', 'col'); header.append(first);
    for (let k = 0; k <= columns; k++) {
      const th = html('th', '', String(k)); th.setAttribute('scope', 'col');
      th.setAttribute('title', t(k === 0 ? 'lengthZero' : k === 1 ? 'lengthOne' : 'trailLength', { n: k }));
      th.setAttribute('aria-label', th.getAttribute('title')); th.dataset.length = String(k); header.append(th);
    }
    head.append(header);
    const targetRow = html('tr', 'target-row'), currentRow = html('tr', 'current-row');
    targetRow.dataset.signatureRow = 'target'; currentRow.dataset.signatureRow = 'current';
    const targetLabel = html('th', '', t('target')), currentLabel = html('th', '', t('now'));
    targetLabel.setAttribute('scope', 'row'); currentLabel.setAttribute('scope', 'row'); currentLabel.setAttribute('id', 'actualHeading'); currentLabel.hidden = !state.showCounts;
    targetRow.append(targetLabel); currentRow.append(currentLabel); currentRow.hidden = !state.showCounts;
    for (let k = 0; k <= columns; k++) {
      const expected = k === 0 ? c.vertex_count : c.trail_counts[k - 1] || 0;
      const actual = !state.analysis ? null : k === 0 ? state.analysis.vertex_count : state.analysis.trail_counts[k - 1] || 0;
      const target = html('td', '', num(expected)); target.dataset.length = String(k); targetRow.append(target);
      const cell = html('td', 'actual-cell' + (actual === null ? '' : actual === expected ? ' match good' : ' miss off'), actual === null ? '—' : num(actual));
      cell.dataset.length = String(k); cell.setAttribute('aria-label', actual === null ? t('notCounted') : t('yourGraph', { n: num(actual) })); currentRow.append(cell);
    }
    body.append(targetRow, currentRow);
    if ($('longerTrails')) {
      const longer = state.analysis ? state.analysis.trail_counts.slice(columns).reduce((a, b) => a + b, 0) : null;
      $('longerTrails').textContent = t('longerTrails') + (state.showCounts ? t('longerActual', { n: longer === null ? '—' : num(longer) }) : '');
    }
    const cycleValue = $('targetCycles'); cycleValue.textContent = num(c.simple_cycle_count);
    if (state.showCounts && state.analysis) cycleValue.append(html('span', 'current-cycles', t('yourCount', { n: num(state.analysis.simple_cycle_count) })));
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(updateSignatureOverflow);
    else updateSignatureOverflow();
  }
  function renderChallenge() {
    const c = card(), b = board();
    setText('cardNumber', 'taskNumber', { n: String(state.index + 1).padStart(2, '0'), total: state.deck.cards.length });
    if ($('targetVertices')) $('targetVertices').textContent = num(c.vertex_count);
    if ($('verticesWord')) $('verticesWord').textContent = word(c.vertex_count, 'vertices');
    $('cyclesWord').textContent = word(c.simple_cycle_count, 'cycles');
    if ($('targetEdges')) $('targetEdges').textContent = num(c.edge_count);
    if ($('sticksWord')) $('sticksWord').textContent = word(c.edge_count, 'edges');
    setText('solutionCount', 'possibleSolutions', { n: c.solutions.length });
    const found = [message('foundProgress', { n: b.found.size, total: c.solutions.length })];
    if (b.hintUsed) found.push(message('previewSuffix'));
    setText('foundCount', found);
    $('solvedBadge').hidden = !b.solved; setText('solvedBadge', b.hintUsed ? 'solvedWithPreview' : 'solved');
    if ($('solutions-count')) $('solutions-count').textContent = '(' + num(c.solutions.length) + ')';
    renderSignature();
  }
  function renderDeckInfo() {
    if (!state.deck) return;
    setText('deckInfo', 'deckSummary', { n: state.deck.cards.length });
    setText('catalogueNote', 'catalogueNote', { cards: state.deck.cards.length, solutions: state.deck.cards.reduce((n, c) => n + c.solutions.length, 0) });
    if ($('deckInfo')) $('deckInfo').title = t('deckSummary', { n: num(state.deck.cards.length), word: word(state.deck.cards.length, 'tasks') });
  }
  function renderNavigation() {
    const options = $('cardSelect').options;
    state.deck.cards.forEach((c, i) => {
      const b = state.boards.get(c.id), solved = b && b.solved;
      options[i].textContent = (solved ? '✓ ' : '') + t('taskOption', { n: String(i + 1).padStart(2, '0'), points: c.vertex_count, pointWord: word(c.vertex_count, 'points'), edges: c.edge_count, edgeWord: word(c.edge_count, 'edges') });
    });
    $('cardSelect').value = String(state.index); $('previous').disabled = state.index === 0;
    $('next').disabled = state.index === state.deck.cards.length - 1;
    if ($('random')) $('random').disabled = state.deck.cards.length < 2;
    const solved = [...state.boards.values()].filter(b => b.solved).length;
    setText('progressText', 'solvedProgress', { n: solved, total: state.deck.cards.length });
    if ($('progressFill')) $('progressFill').style.width = `${100 * solved / state.deck.cards.length}%`;
  }
  function renderMode() {
    document.querySelectorAll('[data-mode]').forEach(button => {
      const active = button.dataset.mode === state.mode;
      button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    $('board').setAttribute('class', 'mode-' + state.mode);
    setText('boardHint', state.mode === 'erase' ? 'eraseHint' : 'gestures');
  }
  function setMode(mode) {
    endGesture(true);
    state.mode = mode === 'erase' ? 'erase' : 'connect'; state.selected = null; state.lastTap = null;
    renderMode(); if (card()) renderBoard();
  }
  function setLanguage(language) {
    if (language !== 'pl' && language !== 'en') return;
    endGesture(true); state.lastTap = null; state.language = language;
    try { if (globalThis.localStorage) globalThis.localStorage.setItem(I.STORAGE_KEY, language); } catch (_) {}
    I.apply(document, language);
    if ($('printLink')) $('printLink').setAttribute('href', new URL('../../Karty_grafy.html?lang=' + language, ASSET_BASE).href);
    document.querySelectorAll('[data-language-link]').forEach(link => {
      const href = link.getAttribute('href'); if (!href) return;
      const url = new URL(href, ASSET_BASE); url.searchParams.set('lang', language); link.setAttribute('href', url.href);
    });
    renderMode();
    if (card()) { renderDeckInfo(); renderNavigation(); renderChallenge(); renderBoard(); renderCounters(); if (!$('solutionsPanel').hidden) renderSolutions(); }
    for (const [id, ref] of messages) if ($(id)) $(id).textContent = resolveMessage(ref);
    if (typeof CustomEvent !== 'undefined') document.dispatchEvent(new CustomEvent('outreach:language', { detail: { lang: language } }));
  }
  function selectCard(index) {
    if (!state.deck || index < 0 || index >= state.deck.cards.length) return;
    endGesture(true); state.lastTap = null;
    cancelCalculation(); state.revision += 1; state.index = index; state.selected = null; state.pointer = null;
    state.analysis = null; state.showCounts = state.live; state.solutionLimit = 12;
    $('ghostEdge').setAttribute('hidden', ''); $('feedback').hidden = true; $('solutionsPanel').hidden = true;
    if ($('solutionsDetails')) $('solutionsDetails').open = false;
    $('showSolutions').setAttribute('aria-expanded', 'false');
    setText($('solutionsLabel') ? 'solutionsLabel' : 'showSolutions', $('solutionsDetails') ? 'exampleSolutions' : 'showSolutions');
    renderNavigation(); renderChallenge(); renderBoard(); renderCounters();
    if (state.live) calculate(false);
  }
  function loadDeck(raw, filename = 'graphs.json') {
    const validated = E.validateDeck(raw); // A rejected import leaves the existing board and progress untouched.
    endGesture(false); state.lastTap = null;
    cancelCalculation(); state.importToken += 1; state.deck = validated; state.boards = new Map(); state.index = 0;
    state.revision += 1; state.selected = null; state.pointer = null;
    const options = $('cardSelect'); options.replaceChildren();
    validated.cards.forEach((c, i) => { const option = html('option'); option.value = String(i); options.append(option); });
    $('welcome').hidden = true; $('game').hidden = false; setLoadStatus(); renderDeckInfo(); selectCard(0);
    return validated.cards.length;
  }
  async function importFile(file) {
    if (!file) return;
    const token = ++state.importToken;
    try {
      if (file.size > MAX_FILE_BYTES) throw uiError('fileTooLarge');
      const source = await file.text(); if (token !== state.importToken) return;
      const value = JSON.parse(source.replace(/^\uFEFF/, ''));
      const count = loadDeck(value, file.name);
      toast('loadedDeck', { n: count });
    } catch (error) {
      if (token !== state.importToken) return;
      setLoadStatus(error instanceof SyntaxError ? message('invalidJSON') : message('$error', { error }), true);
    } finally { $('fileInput').value = ''; }
  }
  async function loadDefault() {
    setText('welcomeNote', 'loadingDeck');
    if (location.protocol === 'file:') { setText('welcomeNote', 'localFileHint'); return; }
    const token = state.importToken;
    try {
      const response = await fetch(new URL('graphs.json', ASSET_BASE), { cache: 'no-cache', credentials: 'same-origin' });
      if (!response.ok) throw uiError('configurationHTTP', { status: response.status });
      const raw = await response.text(); if (token !== state.importToken) return;
      if (raw.length > MAX_FILE_BYTES) throw uiError('deckTooLarge');
      loadDeck(JSON.parse(raw.replace(/^\uFEFF/, '')));
    } catch (error) {
      if (token !== state.importToken) return;
      setText('welcomeNote', 'defaultLoadFailure');
      setLoadStatus(error instanceof SyntaxError ? message('invalidJSON') : message('$error', { error }), true);
    }
  }

  function boardMetrics() {
    const rect = $('board').getBoundingClientRect();
    const width = Math.max(54, rect.width || WIDTH), height = Math.max(54, rect.height || HEIGHT);
    return { rect, width, height, sx: (width - 52) / (WIDTH - 52), sy: (height - 52) / (HEIGHT - 52) };
  }
  function project(p, metrics = boardMetrics()) { return { x: 26 + (p.x - 26) * metrics.sx, y: 26 + (p.y - 26) * metrics.sy }; }
  function pointFromEvent(event) {
    const m = boardMetrics();
    return { x: 26 + (event.clientX - m.rect.left - 26) / m.sx, y: 26 + (event.clientY - m.rect.top - 26) / m.sy };
  }
  function insideBoard(event) {
    const { rect, width, height } = boardMetrics();
    return event.clientX >= rect.left && event.clientX <= rect.left + width && event.clientY >= rect.top && event.clientY <= rect.top + height;
  }
  function clampPoint(p) { return { x: Math.max(26, Math.min(WIDTH - 26, p.x)), y: Math.max(26, Math.min(HEIGHT - 26, p.y)) }; }
  function nearest(p, touch = false, ignore = null) {
    const metrics = boardMetrics(), target = project(p, metrics);
    let best = null, distance = touch ? 28 : 23;
    for (const v of board().nodes) {
      if (v.id === ignore) continue;
      const q = project(v, metrics), d = Math.hypot(q.x - target.x, q.y - target.y);
      if (d < distance) { best = v.id; distance = d; }
    }
    return best;
  }
  function nearestEdge(p) {
    const b = board(), metrics = boardMetrics(), target = project(p, metrics), points = new Map(b.nodes.map(v => [v.id, project(v, metrics)]));
    let best = null, distance = 22;
    for (const [a, z] of b.edges) {
      const u = points.get(a), v = points.get(z), dx = v.x - u.x, dy = v.y - u.y;
      const t = Math.max(0, Math.min(1, ((target.x - u.x) * dx + (target.y - u.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(target.x - u.x - t * dx, target.y - u.y - t * dy);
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
  function pointAria(index, selected) {
    return t(state.mode === 'erase' ? 'pointEraseAria' : 'pointAria', { n: pointLabel(index), selected: selected ? t('selectedSuffix') : '' });
  }
  function renderBoard() {
    const b = board(); if (!b) return;
    const metrics = boardMetrics(); $('board').setAttribute('viewBox', `0 0 ${metrics.width} ${metrics.height}`);
    const background = $('board').querySelector('.board-background');
    if (background) { background.setAttribute('width', metrics.width); background.setAttribute('height', metrics.height); }
    const focus = focusedGraphItem(), vertices = new Map(b.nodes.map(p => [p.id, project(p, metrics)]));
    const edges = $('edgeLayer'), nodes = $('nodeLayer'); edges.replaceChildren(); nodes.replaceChildren();
    for (const [a, z] of b.edges) {
      const p = vertices.get(a), q = vertices.get(z), key = [a, z].sort((x, y) => x - y).join(':');
      const group = node('g', { class: 'edge-group' + (state.pointer && state.pointer.moved && state.pointer.edge === key ? ' dragging' : ''), 'data-edge': key, tabindex: 0, role: 'button',
        'aria-label': t(state.mode === 'erase' ? 'edgeEraseAria' : 'edgeAria', { a: pointLabel(b.nodes.findIndex(v => v.id === a)), b: pointLabel(b.nodes.findIndex(v => v.id === z)) }) });
      group.append(node('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'graph-edge' }), node('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'edge-hit' }));
      edges.append(group);
    }
    b.nodes.forEach((v, i) => {
      const p = vertices.get(v.id), dragging = state.pointer && state.pointer.moved && state.pointer.ids.includes(v.id);
      const target = state.pointer && state.pointer.target === v.id;
      const group = node('g', { class: 'vertex-group' + (state.selected === v.id ? ' selected' : '') + (dragging ? ' dragging' : '') + (target ? ' connection-target' : ''), 'data-node': v.id, tabindex: 0, role: 'button', 'aria-pressed': String(state.selected === v.id), 'aria-label': pointAria(i, state.selected === v.id) });
      group.append(node('circle', { cx: p.x, cy: p.y, r: 23, class: 'vertex-hit' }), node('circle', { cx: p.x, cy: p.y, r: 15, class: 'vertex' }), node('text', { x: p.x, y: p.y, class: 'node-label', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'aria-hidden': 'true' }, pointLabel(i)));
      nodes.append(group);
    });
    $('boardEmpty').hidden = b.nodes.length > 0;
    $('placeVertices').hidden = b.nodes.length >= card().vertex_count;
    setText('placeVertices', b.nodes.length ? 'placeRemaining' : 'placeVertices');
    $('undo').disabled = !b.undo.length; $('redo').disabled = !b.redo.length; $('clear').disabled = !b.nodes.length;
    if (focus.node !== null && focus.node !== undefined) {
      const target = nodes.querySelector(`[data-node="${focus.node}"]`); if (target) target.focus({ preventScroll: true });
    } else if (focus.edge) { const target = edges.querySelector(`[data-edge="${focus.edge}"]`); if (target) target.focus({ preventScroll: true }); }
  }
  function renderCounters() {
    const b = board(), c = card(); if (!b || !c) return;
    $('remainingVertices').replaceChildren(html('strong', '', num(c.vertex_count - b.nodes.length)), html('span', 'resource-total', ' / ' + num(c.vertex_count)));
    $('remainingEdges').replaceChildren(html('strong', '', num(c.edge_count - b.edges.length)), html('span', 'resource-total', ' / ' + num(c.edge_count)));
    $('remainingVertices').setAttribute('aria-label', t('remainingPointsValue', { n: c.vertex_count - b.nodes.length, total: c.vertex_count }));
    $('remainingEdges').setAttribute('aria-label', t('remainingEdgesValue', { n: c.edge_count - b.edges.length, total: c.edge_count }));
    $('remainingVertices').classList.toggle('complete', b.nodes.length === c.vertex_count);
    $('remainingEdges').classList.toggle('complete', b.edges.length === c.edge_count);
    setText('connectivity', state.analysis && b.nodes.length > 1 ? state.analysis.connected ? 'connected' : 'connectAll' : '');
    $('connectivity').classList.toggle('complete', !!state.analysis && state.analysis.connected && b.nodes.length === c.vertex_count);
  }
  function renderSelection() {
    $('nodeLayer').querySelectorAll('[data-node]').forEach((group, i) => {
      const selected = Number(group.getAttribute('data-node')) === state.selected;
      group.classList.toggle('selected', selected); group.setAttribute('aria-pressed', String(selected)); group.setAttribute('aria-label', pointAria(i, selected));
    });
  }
  function addVertex(point) {
    const b = board(), c = card();
    if (b.nodes.length >= c.vertex_count) { toast('pointLimit'); return; }
    remember(); b.nodes.push({ id: b.nextId++, ...clampPoint(point) }); changed();
  }
  function addEdge(a, z) {
    const b = board();
    if (a === z) { state.selected = null; renderBoard(); return; }
    if (b.edges.some(([p, q]) => p === a && q === z || p === z && q === a)) { state.selected = null; renderBoard(); toast('duplicateEdge'); return; }
    if (b.edges.length >= card().edge_count) { state.selected = null; renderBoard(); toast('edgeLimit'); return; }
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
      const from = project(origin), to = project(destination);
      ghost.setAttribute('x1', from.x); ghost.setAttribute('y1', from.y);
      ghost.setAttribute('x2', to.x); ghost.setAttribute('y2', to.y); ghost.removeAttribute('hidden');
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
      if (insideBoard(event)) addVertex(point);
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
    const differences = result.differences, first = field => differences.find(d => d.field === field);
    let d = first('vertex_count');
    if (d) return message('pointsDifference', { actual: d.actual, expected: d.expected });
    d = first('edge_count');
    if (d) return message('edgesDifference', { actual: d.actual, expected: d.expected });
    if (first('connected')) return message('connectedDifference');
    d = first('simple_cycle_count');
    if (d) return message('cyclesDifference', { actual: d.actual, expected: d.expected });
    d = first('trail_counts');
    if (d) return message('trailsDifference', { length: d.length, actual: d.actual, expected: d.expected });
    return message('differenceFallback');
  }
  function showCheckResult(result) {
    const b = board(), c = card();
    if (!result.correct) { feedback('incorrectTitle', differenceMessage(result)); return; }
    const index = result.matchingSolutionIndex;
    b.solved = true;
    if (index < 0) {
      feedback('missingSolutionTitle', 'missingSolution');
    } else {
      const alreadyFound = b.found.has(index); b.found.add(index);
      const all = b.found.size === c.solutions.length;
      let title = 'correctTitle', body = [message('correctMessage')];
      if (c.solutions.length > 1) {
        title = all ? 'allSolutionsFound' : alreadyFound ? 'alreadyFoundTitle' : 'newSolutionTitle';
        if (alreadyFound && !all) body = [message('alreadyFoundMessage')];
        else { body = [message('foundTypes', { n: b.found.size, total: c.solutions.length })]; if (!all) body.push(message('findAnother')); }
      }
      if (b.hintUsed) body.push(message('usedPreview'));
      feedback(title, body, true);
    }
    renderChallenge(); renderNavigation();
    if (!$('solutionsPanel').hidden) renderSolutions();
  }
  function calculate(checking) {
    if (!card()) return;
    cancelCalculation();
    const task = state.task, revision = state.revision, targetId = card().id, input = graphInput(), target = card();
    state.busy = true; state.analysis = null; state.showCounts = true;
    $('check').disabled = true; setText('check', checking ? 'checking' : 'counting');
    setText('countStatus', checking ? 'checkingDetails' : 'counting');
    $('countStatus').className = 'count-status'; renderSignature(); renderCounters();
    let timer = null, completed = false;
    function finish(error, result) {
      if (completed) return; completed = true; clearTimeout(timer);
      if (state.deadline === timer) state.deadline = null;
      if (task !== state.task || revision !== state.revision || !card() || card().id !== targetId) return;
      if (state.worker) state.worker.terminate(); state.worker = null; state.busy = false;
      $('check').disabled = false; setText('check', 'check');
      if (error) {
        state.analysis = null; renderSignature(); renderCounters();
        $('countStatus').className = 'count-status error';
        setText('countStatus', error.code === 'BUDGET' ? 'calculationBudget' : error.code === 'VALIDATION' ? message('$error', { error }) : 'calculationFailure');
        if (checking) feedback('checkFailureTitle', 'checkFailure');
        return;
      }
      state.analysis = checking ? result.analysis : result;
      setText('countStatus', '');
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
      timer = setTimeout(() => finish({ code: 'BUDGET', message: 'Calculation time limit exceeded.' }), 15000);
      state.deadline = timer;
      state.worker.postMessage(payload);
    } catch (error) { fallback(); }
  }
  function solutionPositions(c, solution) {
    return solution.positions || Array.from({ length: c.vertex_count }, (_, i) => [0.5 + 0.4 * Math.cos(-Math.PI / 2 + i * Math.PI * 2 / c.vertex_count), 0.5 + 0.4 * Math.sin(-Math.PI / 2 + i * Math.PI * 2 / c.vertex_count)]);
  }
  function solutionSVG(c, solution, index) {
    const titleId = `solution-title-${index}`, descriptionId = `solution-description-${index}`;
    const svg = node('svg', { class: 'mini-graph', viewBox: '0 0 340 260', role: 'img', 'aria-labelledby': `${titleId} ${descriptionId}` });
    svg.append(node('title', { id: titleId }, t('solutionTitle', { n: index + 1, points: c.vertex_count, edges: c.edge_count })));
    svg.append(node('desc', { id: descriptionId }, t('solutionDescription', { edges: solution.edges.map(([a, b]) => t('edgePair', { a: pointLabel(a), b: pointLabel(b) })).join('; ') })));
    const points = solutionPositions(c, solution).map(([x, y]) => [25 + 290 * x, 20 + 220 * y]);
    for (const [a, z] of solution.edges) svg.append(node('line', { x1: points[a][0], y1: points[a][1], x2: points[z][0], y2: points[z][1], stroke: '#367b54', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    points.forEach(([x, y], i) => {
      svg.append(node('circle', { cx: x, cy: y, r: 12, fill: '#17362b' }));
      svg.append(node('text', { x, y, fill: '#fff', 'font-size': 11, 'font-weight': 700, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'aria-hidden': 'true' }, pointLabel(i)));
    });
    return svg;
  }
  function renderSolutions() {
    const c = card(), b = board(), grid = $('solutionGrid'); grid.replaceChildren();
    setText('solutionsHeading', 'solutionsHeading', { n: state.index + 1, total: c.solutions.length });
    c.solutions.slice(0, state.solutionLimit).forEach((solution, index) => {
      const figure = html('figure', 'solution-figure solution-card'), caption = html('figcaption', 'solution-card-heading');
      caption.append(html('strong', '', t('solution', { n: index + 1 })));
      if (b.found.has(index)) caption.append(html('span', 'found-label current-badge', t('foundLabel')));
      const button = html('button', '', t('loadSolution')); button.type = 'button'; button.dataset.solution = String(index);
      button.addEventListener('click', () => copySolution(index));
      figure.append(caption, solutionSVG(c, solution, index), button); grid.append(figure);
    });
    if (state.solutionLimit < c.solutions.length) {
      const more = html('button', '', t('moreSolutions', { n: Math.min(state.solutionLimit, c.solutions.length), total: c.solutions.length }));
      more.type = 'button'; more.addEventListener('click', () => { state.solutionLimit += 12; renderSolutions(); }); grid.append(more);
    }
  }
  function showSolutions(show = true, focus = true) {
    if (!card()) return;
    $('solutionsPanel').hidden = !show;
    if ($('solutionsDetails')) $('solutionsDetails').open = show;
    $('showSolutions').setAttribute('aria-expanded', String(show));
    if ($('solutionsLabel')) setText('solutionsLabel', 'exampleSolutions');
    else setText('showSolutions', show ? 'hideSolutions' : 'showSolutions');
    if (show) {
      board().hintUsed = true; renderChallenge(); renderSolutions();
      if (focus) { $('solutionsHeading').setAttribute('tabindex', '-1'); $('solutionsHeading').focus({ preventScroll: true }); $('solutionsHeading').scrollIntoView({ block: 'start', behavior: 'auto' }); }
    } else if (focus) $('showSolutions').focus();
  }
  function copySolution(index) {
    const c = card(), b = board(), solution = c.solutions[index]; if (!solution) return;
    remember(); b.hintUsed = true;
    b.nodes = solutionPositions(c, solution).map(([x, y], i) => ({ id: i, x: 90 + 620 * x, y: 42 + 436 * y }));
    b.edges = solution.edges.map(e => [...e]); b.nextId = c.vertex_count;
    setMode('connect'); changed(); renderChallenge();
    feedback('solutionLoadedTitle', 'solutionLoaded');
    $('board').focus({ preventScroll: true }); $('board').scrollIntoView({ block: 'center', behavior: 'auto' });
  }

  $('loadButton').addEventListener('click', () => $('fileInput').click());
  $('welcomeLoad').addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', event => importFile(event.target.files[0]));
  if ($('rulesButton')) $('rulesButton').addEventListener('click', () => { $('rules').open = true; $('rules').querySelector('summary').focus(); $('rules').scrollIntoView({ block: 'start', behavior: 'auto' }); });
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
  if ($('solutionsDetails')) $('solutionsDetails').addEventListener('toggle', () => {
    const open = $('solutionsDetails').open;
    if (open !== !$('solutionsPanel').hidden) showSolutions(open, false);
  });
  else $('showSolutions').addEventListener('click', () => showSolutions($('solutionsPanel').hidden));
  if ($('hideSolutions')) $('hideSolutions').addEventListener('click', () => showSolutions(false));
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
  window.addEventListener('resize', () => { if (card()) renderBoard(); updateSignatureOverflow(); });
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
  ['pl', 'en'].forEach(language => $('lang-' + language).addEventListener('click', () => setLanguage(language)));
  if ($('restoreDefault')) $('restoreDefault').addEventListener('click', loadDefault);
  setLanguage(state.language); loadDefault();
})();
