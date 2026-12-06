/* Data and import contract checks. Run: node tests/test_catalogue.cjs */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.resolve(__dirname, '..');
const math = require(path.join(base, 'trees-core.js'));
const loader = require(path.join(base, 'trees-catalogue.js'));
const original = JSON.parse(fs.readFileSync(path.join(base, 'Game_of_Trees.config.json'), 'utf8'));
const extended = JSON.parse(fs.readFileSync(path.join(base, 'examples/Trees_4_to_9.json'), 'utf8'));

for (const raw of [original, extended]) {
  const parsed = loader.validateCatalogue(raw, {game: 'trees', engine: math});
  for (const task of parsed.tasks) for (const solution of task.solutions) {
    const analysis = math.analyze(Array.from({length: task.n}, (_, id) => ({id})), solution.edges);
    assert(analysis.isTree);
    assert(math.sameSignature(analysis.signature, task.signature));
  }
}
const bad = JSON.parse(JSON.stringify(original));
const task = bad.tasks.find(t => t.signature.length > 5);
task.signature[task.signature.length - 1] += 1;
assert.throws(() => loader.validateCatalogue(bad, {game: 'trees', engine: math}), e => e.code === 'full_signature');

function element() {
  return {hidden: false, value: '', textContent: '', files: [], listeners: {},
    addEventListener(name, fn) { this.listeners[name] = fn; },
    removeEventListener(name) { delete this.listeners[name]; }};
}
function context() {
  const elements = new Map();
  const storage = new Map();
  const location = new URL('https://example.test/Game_of_Trees.html');
  let reloads = 0;
  location.reload = () => { reloads += 1; };
  const scope = {
    URL, URLSearchParams, TextEncoder, AbortController, setTimeout, clearTimeout,
    document: {getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }},
    location, history: {replaceState(_state, _title, url) { location.href = url; }},
    sessionStorage: {getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key)},
    GoTMath: math, GAME_SETTINGS: {game: 'trees', sessionKey: 'trees-test'},
    fetch: async () => { throw Error('Unexpected network request'); },
    console
  };
  scope.window = scope;
  vm.createContext(scope);
  vm.runInContext(fs.readFileSync(path.join(base, 'trees-catalogue.js'), 'utf8'), scope);
  return {scope, elements, storage, reloads: () => reloads};
}

(async () => {
  const boot = context();
  const parsed = await boot.scope.GameCatalogue.start({game: 'trees', engine: math, initialCatalogue: original});
  assert.equal(parsed.tasks.length, 45);
  assert.equal(boot.elements.get('game-content').hidden, false);

  const ui = context();
  vm.runInContext(fs.readFileSync(path.join(base, 'trees-resources.js'), 'utf8'), ui.scope);
  const input = ui.elements.get('trees-import');
  input.files = [{size: 12, text: async () => '{not JSON'}];
  await input.listeners.change();
  assert.equal(ui.reloads(), 0);
  assert.equal(ui.storage.size, 0);
  input.files = [{size: 12, text: async () => JSON.stringify({...extended, customMetadata: {source: 'regression'}})}];
  await input.listeners.change();
  assert.equal(ui.reloads(), 1);
  assert.equal(JSON.parse(ui.storage.get('trees-test')).tasks.length, 90);
  assert.equal(JSON.parse(ui.storage.get('trees-test')).customMetadata.source, 'regression');
  ui.elements.get('trees-default').listeners.click();
  assert.equal(ui.storage.size, 0);
  assert.equal(ui.reloads(), 2);

  const resume = context();
  resume.storage.set('trees-test', JSON.stringify(extended));
  vm.runInContext(fs.readFileSync(path.join(base, 'trees-resources.js'), 'utf8'), resume.scope);
  assert.equal(resume.scope.GAME_SETTINGS.initialCatalogue.tasks.length, 90);
  console.log('Tree JSON, full signatures, initial session, invalid import, custom import and reset: passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
