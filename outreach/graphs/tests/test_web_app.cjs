/*
 * State/event tests for web/app.js with a deliberately small MOCK DOM.
 * Run: node tests/test_web_app.cjs
 *
 * This is NOT a browser, a rendering test, or evidence of real pointer-event
 * compatibility. It exercises application handlers and public state using
 * controlled geometry, timers and optional queued FakeWorker responses.
 * No npm packages or network access are required.
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const Engine = require(path.join(ROOT, 'graph_engine.js'));
const APP = fs.readFileSync(path.join(ROOT, 'graphs-app.js'), 'utf8');
const MARKUP = fs.readFileSync(path.join(ROOT, 'page.html'), 'utf8');
const ENGINE_SOURCE = fs.readFileSync(path.join(ROOT, 'graph_engine.js'), 'utf8');
const DECK = JSON.parse(fs.readFileSync(path.join(ROOT, 'graphs.json'), 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));

class MockEvents {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, callback) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(callback);
  }
  dispatchEvent(event) {
    if (!event.target) event.target = this;
    if (!event.preventDefault) event.preventDefault = function () { this.defaultPrevented = true; };
    if (!event.stopPropagation) event.stopPropagation = function () { this.propagationStopped = true; };
    event.currentTarget = this;
    for (const callback of [...(this.listeners.get(event.type) || [])]) callback(event);
    return !event.defaultPrevented;
  }
}

class MockElement extends MockEvents {
  constructor(tag, document, namespace = '') {
    super(); this.tagName = tag.toUpperCase(); this.localName = tag.toLowerCase();
    this.document = document; this.namespaceURI = namespace; this.attributes = new Map();
    this.children = []; this.parentNode = null; this._text = ''; this.style = {};
    this.value = ''; this.checked = false; this.disabled = false; this.files = [];
    this._captures = new Set(); this._svgHidden = undefined;
    this.dataset = new Proxy({}, {
      get: (_, key) => this.getAttribute('data-' + String(key).replace(/[A-Z]/g, c => '-' + c.toLowerCase())) ?? undefined,
      set: (_, key, value) => { this.setAttribute('data-' + String(key).replace(/[A-Z]/g, c => '-' + c.toLowerCase()), value); return true; }
    });
    this.classList = {
      contains: token => this.className.split(/\s+/).includes(token),
      toggle: (token, force) => {
        const values = new Set(this.className.split(/\s+/).filter(Boolean));
        const next = force === undefined ? !values.has(token) : !!force;
        if (next) values.add(token); else values.delete(token);
        this.className = [...values].join(' '); return next;
      },
      add: (...tokens) => { for (const token of tokens) this.classList.toggle(token, true); },
      remove: (...tokens) => { for (const token of tokens) this.classList.toggle(token, false); }
    };
  }
  get className() { return this.getAttribute('class') || ''; }
  set className(value) { this.setAttribute('class', value); }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
  set textContent(value) { this.replaceChildren(); this._text = String(value); }
  get options() { return this.children.filter(child => child.localName === 'option'); }
  get hidden() { return this.namespaceURI ? this._svgHidden : this.hasAttribute('hidden'); }
  set hidden(value) {
    // SVG has no reflected HTMLElement.hidden property. This catches accidental
    // use of an expando property instead of the real [hidden] attribute.
    if (this.namespaceURI) this._svgHidden = value;
    else this.toggleAttribute('hidden', !!value);
  }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === 'id') this.document.ids.set(String(value), this);
    if (name === 'disabled') this.disabled = true;
  }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  hasAttribute(name) { return this.attributes.has(name); }
  removeAttribute(name) { this.attributes.delete(name); if (name === 'disabled') this.disabled = false; }
  toggleAttribute(name, force) {
    const next = force === undefined ? !this.hasAttribute(name) : !!force;
    if (next) this.setAttribute(name, ''); else this.removeAttribute(name);
    return next;
  }
  appendChild(child) {
    if (child.parentNode) child.parentNode.children = child.parentNode.children.filter(c => c !== child);
    child.parentNode = this; this.children.push(child); return child;
  }
  append(...children) {
    for (const child of children) {
      if (typeof child === 'string') { const text = new MockElement('#text', this.document); text._text = child; this.appendChild(text); }
      else this.appendChild(child);
    }
  }
  replaceChildren(...children) {
    for (const child of this.children) child.parentNode = null;
    this.children = []; this._text = ''; this.append(...children);
  }
  matches(selector) {
    if (selector.startsWith('.')) return this.classList.contains(selector.slice(1));
    if (selector.startsWith('#')) return this.getAttribute('id') === selector.slice(1);
    const attribute = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(selector);
    if (attribute) return this.hasAttribute(attribute[1]) && (attribute[2] === undefined || this.getAttribute(attribute[1]) === attribute[2]);
    return this.localName === selector.toLowerCase();
  }
  querySelectorAll(selector) {
    const found = [];
    for (const child of this.children) {
      if (child.matches(selector)) found.push(child);
      found.push(...child.querySelectorAll(selector));
    }
    return found;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  closest(selector) { for (let node = this; node; node = node.parentNode) if (node.matches(selector)) return node; return null; }
  focus() { this.document.activeElement = this; }
  scrollIntoView() {}
  click() { if (!this.disabled) this.dispatchEvent({ type: 'click', target: this }); }
  getBoundingClientRect() { return { left: 0, top: 0, x: 0, y: 0, width: 800, height: 520, right: 800, bottom: 520 }; }
  setPointerCapture(id) { this._captures.add(id); }
  hasPointerCapture(id) { return this._captures.has(id); }
  releasePointerCapture(id) {
    if (this._captures.delete(id)) this.dispatchEvent({ type: 'lostpointercapture', pointerId: id, target: this });
  }
}

class MockDocument extends MockEvents {
  constructor(markup) {
    super(); this.ids = new Map(); this.root = new MockElement('document', this);
    this.activeElement = null;
    const stack = [this.root], voidTags = new Set(['meta', 'input', 'link', 'br', 'img', 'hr']);
    // This small tokenizer is only for the project's fixed page template. It
    // is not an HTML parser and is intentionally not used for untrusted input.
    for (const match of markup.matchAll(/<\/?([A-Za-z][\w:-]*)\b([^>]*?)>/g)) {
      const [token, tag, body] = match, lower = tag.toLowerCase();
      if (token.startsWith('</')) {
        const index = stack.findLastIndex(element => element.localName === lower);
        if (index > 0) stack.length = index;
        continue;
      }
      const namespace = lower === 'svg' || stack.at(-1).namespaceURI ? 'http://www.w3.org/2000/svg' : '';
      const element = new MockElement(lower, this, namespace);
      for (const a of body.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
        element.setAttribute(a[1], a[2] ?? a[3] ?? a[4] ?? '');
      }
      stack.at(-1).appendChild(element);
      if (!voidTags.has(lower) && !token.endsWith('/>')) stack.push(element);
    }
    this.body = this.root.querySelector('body');
  }
  getElementById(id) { const result = this.ids.get(id); assert.ok(result, `Mock template is missing #${id}`); return result; }
  createElement(tag) { return new MockElement(tag, this); }
  createElementNS(namespace, tag) { return new MockElement(tag, this, namespace); }
  querySelectorAll(selector) { return this.root.querySelectorAll(selector); }
}

function mockClock() {
  let now = 0, sequence = 0;
  const pending = new Map();
  return {
    setTimeout(callback, delay = 0) { const id = ++sequence; pending.set(id, { at: now + Number(delay), callback }); return id; },
    clearTimeout(id) { pending.delete(id); },
    advance(milliseconds) {
      const end = now + milliseconds;
      let executions = 0;
      while (true) {
        const due = [...pending].filter(([, task]) => task.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0]);
        if (!due.length) break;
        if (++executions > 10000) throw new Error('Mock timer loop did not settle.');
        const [id, task] = due[0]; pending.delete(id); now = task.at; task.callback();
      }
      now = end;
    }
  };
}

function harness({ workers = false } = {}) {
  const document = new MockDocument(MARKUP), clock = mockClock(), workerInstances = [];
  class FakeWorker {
    constructor(url) { this.url = url; this.terminated = false; workerInstances.push(this); }
    postMessage(payload) { this.payload = clone(payload); }
    terminate() { this.terminated = true; }
    answer() {
      const p = this.payload;
      let message;
      try {
        const result = p.checking ? Engine.checkGraph(p.target, p.n, p.edges, { maxStates: p.maxStates })
          : Engine.analyzeGraph(p.n, p.edges, { maxStates: p.maxStates });
        message = { ok: true, result };
      } catch (error) { message = { ok: false, error: { code: error.code, message: error.message } }; }
      // Intentionally deliver even after terminate(): queued stale messages
      // must be rejected by application task/revision/card guards.
      if (this.onmessage) this.onmessage({ data: message });
    }
  }
  const context = new MockEvents();
  Object.assign(context, {
    document, GraphGameEngine: Engine, console,
    location: { protocol: 'file:', href: 'file:///mock/Game_of_Graphs.html' },
    setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout,
    URL,
    Blob: class MockBlob { constructor(parts) { this.parts = parts; } },
    Worker: workers ? FakeWorker : undefined
  });
  context.window = context;
  vm.createContext(context);
  document.currentScript = {src: 'https://example.test/outreach/graphs/graphs-app.js'};
  vm.runInContext(APP, context, { filename: 'web/app.js' });
  const api = context.GraphGameApp, $ = id => document.getElementById(id);
  const emit = (element, type, extra = {}) => element.dispatchEvent({ type, target: element, ...extra });
  const click = id => { const element = typeof id === 'string' ? $(id) : id; assert.ok(!element.disabled, 'Click on a disabled mock control'); element.click(); };
  const pointer = (type, x, y, extra = {}) => emit($('board'), type, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0, ...extra });
  const pointClick = (x, y, extra = {}) => { pointer('pointerdown', x, y, extra); pointer('pointerup', x, y, extra); };
  const nodeElement = id => $('nodeLayer').querySelector(`[data-node="${id}"]`);
  const coordinates = id => {
    const circle = nodeElement(id).querySelector('.vertex');
    return [Number(circle.getAttribute('cx')), Number(circle.getAttribute('cy'))];
  };
  const select = index => { $('cardSelect').value = String(index); emit($('cardSelect'), 'change'); };
  const check = () => { click('check'); if (!workers) clock.advance(20); };
  const mode = value => click(document.querySelectorAll('[data-mode]').find(button => button.dataset.mode === value));
  const triangle = () => {
    pointClick(200, 150); pointClick(600, 150); pointClick(400, 400);
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      pointClick(...coordinates(a), { target: nodeElement(a) });
      pointClick(...coordinates(b), { target: nodeElement(b) });
    }
  };
  return { api, $, document, context, clock, workerInstances, emit, click, pointer,
    pointClick, nodeElement, coordinates, select, check, mode, triangle,
    graph: () => clone(api.getCurrentGraph()), progress: () => clone(api.getProgress()) };
}

const cases = [];
function test(name, fn) { cases.push([name, fn]); }

test('load 60 cyclic cards; create a triangle through pointer handlers; check via async fallback', () => {
  const h = harness();
  assert.equal(h.api.getCurrentGraph(), null);
  assert.equal(h.api.loadDeck(DECK), 60);
  assert.deepEqual(h.graph(), { n: 0, edges: [] });
  h.triangle();
  assert.equal(h.graph().n, 3); assert.equal(h.graph().edges.length, 3);
  h.check();
  assert.equal(h.progress().solved, 1);
  assert.deepEqual(h.progress().found[DECK.cards[0].id], [0]);
  assert.match(h.$('feedbackTitle').textContent, /Zgadza/);
});

test('deleting a vertex removes its incident edges; undo/redo restore consistent snapshots', () => {
  const h = harness(); h.api.loadDeck(DECK); h.triangle();
  const original = h.graph();
  h.emit(h.$('board'), 'dblclick', { clientX: 200, clientY: 150 });
  assert.deepEqual(h.graph(), { n: 2, edges: [[0, 1]] });
  h.click('undo'); assert.deepEqual(h.graph(), original);
  h.click('redo'); assert.equal(h.graph().n, 2);
  h.click('undo'); assert.deepEqual(h.graph(), original);
});

test('move and cancel do not change graph topology; ghost line uses the SVG hidden attribute', () => {
  const h = harness(); h.api.loadDeck(DECK); h.triangle();
  const original = h.graph(), before = h.coordinates(0);
  h.mode('move'); h.pointer('pointerdown', ...before, { target: h.nodeElement(0) });
  h.pointer('pointermove', before[0] + 35, before[1] + 40);
  h.pointer('pointerup', before[0] + 35, before[1] + 40);
  assert.deepEqual(h.graph(), original); assert.notDeepEqual(h.coordinates(0), before);
  h.click('undo'); assert.deepEqual(h.coordinates(0), before);
  h.mode('connect'); h.pointer('pointerdown', ...before, { target: h.nodeElement(0) });
  h.pointer('pointermove', 300, 240);
  assert.equal(h.$('ghostEdge').hasAttribute('hidden'), false);
  h.pointer('pointercancel', 300, 240);
  assert.equal(h.$('ghostEdge').hasAttribute('hidden'), true);
  assert.deepEqual(h.graph(), original);
});

test('structural edits terminate a gesture; a later move event cannot revive or crash it', () => {
  const h = harness(); h.api.loadDeck(DECK); h.triangle(); h.mode('move');
  h.pointer('pointerdown', 200, 150, { target: h.nodeElement(0) });
  h.pointer('pointermove', 230, 160);
  h.click('clear');
  assert.doesNotThrow(() => h.pointer('pointermove', 260, 200));
  h.pointer('pointerup', 260, 200);
  assert.deepEqual(h.graph(), { n: 0, edges: [] });
  h.mode('connect'); h.pointClick(350, 250); assert.equal(h.graph().n, 1);
});

test('vertex hit-area selects instead of adding a duplicate; an outside release ends empty-space gestures', () => {
  const h = harness(); h.api.loadDeck(DECK); h.pointClick(200, 150);
  h.pointClick(221, 150, { target: h.nodeElement(0) });
  assert.equal(h.graph().n, 1);
  h.pointClick(200, 150, { target: h.nodeElement(0) }); // Deselect.
  h.pointer('pointerdown', 500, 300);
  assert.equal(h.$('board').hasPointerCapture(1), true);
  h.pointer('pointerup', -200, -200);
  h.pointClick(500, 300); assert.equal(h.graph().n, 2);
});

test('drafts stay separate between cards and retain each card\'s undo stack', () => {
  const h = harness(); h.api.loadDeck(DECK); h.triangle(); const first = h.graph();
  h.select(1); assert.deepEqual(h.graph(), { n: 0, edges: [] });
  h.pointClick(300, 300); const second = h.graph();
  h.select(0); assert.deepEqual(h.graph(), first);
  h.select(1); assert.deepEqual(h.graph(), second);
  h.click('undo'); assert.deepEqual(h.graph(), { n: 0, edges: [] });
  h.select(0); assert.deepEqual(h.graph(), first);
});

test('invalid direct load and invalid file import preserve the current graph and progress', async () => {
  const h = harness(); h.api.loadDeck(DECK); h.triangle(); h.check();
  const before = h.graph(), progress = h.progress(), invalid = clone(DECK);
  invalid.rules.requires_cycle = false;
  assert.throws(() => h.api.loadDeck(invalid));
  assert.deepEqual(h.graph(), before); assert.deepEqual(h.progress(), progress);
  h.$('fileInput').files = [{ name: 'broken.json', size: 12, text: async () => '{not json' }];
  h.emit(h.$('fileInput'), 'change');
  // Host File.text() and the VM's await use different Promise realms. Let the
  // whole microtask queue settle instead of assuming a fixed number of jobs.
  await new Promise(resolve => setImmediate(resolve));
  assert.match(h.$('loadStatus').textContent, /JSON/);
  assert.deepEqual(h.graph(), before); assert.deepEqual(h.progress(), progress);
});

test('card 30: copied solutions require checking; repeated first type stays one; second makes two', () => {
  const h = harness(); h.api.loadDeck(DECK); h.select(29); h.click('showSolutions');
  const copy = index => h.click(h.$('solutionGrid').querySelector(`[data-solution="${index}"]`));
  copy(0); assert.deepEqual(h.progress().found[DECK.cards[29].id], []);
  h.check(); assert.deepEqual(h.progress().found[DECK.cards[29].id], [0]);
  copy(0); h.check(); assert.deepEqual(h.progress().found[DECK.cards[29].id], [0]);
  copy(1); h.check(); assert.deepEqual(h.progress().found[DECK.cards[29].id], [0, 1]);
  assert.match(h.$('feedbackTitle').textContent, /Wszystkie rozwiązania/);
  assert.match(h.$('foundCount').textContent, /2 \/ 2/);
  assert.match(h.$('foundCount').textContent, /podglądem/);
});

test('live counting updates counts but does not award an unchecked discovery', () => {
  const h = harness(); h.api.loadDeck(DECK); h.triangle();
  h.$('liveCounts').checked = true; h.emit(h.$('liveCounts'), 'change'); h.clock.advance(20);
  assert.equal(h.$('actualHeading').hidden, false);
  assert.match(h.$('connectivity').textContent, /Jedna całość/);
  assert.equal(h.progress().solved, 0);
  h.emit(h.$('board'), 'dblclick', { clientX: 400, clientY: 150 }); // Edge midpoint.
  h.clock.advance(200);
  assert.equal(h.graph().edges.length, 2);
  assert.equal(h.progress().solved, 0);
  h.$('liveCounts').checked = false; h.emit(h.$('liveCounts'), 'change');
  assert.equal(h.$('actualHeading').hidden, true);
});

test('queued stale worker response cannot solve an edited graph or stop the new calculation', () => {
  const h = harness({ workers: true }); h.api.loadDeck(DECK); h.triangle(); h.check();
  const stale = h.workerInstances.at(-1);
  h.emit(h.$('board'), 'dblclick', { clientX: 400, clientY: 150 }); h.check();
  const current = h.workerInstances.at(-1);
  assert.notEqual(current, stale); assert.equal(stale.terminated, true);
  stale.answer();
  assert.equal(h.progress().solved, 0); assert.equal(h.$('check').disabled, true);
  assert.equal(current.terminated, false);
  current.answer();
  assert.equal(h.progress().solved, 0); assert.equal(h.$('check').disabled, false);
  assert.match(h.$('feedbackTitle').textContent, /Jeszcze nie/);
});

test('queued worker response is ignored after changing cards or replacing the deck', () => {
  const h = harness({ workers: true }); h.api.loadDeck(DECK); h.triangle(); h.check();
  const cardStale = h.workerInstances.at(-1); h.select(1); cardStale.answer();
  assert.equal(h.progress().index, 1); assert.equal(h.progress().solved, 0);
  assert.deepEqual(h.graph(), { n: 0, edges: [] });
  h.select(0); h.check(); const deckStale = h.workerInstances.at(-1);
  h.api.loadDeck(DECK); deckStale.answer();
  assert.equal(h.progress().index, 0); assert.equal(h.progress().solved, 0);
  assert.deepEqual(h.graph(), { n: 0, edges: [] });
});

(async () => {
  console.log('MOCK DOM/event tests — not browser or visual tests.');
  let failed = 0;
  for (const [name, run] of cases) {
    try { await run(); console.log('PASS', name); }
    catch (error) { failed++; console.error('FAIL', name); console.error(error.stack || error); }
  }
  console.log(`${cases.length - failed}/${cases.length} mock application tests passed.`);
  if (failed) process.exitCode = 1;
})();
