/* Shared external JSON catalogue loader. © Paweł Dłotko.
 * Data are validated before a game starts. JSON is data, never evaluated code.
 * Completeness is declared by the producer; structural validation does not
 * prove that a catalogue contains every graph with the specified signature.
 */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GameCatalogue = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const SCHEMA_VERSION = 2;
  const DEFAULT_MAX_BYTES = 20 * 1024 * 1024;
  const CONVENTIONS = Object.freeze({trees:'simple-paths-v1', graphs:'open-trails-v1'});
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(value);
  const arraysEqual = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);
  function trim(values) {
    const result = values.slice();
    while (result.length > 1 && result[result.length - 1] === 0) result.pop();
    return result;
  }

  class CatalogueError extends Error {
    constructor(code, path, en, pl) {
      super((path ? path + ': ' : '') + en);
      this.name = 'CatalogueError';
      this.code = code;
      this.path = path;
      this.messages = {en, pl:pl || en};
    }
  }
  function fail(code, path, en, pl) { throw new CatalogueError(code, path, en, pl); }
  function requireValue(condition, code, path, en, pl) { if (!condition) fail(code, path, en, pl); }
  function checkVector(value, maximumIndex, path) {
    requireValue(Array.isArray(value) && value.length > 0 && value.length <= 67 && value.every(count),
      'vector', path, 'Expected a nonempty array of nonnegative safe integers (at most 67 entries).',
      'Oczekiwano niepustej tablicy nieujemnych liczb całkowitych w bezpiecznym zakresie (najwyżej 67 pozycji).');
    for (let k = maximumIndex + 1; k < value.length; k += 1) {
      requireValue(value[k] === 0, 'vector_length', path,
        'A nonzero coefficient exceeds the possible length.', 'Niezerowy współczynnik przekracza możliwą długość.');
    }
    return trim(value);
  }

  /** Polynomial structural checks plus exact simple-cycle metadata. No trail DP. */
  function graphStructure(n, rawEdges, expectedEdges, path) {
    requireValue(Array.isArray(rawEdges) && rawEdges.length === expectedEdges, 'edges', path,
      'The edge list must have exactly m entries.', 'Lista krawędzi musi zawierać dokładnie m pozycji.');
    const adjacency = Array.from({length:n}, () => []);
    const seen = new Set();
    const edges = [];
    rawEdges.forEach((edge, index) => {
      const p = path + '[' + index + ']';
      requireValue(Array.isArray(edge) && edge.length === 2 && edge.every(v => Number.isSafeInteger(v) && v >= 0 && v < n),
        'endpoint', p, 'An edge must contain two vertex indices from 0 to n−1.',
        'Krawędź musi zawierać dwa indeksy wierzchołków od 0 do n−1.');
      let [a, b] = edge;
      requireValue(a !== b, 'self_loop', p, 'Self-loops are not allowed.', 'Krawędź nie może łączyć wierzchołka z nim samym.');
      if (a > b) [a, b] = [b, a];
      const key = a + ':' + b;
      requireValue(!seen.has(key), 'duplicate_edge', p, 'Parallel or repeated edges are not allowed.', 'Krawędzie równoległe lub powtórzone nie są dozwolone.');
      seen.add(key);edges.push([a,b]);adjacency[a].push(b);adjacency[b].push(a);
    });
    edges.sort((a,b) => a[0]-b[0] || a[1]-b[1]);
    const visited = new Set();
    let components = 0;
    for (let v = 0; v < n; v += 1) {
      if (visited.has(v)) continue;
      components += 1;visited.add(v);const stack = [v];
      while (stack.length) for (const next of adjacency[stack.pop()]) {
        if (!visited.has(next)) {visited.add(next);stack.push(next);}
      }
    }
    const degreeByVertex = adjacency.map(neighbors => neighbors.length);
    const degrees = degreeByVertex.slice().sort((a,b) => b-a);
    const cycleRank = expectedEdges - n + components;
    const cycles = Array(n + 1).fill(0);
    if (cycleRank > 0) {
      for (let start = 0; start < n; start += 1) {
        function visit(v, mask, length) {
          for (const next of adjacency[v]) {
            if (next === start && length >= 2) cycles[length + 1] += 1;
            else if (next > start && !(mask & (1 << next))) visit(next, mask | (1 << next), length + 1);
          }
        }
        visit(start, 1 << start, 0);
      }
    }
    const cycleSignature = trim(cycles.map(value => value / 2));
    const cycleCount = cycleSignature.reduce((sum, value) => sum + value, 0);
    const triangles = cycleSignature[3] || 0;
    const t2 = degrees.reduce((sum, degree) => sum + degree * (degree - 1) / 2, 0);
    const t3 = edges.reduce((sum, [a,b]) => sum + (degreeByVertex[a]-1)*(degreeByVertex[b]-1),0) - 3*triangles;
    return {edges,components,degrees,cycleRank,cycleSignature,cycleCount,triangles,t2,t3};
  }
  function fallbackLayout(n) {
    if (n === 1) return [[0.5,0.5]];
    return Array.from({length:n},(_,i) => [0.5+0.38*Math.cos(2*Math.PI*i/n-Math.PI/2),0.5+0.38*Math.sin(2*Math.PI*i/n-Math.PI/2)]);
  }

  /** Validate schema-v2 data without depending on DOM, fetch or global engines. */
  function validateCatalogue(raw, settings = {}) {
    requireValue(object(raw), 'root', '', 'The JSON root must be an object.', 'Główną wartością JSON musi być obiekt.');
    requireValue(raw.schemaVersion === SCHEMA_VERSION, 'version', 'schemaVersion',
      'This game requires catalogue schema version 2.', 'Ta gra wymaga katalogu w wersji formatu 2.');
    const game = settings.game || raw.game;
    requireValue(game === 'trees' || game === 'graphs', 'game', 'game', 'Unknown game type.', 'Nieznany rodzaj gry.');
    requireValue(raw.game === game, 'wrong_game', 'game',
      'This catalogue belongs to a different game.', 'Ten katalog jest przeznaczony do innej gry.');
    requireValue(raw.signatureConvention === CONVENTIONS[game], 'convention', 'signatureConvention',
      'The signature convention does not match this game.', 'Definicja sygnatury nie odpowiada tej grze.');
    requireValue(typeof raw.connectedOnly === 'boolean' && (game !== 'trees' || raw.connectedOnly), 'connectivity', 'connectedOnly',
      'Specify a boolean connectivity rule; trees require true.', 'Podaj logiczny warunek spójności; dla drzew musi mieć wartość true.');
    requireValue(identifier(raw.catalogueId), 'identifier', 'catalogueId', 'Invalid catalogue identifier.', 'Niepoprawny identyfikator katalogu.');
    requireValue(raw.generation === undefined || object(raw.generation), 'generation', 'generation', 'Generation metadata must be an object.', 'Metadane generowania muszą być obiektem.');
    requireValue(Array.isArray(raw.tasks), 'tasks', 'tasks', 'Expected a task array.', 'Oczekiwano tablicy zadań.');
    const engine = settings.engine || {};
    const maxVertices = Math.min(12, count(engine.MAX_VERTICES) ? engine.MAX_VERTICES : 12);
    const maxEdges = game === 'graphs' ? Math.min(16,count(engine.MAX_EDGES) ? engine.MAX_EDGES : 16) : maxVertices-1;
    const ids = new Set();
    const tasks = raw.tasks.map((task, taskIndex) => {
      const path = 'tasks[' + taskIndex + ']';
      requireValue(object(task), 'task', path, 'Expected a task object.', 'Oczekiwano obiektu zadania.');
      requireValue(identifier(task.id) && !ids.has(task.id), 'identifier', path+'.id',
        'Task identifiers must be valid and unique.', 'Identyfikatory zadań muszą być poprawne i różne.');
      ids.add(task.id);
      requireValue(count(task.n) && task.n <= maxVertices && (game !== 'trees' || task.n >= 1), 'vertices', path+'.n',
        'Supported vertex count: '+(game === 'trees' ? 1 : 0)+'–'+maxVertices+'.',
        'Obsługiwana liczba wierzchołków: '+(game === 'trees' ? 1 : 0)+'–'+maxVertices+'.');
      requireValue(count(task.m) && task.m <= maxEdges && task.m <= task.n*(task.n-1)/2 && (game !== 'trees' || task.m === task.n-1), 'edge_count', path+'.m',
        'Invalid edge count or supported edge limit exceeded ('+maxEdges+').',
        'Niepoprawna liczba krawędzi albo przekroczony obsługiwany limit ('+maxEdges+').');
      requireValue(!raw.connectedOnly || (task.n > 0 && task.m >= task.n-1), 'connectivity', path,
        'A connected catalogue cannot contain an empty or necessarily disconnected task.',
        'Katalog spójny nie może zawierać zadania pustego lub zbyt małej liczby krawędzi do uzyskania spójności.');
      const signature = checkVector(task.signature, game === 'trees' ? task.n-1 : task.m, path+'.signature');
      requireValue(signature[0] === task.n && (signature[1] || 0) === task.m, 'signature_counts', path+'.signature',
        'The first two signature entries must equal n and m.', 'Pierwsze dwie wartości sygnatury muszą być równe n i m.');
      requireValue(task.solutionsComplete === undefined || typeof task.solutionsComplete === 'boolean', 'completeness', path+'.solutionsComplete',
        'The completeness declaration must be boolean.', 'Deklaracja kompletności musi mieć wartość logiczną.');
      requireValue(Array.isArray(task.solutions) && task.solutions.length > 0, 'solutions', path+'.solutions',
        'Every task must contain at least one representative solution.', 'Każde zadanie musi zawierać przynajmniej jedno rozwiązanie reprezentatywne.');
      requireValue(task.solutionCount === undefined || task.solutionCount === task.solutions.length, 'solution_count', path+'.solutionCount',
        'The solution count must equal the number of representatives.', 'Liczba rozwiązań musi odpowiadać liczbie reprezentantów.');
      const solutionIds = new Set();
      const edgeLists = new Set();
      const solutions = task.solutions.map((solution, solutionIndex) => {
        const p = path+'.solutions['+solutionIndex+']';
        requireValue(object(solution), 'solution', p, 'Expected a solution object.', 'Oczekiwano obiektu rozwiązania.');
        const id = solution.id === undefined ? task.id+'-solution-'+(solutionIndex+1) : solution.id;
        requireValue(identifier(id) && !solutionIds.has(id), 'identifier', p+'.id',
          'Solution identifiers must be valid and unique within a task.', 'Identyfikatory rozwiązań muszą być poprawne i różne w obrębie zadania.');
        solutionIds.add(id);
        const structure = graphStructure(task.n, solution.edges, task.m, p+'.edges');
        requireValue(!raw.connectedOnly || structure.components === 1, 'connectivity', p,
          'This representative must be connected.', 'Ten reprezentant musi być spójny.');
        requireValue(game !== 'trees' || structure.cycleRank === 0, 'tree', p,
          'A tree representative cannot have a cycle.', 'Reprezentant drzewa nie może zawierać cyklu.');
        requireValue((signature[2] || 0) === structure.t2 && (signature[3] || 0) === structure.t3, 'degree_identity', p,
          'The length-2 or length-3 signature disagrees with the representative.', 'Sygnatura dla długości 2 lub 3 nie odpowiada reprezentantowi.');
        for (const field of ['components','cycleRank','cycleCount','triangles']) {
          requireValue(!own(solution,field) || solution[field] === structure[field], 'metadata', p+'.'+field,
            'The metadata disagree with the graph.', 'Metadane nie odpowiadają grafowi.');
        }
        if (own(solution,'degrees')) {
          requireValue(Array.isArray(solution.degrees) && arraysEqual(solution.degrees,structure.degrees), 'metadata', p+'.degrees',
            'The degree sequence must be sorted in decreasing order and match the graph.', 'Ciąg stopni musi być uporządkowany malejąco i odpowiadać grafowi.');
        }
        if (own(solution,'cycleSignature')) {
          const profile = checkVector(solution.cycleSignature,task.n,p+'.cycleSignature');
          requireValue(arraysEqual(profile,structure.cycleSignature), 'metadata', p+'.cycleSignature',
            'The simple-cycle profile disagrees with the graph.', 'Sygnatura cykli prostych nie odpowiada grafowi.');
        }
        let layout;
        if (solution.layout === undefined) layout=fallbackLayout(task.n);
        else {
          requireValue(Array.isArray(solution.layout) && solution.layout.length === task.n && solution.layout.every(point =>
            Array.isArray(point) && point.length === 2 && point.every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1)), 'layout', p+'.layout',
            'Provide one finite [0,1] coordinate pair per vertex, or omit layout.', 'Podaj jedną parę skończonych współrzędnych z [0,1] dla każdego wierzchołka albo pomiń layout.');
          layout=solution.layout.map(point=>point.slice());
        }
        if (game === 'trees' && typeof engine.analyze === 'function') {
          const actual = engine.analyze(Array.from({length:task.n}, (_,id)=>({id})), structure.edges);
          requireValue(actual.isTree && arraysEqual(trim(actual.signature), signature), 'full_signature', p,
            'The full tree signature disagrees with the representative.', 'Pełna sygnatura drzewa nie odpowiada reprezentantowi.');
        }
        const edgeCode=JSON.stringify(structure.edges);
        requireValue(!edgeLists.has(edgeCode), 'duplicate_solution', p,
          'A representative graph is repeated.', 'Graf reprezentatywny występuje więcej niż raz.');
        edgeLists.add(edgeCode);
        return {id,...structure,layout};
      });
      if (typeof engine.isomorphic === 'function') {
        for (let a=0;a<solutions.length;a+=1) for(let b=0;b<a;b+=1) {
          if(!arraysEqual(solutions[a].degrees,solutions[b].degrees))continue;
          requireValue(!engine.isomorphic(task.n,solutions[a].edges,solutions[b].edges), 'duplicate_solution', path+'.solutions',
            'Two representatives are isomorphic. Keep one per isomorphism class.', 'Dwa reprezentanty są izomorficzne. Zachowaj jeden dla każdej klasy izomorfizmu.');
        }
      }
      return {id:task.id,n:task.n,m:task.m,signature,solutions,solutionCount:solutions.length,
        solutionsComplete:task.solutionsComplete === true,complete:task.solutionsComplete === true,
        requiresConnected:game === 'trees' || raw.connectedOnly};
    });
    const data={schemaVersion:SCHEMA_VERSION,game,signatureConvention:CONVENTIONS[game],convention:CONVENTIONS[game],
      connectedOnly:raw.connectedOnly,catalogueId:raw.catalogueId,generation:raw.generation || {},tasks};
    data[game]=tasks;
    return data;
  }

  function resolveCatalogueURL(defaultCatalogue, href) {
    const base = new URL(href);
    const requested = base.searchParams.get('catalogue');
    const source = requested === null ? defaultCatalogue : requested;
    requireValue(typeof source === 'string' && source.length > 0 && source.length <= 2048, 'url', '',
      'Specify a catalogue filename.', 'Podaj nazwę pliku katalogu.');
    let url;
    try {url=new URL(source,base);} catch (_) {fail('url','','Invalid catalogue URL.','Niepoprawny adres katalogu.');}
    const http = base.protocol === 'http:' || base.protocol === 'https:';
    requireValue((http && (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === base.origin) ||
      (base.protocol === 'file:' && url.protocol === 'file:'), 'url', '',
      'Catalogues must be loaded from the same website (or selected as a local JSON file).',
      'Katalog musi pochodzić z tej samej witryny albo zostać wskazany jako lokalny plik JSON.');
    requireValue(!url.username && !url.password, 'url', '', 'Credentials are not allowed in a catalogue URL.', 'Adres katalogu nie może zawierać danych logowania.');
    url.hash='';
    return url.href;
  }

  /** Start only once valid data arrive. Errors stay recoverable in the boot UI. */
  function start(settings) {
    const document = root.document;
    if (!document) return Promise.reject(new Error('GameCatalogue.start requires a browser document.'));
    const ids=['catalogue-loading','catalogue-status','catalogue-error','catalogue-file','catalogue-retry','game-content'];
    const elements=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)]));
    if(ids.some(id=>!elements[id]))return Promise.reject(new Error('Missing catalogue loading controls.'));
    const language=new URL(root.location.href).searchParams.get('lang')==='en'?'en':'pl';
    const words=language==='pl'?{
      loading:'Wczytywanie katalogu…',reading:'Odczytywanie wybranego pliku…',ready:'Katalog wczytany.',
      choose:'Wskaż plik JSON z konfiguracjami albo spróbuj ponownie.',
      local:'Przy otwieraniu HTML z dysku wskaż plik JSON z konfiguracjami. Na stronie WWW katalog wczytuje się automatycznie.',
      network:'Nie udało się pobrać katalogu. Sprawdź, czy plik JSON jest dostępny w katalogu outreach/trees.',
      timeout:'Przekroczono czas pobierania katalogu. Spróbuj ponownie lub wskaż plik JSON.',
      json:'Niepoprawny plik JSON.',large:'Plik katalogu przekracza dopuszczalny rozmiar.',
      empty:'Katalog nie zawiera zadań. Zmień zakres w generatorze albo wybierz inny plik.',file:'Nie udało się odczytać wybranego pliku.'
    }:{
      loading:'Loading catalogue…',reading:'Reading selected file…',ready:'Catalogue loaded.',
      choose:'Choose a configuration JSON file or try again.',
      local:'When opening HTML from disk, choose the configuration JSON file. On a website the catalogue loads automatically.',
      network:'Could not download the catalogue. Check that the JSON file is available in outreach/trees.',
      timeout:'The catalogue download timed out. Try again or choose a JSON file.',
      json:'Invalid JSON file.',large:'The catalogue file exceeds the size limit.',
      empty:'This catalogue contains no challenges. Change the generator range or choose another file.',file:'Could not read the selected file.'
    };
    const status=elements['catalogue-status'], error=elements['catalogue-error'],fileInput=elements['catalogue-file'],retry=elements['catalogue-retry'];
    const byteLimit=count(settings.maxBytes)&&settings.maxBytes>0?settings.maxBytes:DEFAULT_MAX_BYTES;
    const timeoutMs=count(settings.timeoutMs)&&settings.timeoutMs>0?settings.timeoutMs:12000;
    fileInput.accept='.json,application/json';
    elements['game-content'].hidden=true;elements['catalogue-loading'].hidden=false;
    let finished=false,sequence=0,controller=null,timer=null,resolveReady;
    const ready=new Promise(resolve=>{resolveReady=resolve;});
    function showFailure(reason) {
      if(finished)return;
      status.textContent=root.location.protocol==='file:'?words.local:words.choose;
      let message=reason instanceof CatalogueError ? (reason.path?reason.path+': ':'')+reason.messages[language] :
        reason && reason.name==='AbortError'?words.timeout:reason && reason.message?reason.message:words.network;
      error.textContent=message;error.hidden=false;retry.disabled=false;
    }
    function begin(message) {
      sequence+=1;
      if(controller)controller.abort();
      if(timer!==null){root.clearTimeout(timer);timer=null;}
      controller=null;status.textContent=message;error.textContent='';error.hidden=true;retry.disabled=true;
      return sequence;
    }
    function parseAndAccept(text,token) {
      if(finished||token!==sequence)return;
      const bytes=typeof root.TextEncoder==='function'?new root.TextEncoder().encode(text).byteLength:text.length;
      if(bytes>byteLimit)throw new Error(words.large);
      let raw;
      try {raw=JSON.parse(text);} catch (_){throw new Error(words.json);}
      const data=validateCatalogue(raw,settings);
      if(!data.tasks.length)throw new Error(words.empty);
      finished=true;retry.disabled=false;status.textContent=words.ready;error.hidden=true;
      retry.removeEventListener('click',loadRemote);fileInput.removeEventListener('change',loadLocal);
      elements['catalogue-loading'].hidden=true;elements['game-content'].hidden=false;
      resolveReady(data);
    }
    async function loadRemote() {
      if(finished)return;
      const token=begin(words.loading);
      try {
        const url=resolveCatalogueURL(settings.defaultCatalogue,root.location.href);
        controller=new root.AbortController();
        timer=root.setTimeout(()=>controller&&controller.abort(),timeoutMs);
        const response=await root.fetch(url,{cache:'no-cache',credentials:'same-origin',signal:controller.signal});
        if(token!==sequence||finished)return;
        if(!response.ok)throw new Error(words.network+' (HTTP '+response.status+')');
        const declared=Number(response.headers.get('content-length'));
        if(Number.isFinite(declared)&&declared>byteLimit)throw new Error(words.large);
        const text=await response.text();
        if(token!==sequence||finished)return;
        parseAndAccept(text,token);
      }catch(reason){if(token===sequence&&!finished)showFailure(reason instanceof CatalogueError || (reason&&reason.name==='AbortError') || (reason&&Object.values(words).some(w=>reason.message&&reason.message.startsWith(w)))?reason:new Error(words.network));}
      finally {if(token===sequence){if(timer!==null)root.clearTimeout(timer);timer=null;controller=null;}}
    }
    async function loadLocal() {
      if(finished)return;
      const file=fileInput.files&&fileInput.files[0];
      if(!file)return;
      const token=begin(words.reading);
      try {
        if(file.size>byteLimit)throw new Error(words.large);
        const text=await file.text();
        if(token!==sequence||finished)return;
        parseAndAccept(text,token);
      }catch(reason){if(token===sequence&&!finished)showFailure(reason instanceof CatalogueError || (reason&&Object.values(words).includes(reason.message))?reason:new Error(words.file));}
      finally {fileInput.value='';}
    }
    retry.addEventListener('click',loadRemote);fileInput.addEventListener('change',loadLocal);
    if (settings.initialCatalogue !== undefined) {
      const token = begin(words.loading);
      try { parseAndAccept(JSON.stringify(settings.initialCatalogue), token); }
      catch(reason) { showFailure(reason); }
    } else void loadRemote();
    return ready;
  }
  return Object.freeze({SCHEMA_VERSION,DEFAULT_MAX_BYTES,CONVENTIONS,CatalogueError,validateCatalogue,resolveCatalogueURL,start});
});
