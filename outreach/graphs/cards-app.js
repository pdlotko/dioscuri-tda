
(() => {
  'use strict';
  const ASSET_BASE = new URL('.', document.currentScript.src);
  const $ = id => document.getElementById(id);
  const state = {deck:null,index:0,back:false,selected:new Set(),source:'',printPlan:[],printOptions:null,message:null};
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const NS = 'http://www.w3.org/2000/svg';
  const LOGO_DATA = new URL('assets/logo.svg', ASSET_BASE).href;
  const positionCache = new Map();
  const expectedRules = {graph_type:'connected_simple_undirected',requires_cycle:true,trail_type:'open_edge_simple',distinct_endpoints:true,reverse_equivalent:true,cycle_type:'simple_undirected'};

  const LANGUAGE_KEY = 'pawel-dlotko-graphs-language';
  const WORDS = {
  "pl": {
    "pageTitle": "Game of Graphs — karty",
    "description": "Przeglądaj, odsłaniaj i drukuj karty do Gry w grafy.",
    "cardsHeading": "Karty",
    "intro": "Ułóż graf z co najmniej jednym cyklem. Na odwrocie karty znajdziesz wszystkie różne rozwiązania.",
    "load": "Wczytaj JSON",
    "loadDefault": "Zestaw podstawowy",
    "loadDefaultTitle": "Wczytaj podstawowy plik graphs.json",
    "sourceEmpty": "Własne zadania z pliku JSON",
    "fileLabel": "Plik JSON z talią kart",
    "tabletopJump": "Karty i gra przy stole",
    "yourDeck": "Twoja talia kart",
    "emptyTitle": "Wczytaj karty",
    "emptyHelp": "Wybierz graphs.json lub przeciągnij plik na stronę. Następnie możesz przeglądać zadania, odsłaniać rozwiązania i drukować wybrane karty.",
    "chooseJSON": "Wybierz plik JSON",
    "browserLabel": "Przeglądarka kart",
    "cardListLabel": "Lista kart",
    "deckTitle": "Talia kart",
    "defaultDeckTitle": "Gra w grafy — {count} kart z cyklami",
    "searchLabel": "Szukaj karty",
    "searchPlaceholder": "Numer karty lub liczba punktów",
    "selectAll": "Zaznacz wszystkie",
    "selectNone": "Wyczyść wybór",
    "navigation": "Nawigacja po kartach",
    "previous": "Poprzednia",
    "next": "Następna",
    "previousLabel": "Poprzednia karta",
    "nextLabel": "Następna karta",
    "random": "Losuj kartę",
    "showSolutions": "Pokaż rozwiązania",
    "showChallenge": "Wróć do zadania",
    "cardNote": "Każdy rysunek przedstawia inny typ grafu. Zmiana położenia punktów nie daje nowego rozwiązania. Jeżeli rozwiązań jest więcej niż dwa, przewiń odwrót karty.",
    "printTitle": "Karty do wydrukowania",
    "printScope": "Zakres druku",
    "allCards": "Cała talia",
    "selectedCards": "Zaznaczone karty",
    "currentCard": "Bieżąca karta",
    "printMode": "Strony do wydrukowania",
    "duplex": "Zadania i rozwiązania",
    "fronts": "Tylko zadania",
    "backs": "Tylko rozwiązania",
    "printButton": "Drukuj / zapisz PDF",
    "printSettings": "A4 pionowo, skala 100%, dwustronnie po długiej krawędzi.",
    "printHelp": "Wyłącz nagłówki i stopki przeglądarki. Na arkuszu są cztery karty, z marginesem 15 mm. Kolumny rewersów są zamienione miejscami. Wytnij karty wzdłuż jasnych linii. Dodatkowe rozwiązania mają numerowane kontynuacje; wolne miejsca wypełniają karty instrukcji.",
    "manualDuplex": "Przy ręcznym przekładaniu papieru kolejność zależy od drukarki. Sprawdź dopasowanie na jednym arkuszu.",
    "rulesHeading": "Zasady gry i liczenie",
    "rule1": "Użyj podanej liczby wierzchołków i krawędzi. Graf ma być spójny i zawierać co najmniej jeden cykl. W tej talii nie ma drzew.",
    "rule2": "Nie łącz wierzchołka z nim samym. Każdą parę różnych wierzchołków można połączyć najwyżej jedną krawędzią.",
    "rule3": "Szlak nie powtarza krawędzi, ale może ponownie odwiedzać wierzchołki. Długość to liczba przebytych krawędzi. Na karcie zaczynamy od długości 2; liczba szlaków długości 1 jest równa liczbie patyczków.",
    "rule4": "Liczymy tylko otwarte szlaki: początek i koniec są różne. Szlak i jego odwrócenie liczymy raz. Liczymy wszystkie dopuszczalne szlaki, nie tylko najkrótsze.",
    "rule5": "Cykl prosty wraca do początku i poza tym nie powtarza wierzchołków. Ten sam cykl liczymy raz, niezależnie od punktu startu i kierunku. Cykle liczymy osobno, poza tabelą otwartych szlaków.",
    "rule6": "Zadanie jest rozwiązane, gdy zgadzają się wszystkie liczby. Każdy nieizomorficzny graf spełniający warunki znajduje się na odwrocie karty.",
    "materialsHeading": "Materiały i własne zadania",
    "backToGame": "Wróć do gry",
    "notebook": "Notebook",
    "pdfPL": "60 kart — PDF PL",
    "pdfEN": "60 kart — PDF EN",
    "guideEN": "Instrukcja — PDF EN",
    "footnote": "© Paweł Dłotko · Grafy są rysowane wektorowo.",
    "dropJSON": "Upuść plik JSON z kartami",
    "card": "Karta {number}",
    "part": "część {part}/{total}",
    "selectCard": "Zaznacz kartę {number} do druku",
    "selectedTotal": "Zaznaczono {selected} z {total} kart.",
    "noMatches": "Brak kart pasujących do wyszukiwania.",
    "cardPosition": "Karta {number} / {total}",
    "buildGraph": "Ułóż graf",
    "frontDescription": "Karta {number}. Ułóż graf. {vertices}, {edges}.",
    "frontFacts": "Wierzchołki: {vertices}  ·  cykle proste: {cycles}",
    "largeFormat": "Ta karta wymaga większego formatu.",
    "tooManyRows": "Sygnatura zawiera {rows} wierszy.",
    "rowCapacity": "Ten format mieści najwyżej 14 wierszy.",
    "dataInJSON": "Pełne dane pozostają w pliku JSON.",
    "length": "Długość",
    "trailLength": "Długość szlaku",
    "count": "Liczba",
    "longerTrails": "Dłuższych szlaków: 0",
    "noLongTrails": "Brak szlaków długości 2 lub więcej.",
    "useSticks": "Użyj {count} {noun}",
    "solutionTitle": "Rozwiązanie {number}: {vertices}, {edges}.",
    "solution": "Rozwiązanie {number}",
    "solutionsCount": "Rozwiązania: {count}",
    "backDescription": "Karta {number}. Rozwiązania {first}–{last} z {total}.",
    "instruction": "Instrukcja",
    "howToPlay": "Jak grać?",
    "howToCount": "Jak liczyć szlaki?",
    "verticesOne": "wierzchołek",
    "verticesFew": "wierzchołki",
    "verticesMany": "wierzchołków",
    "edgesOne": "krawędź",
    "edgesFew": "krawędzie",
    "edgesMany": "krawędzi",
    "sticksOne": "patyczka",
    "sticksMany": "patyczków",
    "loaded": "Wczytano {count} kart z grafami zawierającymi cykl. Rozwiązania są ukryte do czasu odsłonięcia odwrotu.",
    "uploadedJSON": "Wczytany JSON",
    "fileTooLarge": "Plik jest większy niż 20 MB. Podziel talię na mniejsze pliki.",
    "invalidJSON": "Plik nie jest poprawnym JSON-em.",
    "readFailure": "Nie udało się odczytać danych. Sprawdź plik i spróbuj ponownie.",
    "importFailed": "Nie udało się wczytać pliku: {error}",
    "localFile": "Otworzono stronę lokalnie. Wybierz graphs.json przyciskiem „Wczytaj JSON”.",
    "loading": "Wczytywanie graphs.json…",
    "serverStatus": "Serwer zwrócił status {status}.",
    "defaultFailed": "Nie można automatycznie wczytać graphs.json. Użyj przycisku „Wczytaj JSON”. {error}",
    "loadFirst": "Najpierw wczytaj talię.",
    "unknownCard": "Nieznany identyfikator karty.",
    "unknownScope": "Nieznany zakres druku.",
    "unknownPrintMode": "Nieznany tryb druku.",
    "selectOne": "Zaznacz co najmniej jedną kartę.",
    "printTooManyRows": "Karta {number} ma ponad 14 wierszy sygnatury (od długości 2). Wymaga większego formatu; druk tej talii został przerwany.",
    "printReady": "Przygotowano {pages} stron A4. Ustaw druk po długiej krawędzi i skalę 100%.",
    "singleFile": "Wybierz jeden plik JSON. Talie można połączyć w generatorze.",
    "invalidInteger": "{where}: nieprawidłowa liczba całkowita.",
    "invalidText": "{where}: wymagany niepusty tekst (do 500 znaków).",
    "invalidFormat": "Nieobsługiwany format. Wymagany jest JSON game-of-graphs w wersji 1.",
    "missingRules": "Brakuje zasad liczenia w pliku.",
    "cycleVariant": "Wczytaj talię, w której każdy graf ma co najmniej jeden cykl.",
    "differentRules": "Plik używa innych zasad liczenia ({rule}).",
    "differentSignature": "Plik używa innej definicji sygnatury.",
    "noCards": "Plik nie zawiera kart.",
    "tooManyCards": "Plik zawiera więcej niż 10 000 kart. Podziel talię na mniejsze pliki.",
    "missingEnumeration": "Brakuje informacji o kompletnej enumeracji grafów.",
    "incompleteEnumeration": "Plik zawiera nieukończoną enumerację grafów.",
    "conflictingEnumeration": "Sprzeczne informacje o enumeracji {parameters}.",
    "invalidStructure": "{where}: nieprawidłowa struktura.",
    "duplicateID": "{where}: powtórzony identyfikator.",
    "missingEnumerationForCard": "{where}: brak potwierdzenia pełnej enumeracji dla tych parametrów.",
    "incompleteSolutions": "{where}: brak potwierdzenia kompletnej listy rozwiązań.",
    "trailTableLength": "{where}: tabela szlaków musi mieć dokładnie {count} liczb.",
    "lengthOneEqualsEdges": "{where}: liczba szlaków długości 1 musi być równa liczbie krawędzi.",
    "duplicateSignature": "{where}: ta sygnatura występuje na dwóch kartach. Połącz rozwiązania w generatorze.",
    "missingSolutions": "{where}: brakuje rozwiązań.",
    "tooManySolutions": "{where}: więcej niż 10 000 rozwiązań.",
    "solutionCountMismatch": "{where}: liczba rozwiązań nie zgadza się z listą.",
    "edgeCountMismatch": "{where}: niezgodna liczba krawędzi.",
    "twoEndpoints": "{where}: krawędź musi mieć dwa końce.",
    "noSelfLoops": "{where}: pętle są niedozwolone.",
    "duplicateEdge": "{where}: powtórzona krawędź.",
    "duplicateGraph": "{where}: powtórzony graf.",
    "disconnected": "{where}: graf nie jest spójny.",
    "positionCount": "{where}: niezgodna liczba pozycji wierzchołków.",
    "positionRange": "{where}: pozycje muszą należeć do kwadratu [0,1] × [0,1].",
    "whereEnumeration": "Enumeracja",
    "whereDeckTitle": "Tytuł talii",
    "whereVertices": "wierzchołki",
    "whereEdges": "krawędzie (wymagany cykl)",
    "whereGraphs": "liczba grafów",
    "whereSignatures": "liczba sygnatur",
    "whereID": "identyfikator",
    "whereTrails": "liczba szlaków",
    "whereCycles": "cykle proste",
    "whereEndpoint": "koniec krawędzi"
  },
  "en": {
    "pageTitle": "Game of Graphs — cards",
    "description": "Browse, reveal and print Game of Graphs cards.",
    "cardsHeading": "Cards",
    "intro": "Build a graph with at least one cycle. The back of each card shows every different solution.",
    "load": "Load JSON",
    "loadDefault": "Default set",
    "loadDefaultTitle": "Load the default graphs.json file",
    "sourceEmpty": "Custom challenges from a JSON file",
    "fileLabel": "JSON file containing a card deck",
    "tabletopJump": "Printable cards and tabletop play",
    "yourDeck": "Your card deck",
    "emptyTitle": "Load cards",
    "emptyHelp": "Choose graphs.json or drag a file onto this page. You can then browse challenges, reveal solutions and print selected cards.",
    "chooseJSON": "Choose JSON file",
    "browserLabel": "Card browser",
    "cardListLabel": "Card list",
    "deckTitle": "Card deck",
    "defaultDeckTitle": "Game of Graphs — {count} cards with cycles",
    "searchLabel": "Search cards",
    "searchPlaceholder": "Card number or number of points",
    "selectAll": "Select all",
    "selectNone": "Clear selection",
    "navigation": "Card navigation",
    "previous": "Previous",
    "next": "Next",
    "previousLabel": "Previous card",
    "nextLabel": "Next card",
    "random": "Random card",
    "showSolutions": "Show solutions",
    "showChallenge": "Show challenge",
    "cardNote": "Each drawing represents a different graph type. Moving points does not create a new solution. If there are more than two solutions, scroll down the back of the card.",
    "printTitle": "Cards to print",
    "printScope": "Print range",
    "allCards": "Whole deck",
    "selectedCards": "Selected cards",
    "currentCard": "Current card",
    "printMode": "Sides to print",
    "duplex": "Challenges and solutions",
    "fronts": "Challenges only",
    "backs": "Solutions only",
    "printButton": "Print / save PDF",
    "printSettings": "A4 portrait, 100% scale, duplex with long-edge flipping.",
    "printHelp": "Turn off browser headers and footers. Each sheet has four cards with 15 mm margins. The columns on the backs are mirrored. Cut along the pale lines. Extra solutions use numbered continuation cards; unused slots contain instruction cards.",
    "manualDuplex": "For manual duplex printing, the loading order depends on your printer. Test the alignment on one sheet first.",
    "rulesHeading": "Rules and counting",
    "rule1": "Use the stated numbers of vertices and edges. The graph must be connected and contain at least one cycle. This deck contains no trees.",
    "rule2": "Do not connect a vertex to itself. Each pair of distinct vertices may have at most one edge.",
    "rule3": "A trail does not repeat edges, but may revisit vertices. Its length is the number of edges used. Cards start at length 2; the number of trails of length 1 equals the number of sticks.",
    "rule4": "Count only open trails: their endpoints are different. Count a trail and its reverse once. Count all valid trails, not just the shortest ones.",
    "rule5": "A simple cycle returns to its start without repeating any other vertex. Count it once, regardless of starting point or direction. Count cycles separately from the table of open trails.",
    "rule6": "A challenge is solved when all counts match. The back of the card shows every non-isomorphic graph satisfying the conditions.",
    "materialsHeading": "Materials and custom challenges",
    "backToGame": "Back to game",
    "notebook": "Notebook",
    "pdfPL": "60 cards — PDF PL",
    "pdfEN": "60 cards — PDF EN",
    "guideEN": "Tabletop guide — PDF EN",
    "footnote": "© Paweł Dłotko · Graphs are drawn as vectors.",
    "dropJSON": "Drop a JSON card deck",
    "card": "Card {number}",
    "part": "part {part}/{total}",
    "selectCard": "Select card {number} for printing",
    "selectedTotal": "Selected {selected} of {total} cards.",
    "noMatches": "No cards match your search.",
    "cardPosition": "Card {number} / {total}",
    "buildGraph": "Build a graph",
    "frontDescription": "Card {number}. Build a graph. {vertices}, {edges}.",
    "frontFacts": "Vertices: {vertices}  ·  simple cycles: {cycles}",
    "largeFormat": "This card needs a larger format.",
    "tooManyRows": "The signature has {rows} rows.",
    "rowCapacity": "This format supports up to 14 rows.",
    "dataInJSON": "The JSON file contains the full data.",
    "length": "Length",
    "trailLength": "Trail length",
    "count": "Count",
    "longerTrails": "Longer trails: 0",
    "noLongTrails": "No trails of length 2 or more.",
    "useSticks": "Use {count} {noun}",
    "solutionTitle": "Solution {number}: {vertices}, {edges}.",
    "solution": "Solution {number}",
    "solutionsCount": "Solutions: {count}",
    "backDescription": "Card {number}. Solutions {first}–{last} of {total}.",
    "instruction": "Instructions",
    "howToPlay": "How to play",
    "howToCount": "How to count trails",
    "verticesOne": "vertex",
    "verticesFew": "vertices",
    "verticesMany": "vertices",
    "edgesOne": "edge",
    "edgesFew": "edges",
    "edgesMany": "edges",
    "sticksOne": "stick",
    "sticksMany": "sticks",
    "loaded": "Loaded {count} cards with graphs containing cycles. Solutions remain hidden until you reveal the back.",
    "uploadedJSON": "Loaded JSON",
    "fileTooLarge": "The file exceeds 20 MB. Split the deck into smaller files.",
    "invalidJSON": "The file is not valid JSON.",
    "readFailure": "Could not read the data. Check the file and try again.",
    "importFailed": "Could not load the file: {error}",
    "localFile": "This page was opened locally. Choose graphs.json with the Load JSON button.",
    "loading": "Loading graphs.json…",
    "serverStatus": "The server returned status {status}.",
    "defaultFailed": "Could not load graphs.json automatically. Use the Load JSON button. {error}",
    "loadFirst": "Load a deck first.",
    "unknownCard": "Unknown card identifier.",
    "unknownScope": "Unknown print range.",
    "unknownPrintMode": "Unknown print mode.",
    "selectOne": "Select at least one card.",
    "printTooManyRows": "Card {number} has more than 14 signature rows (starting at length 2). It needs a larger format; printing this deck was stopped.",
    "printReady": "Prepared {pages} A4 pages. Use long-edge duplex printing at 100% scale.",
    "singleFile": "Choose one JSON file. You can merge decks in the generator.",
    "invalidInteger": "{where}: invalid integer.",
    "invalidText": "{where}: non-empty text is required (up to 500 characters).",
    "invalidFormat": "Unsupported format. A version 1 game-of-graphs JSON file is required.",
    "missingRules": "The file does not include counting rules.",
    "cycleVariant": "Load a deck in which every graph contains at least one cycle.",
    "differentRules": "The file uses different counting rules ({rule}).",
    "differentSignature": "The file uses a different signature definition.",
    "noCards": "The file contains no cards.",
    "tooManyCards": "The file contains more than 10,000 cards. Split the deck into smaller files.",
    "missingEnumeration": "Complete graph enumeration information is missing.",
    "incompleteEnumeration": "The file contains an incomplete graph enumeration.",
    "conflictingEnumeration": "Conflicting enumeration information for {parameters}.",
    "invalidStructure": "{where}: invalid structure.",
    "duplicateID": "{where}: duplicate identifier.",
    "missingEnumerationForCard": "{where}: complete enumeration is not confirmed for these parameters.",
    "incompleteSolutions": "{where}: a complete solution list is not confirmed.",
    "trailTableLength": "{where}: the trail table must contain exactly {count} numbers.",
    "lengthOneEqualsEdges": "{where}: the number of length-1 trails must equal the number of edges.",
    "duplicateSignature": "{where}: this signature appears on two cards. Merge the solutions in the generator.",
    "missingSolutions": "{where}: solutions are missing.",
    "tooManySolutions": "{where}: more than 10,000 solutions.",
    "solutionCountMismatch": "{where}: the solution count does not match the list.",
    "edgeCountMismatch": "{where}: the edge count does not match.",
    "twoEndpoints": "{where}: an edge must have two endpoints.",
    "noSelfLoops": "{where}: self-loops are not allowed.",
    "duplicateEdge": "{where}: duplicate edge.",
    "duplicateGraph": "{where}: duplicate graph.",
    "disconnected": "{where}: the graph is not connected.",
    "positionCount": "{where}: the number of vertex positions does not match.",
    "positionRange": "{where}: positions must lie in the square [0,1] × [0,1].",
    "whereEnumeration": "Enumeration",
    "whereDeckTitle": "Deck title",
    "whereVertices": "vertices",
    "whereEdges": "edges (a cycle is required)",
    "whereGraphs": "graph count",
    "whereSignatures": "signature count",
    "whereID": "identifier",
    "whereTrails": "trail count",
    "whereCycles": "simple cycles",
    "whereEndpoint": "edge endpoint"
  }
};
  let language = 'pl';
  try { if (localStorage.getItem(LANGUAGE_KEY) === 'en') language = 'en'; } catch (_) {}
  const requestedLanguage = new URLSearchParams(location.search).get('lang');
  if (requestedLanguage === 'pl' || requestedLanguage === 'en') language = requestedLanguage;
  function t(key, values = {}) {
    return WORDS[language][key].replace(/\{(\w+)\}/g, (_, name) => String(values[name] == null ? '' : values[name]));
  }
  function whereText(where) {
    if (!where) return '';
    let value = where.card ? t('card', {number: where.card}) : where.scope ? t(where.scope) : '';
    if (where.solution) value += ', ' + t('solution', {number: where.solution});
    if (where.field) value += ' / ' + t(where.field);
    return value;
  }
  function errorMessage(error) {
    if (error && error.i18nKey) return t(error.i18nKey, {...error.i18nValues, where: whereText(error.i18nWhere)});
    return error instanceof SyntaxError ? t('invalidJSON') : t('readFailure');
  }
  function fail(key, values = {}, where = null) {
    const error = new Error(t(key, {...values, where: whereText(where)}));
    error.i18nKey = key; error.i18nValues = values; error.i18nWhere = where;
    throw error;
  }
  function noun(count, base) {
    const ending = count === 1 ? 'One' : language === 'pl' && count % 10 >= 2 && count % 10 <= 4 && !(count % 100 >= 12 && count % 100 <= 14) ? 'Few' : 'Many';
    return t(base + ending);
  }
  function amount(count, base) { return count + ' ' + noun(count, base); }
  function renderStatus() {
    if (!state.message) return;
    const {key, values, error} = state.message;
    $('status').textContent = key === 'errorOnly' ? errorMessage(values.error) : t(key, {...values, ...(values.error ? {error: errorMessage(values.error)} : {})});
    $('status').className = 'status ' + (error ? 'error' : 'success');
  }
  function setLanguage(next) {
    if (next !== 'pl' && next !== 'en') return;
    language = next;
    try { localStorage.setItem(LANGUAGE_KEY, next); } catch (_) {}
    document.documentElement.setAttribute('lang', next);
    document.title = t('pageTitle');
    document.querySelectorAll('[data-card-i18n]').forEach(element => { element.textContent = t(element.getAttribute('data-card-i18n')); });
    for (const attr of ['aria-label', 'title', 'placeholder', 'content']) {
      document.querySelectorAll('[data-card-i18n-' + attr + ']').forEach(element => element.setAttribute(attr, t(element.getAttribute('data-card-i18n-' + attr))));
    }
    ['pl', 'en'].forEach(code => $('lang-' + code).setAttribute('aria-pressed', String(code === next)));
    document.querySelectorAll('[data-game-link]').forEach(link => {
      const target = new URL('../../Game_of_Graphs.html', ASSET_BASE);
      target.searchParams.set('lang', next); link.setAttribute('href', target.href);
    });
    if (state.deck) {
      renderDeckTitle(); renderList(); renderCard();
      if (state.printPlan.length) {
        try { buildPrint(state.printOptions.scope, state.printOptions.mode); } catch (_) { $('printRoot').replaceChildren(); state.printPlan = []; state.printOptions = null; }
      }
    }
    renderStatus();
    document.dispatchEvent(new CustomEvent('outreach:language', {detail: {language: next}}));
  }
  function integer(value,min,max,where){if(!Number.isSafeInteger(value)||value<min||value>max)fail('invalidInteger',{},where);return value;}
  function textValue(value,where){if(typeof value!=='string'||!value.trim()||value.length>500)fail('invalidText',{},where);return value;}
  function plainObject(value){return !!value&&typeof value==='object'&&!Array.isArray(value);}
  function validateDeck(input){
    if(!plainObject(input)||input.format!=='game-of-graphs'||input.schema_version!==1)fail('invalidFormat');
    if(!plainObject(input.rules))fail('missingRules');
    if(input.rules.requires_cycle!==true)fail('cycleVariant');
    for(const [key,value] of Object.entries(expectedRules))if(input.rules[key]!==value)fail('differentRules',{rule:key});
    const groups=['vertex_count','edge_count','trail_counts','simple_cycle_count'];
    if(!Array.isArray(input.rules.group_by)||input.rules.group_by.length!==groups.length||groups.some(k=>!input.rules.group_by.includes(k)))fail('differentSignature');
    if(!Array.isArray(input.cards)||!input.cards.length)fail('noCards');
    if(input.cards.length>10000)fail('tooManyCards');
    if(input.title!==undefined)textValue(input.title,{scope:'whereDeckTitle'});
    if(!Array.isArray(input.enumerations)||!input.enumerations.length)fail('missingEnumeration');
    const enumerated = new Map();
    for(const e of input.enumerations){
      if(!plainObject(e)||e.complete!==true)fail('incompleteEnumeration');
      const n=integer(e.vertex_count,3,100,{scope:'whereEnumeration',field:'whereVertices'});
      const m=integer(e.edge_count,n,n*(n-1)/2,{scope:'whereEnumeration',field:'whereEdges'});
      integer(e.nonisomorphic_graph_count,1,Number.MAX_SAFE_INTEGER,{scope:'whereEnumeration',field:'whereGraphs'});
      integer(e.signature_group_count,1,e.nonisomorphic_graph_count,{scope:'whereEnumeration',field:'whereSignatures'});
      const key=n+':'+m;
      if(enumerated.has(key)&&(enumerated.get(key).nonisomorphic_graph_count!==e.nonisomorphic_graph_count||enumerated.get(key).signature_group_count!==e.signature_group_count))fail('conflictingEnumeration',{parameters:key});
      enumerated.set(key,e);
    }
    const ids=new Set(),signatures=new Set();
    input.cards.forEach((card,index)=>{
      const where={card:index+1};
      if(!plainObject(card))fail('invalidStructure',{},where);
      textValue(card.id,{...where,field:'whereID'});
      if(ids.has(card.id))fail('duplicateID',{},where);ids.add(card.id);
      const n=integer(card.vertex_count,3,100,{...where,field:'whereVertices'});
      const m=integer(card.edge_count,n,n*(n-1)/2,{...where,field:'whereEdges'});
      if(!enumerated.has(n+':'+m))fail('missingEnumerationForCard',{},where);
      if(card.complete!==true)fail('incompleteSolutions',{},where);
      if(!Array.isArray(card.trail_counts)||card.trail_counts.length!==m)fail('trailTableLength',{count:m},where);
      card.trail_counts.forEach(v=>integer(v,0,Number.MAX_SAFE_INTEGER,{...where,field:'whereTrails'}));
      if(m&&card.trail_counts[0]!==m)fail('lengthOneEqualsEdges',{},where);
      integer(card.simple_cycle_count,Math.max(1,m-n+1),Number.MAX_SAFE_INTEGER,{...where,field:'whereCycles'});
      const signature=[n,m,...card.trail_counts,card.simple_cycle_count].join(',');
      if(signatures.has(signature))fail('duplicateSignature',{},where);signatures.add(signature);
      if(!Array.isArray(card.solutions)||!card.solutions.length)fail('missingSolutions',{},where);
      if(card.solutions.length>10000)fail('tooManySolutions',{},where);
      if(card.solution_count!==undefined&&card.solution_count!==card.solutions.length)fail('solutionCountMismatch',{},where);
      const solutionIds=new Set(),edgeSets=new Set();
      card.solutions.forEach((s,j)=>{
        const label={...where,solution:j+1};
        if(!plainObject(s))fail('invalidStructure',{},label);
        textValue(s.id,{...label,field:'whereID'});
        if(solutionIds.has(s.id))fail('duplicateID',{},label);solutionIds.add(s.id);
        if(!Array.isArray(s.edges)||s.edges.length!==m)fail('edgeCountMismatch',{},label);
        const edgeKeys=new Set(),adj=Array.from({length:n},()=>[]);
        s.edges.forEach(edge=>{
          if(!Array.isArray(edge)||edge.length!==2)fail('twoEndpoints',{},label);
          const a=integer(edge[0],0,n-1,{...label,field:'whereEndpoint'}),b=integer(edge[1],0,n-1,{...label,field:'whereEndpoint'});
          if(a===b)fail('noSelfLoops',{},label);
          const key=Math.min(a,b)+','+Math.max(a,b);
          if(edgeKeys.has(key))fail('duplicateEdge',{},label);edgeKeys.add(key);adj[a].push(b);adj[b].push(a);
        });
        const edgeKey=[...edgeKeys].sort().join(';');
        if(edgeSets.has(edgeKey))fail('duplicateGraph',{},label);edgeSets.add(edgeKey);
        const visited=new Set([0]),stack=[0];while(stack.length){for(const v of adj[stack.pop()])if(!visited.has(v)){visited.add(v);stack.push(v);}}
        if(visited.size!==n)fail('disconnected',{},label);
        if(s.positions!==undefined){
          if(!Array.isArray(s.positions)||s.positions.length!==n)fail('positionCount',{},label);
          for(const p of s.positions)if(!Array.isArray(p)||p.length!==2||p.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1))fail('positionRange',{},label);
        }
      });
    });
    // Clone only after the whole input has passed, so failed imports cannot
    // mutate or remove the currently displayed deck.
    return JSON.parse(JSON.stringify(input));
  }
  function el(tag,className,value){const element=document.createElement(tag);if(className)element.className=className;if(value!==undefined)element.textContent=value;return element;}
  function append(parent,...children){children.forEach(child=>parent.appendChild(child));return parent;}
  function status(key,values={},error=false){state.message={key,values,error};renderStatus();}
  function indexOf(card){return state.deck.cards.findIndex(c=>c.id===card.id);}
  function numberOf(card){return String(indexOf(card)+1).padStart(2,'0');}
  function cardCapacity(card){return 2;}
  function partsFor(card){return Math.ceil(card.solutions.length/cardCapacity(card));}
  function lastPositive(card){let last=card.trail_counts.length;while(last>0&&card.trail_counts[last-1]===0)last--;return Math.max(card.edge_count?1:0,last);}
  function svgEl(tag,attrs={},value){const element=document.createElementNS(NS,tag);for(const [key,val] of Object.entries(attrs))element.setAttribute(key,String(val));if(value!==undefined)element.textContent=value;return element;}
  function art(label){const svg=svgEl('svg',{viewBox:'0 0 90 133.5',class:'card-art',role:'img','aria-label':label});svg.appendChild(svgEl('rect',{x:0,y:0,width:90,height:133.5,fill:'white'}));return svg;}
  function inkText(svg,x,y,value,size=3,weight=400,color='#183d30',anchor='start',className=''){
    const attrs={x,y,fill:color,'font-family':'DejaVu Sans, Arial, sans-serif','font-size':size,'font-weight':weight,'text-anchor':anchor};if(className)attrs.class=className;const text=svgEl('text',attrs,value);svg.appendChild(text);return text;
  }
  function logo(svg){const image=svgEl('image',{x:39.4,y:6,width:44.4,height:22.4,href:LOGO_DATA,preserveAspectRatio:'xMaxYMid meet','aria-label':'Game of Graphs'});image.setAttributeNS('http://www.w3.org/1999/xlink','href',LOGO_DATA);svg.appendChild(image);}
  function cardFooter(svg,card,part,totalParts,printing){
    const group=svgEl('g',{class:'card-footer'});inkText(group,45,129.1,'© Paweł Dłotko',2.05,400,'#60786c','middle');
    if(printing)inkText(group,83.5,132,card.id+(totalParts>1?' · '+(part+1)+'/'+totalParts:''),1.45,400,'#91a197','end');svg.appendChild(group);
  }
  function edgeWord(k){return noun(k,'edges');}
  function stickWord(k){return t(k===1?'sticksOne':'sticksMany');}
  function chain(svg,length,x,y,width=55,compact=false){
    const step=Math.min(6.4,width/Math.max(1,length)),radius=compact?.65:.94;
    svg.appendChild(svgEl('line',{x1:x,y1:y,x2:x+step*length,y2:y,stroke:'#183d30','stroke-width':compact?.45:.6,'stroke-linecap':'round'}));
    for(let i=0;i<=length;i++)svg.appendChild(svgEl('circle',{cx:x+step*i,cy:y,r:radius,fill:'#183d30'}));
  }
  function front(card,printing=false,part=0,totalParts=1){
    const root=el('div',printing?'playing-card front':'front-content');root.dataset.cardId=card.id;root.dataset.part=String(part+1);root.dataset.side='front';
    const svg=art(t('frontDescription',{number:numberOf(card),vertices:amount(card.vertex_count,'vertices'),edges:amount(card.edge_count,'edges')}));logo(svg);
    inkText(svg,7.5,9,t('card',{number:numberOf(card)})+(totalParts>1?' · '+(part+1)+'/'+totalParts:''),2.1,400,'#71867b');
    inkText(svg,7.5,37.5,t('buildGraph'),5.7,700);
    inkText(svg,7.5,44,t('frontFacts',{vertices:card.vertex_count,cycles:card.simple_cycle_count}),2.55,400,'#587062');
    const last=lastPositive(card),rows=Math.max(0,last-1),twoColumns=rows>7;
    const start=rows<=1?65:rows===2?60:rows===3?55:50;
    if(rows>14){
      inkText(svg,8,66,t('largeFormat'),3.1,700);
      inkText(svg,8,74,t('tooManyRows',{rows}),2.8);
      inkText(svg,8,81,t('rowCapacity'),2.8);
      inkText(svg,8,90,t('dataInJSON'),2.6,400,'#587062');
    }else if(rows){
      const perColumn=twoColumns?Math.ceil(rows/2):rows;
      const spacing=Math.min(14,(107-start-5)/perColumn),compact=spacing<9||twoColumns;
      const columns=twoColumns?[[2,Math.min(last,1+perColumn),8,42.5],[2+perColumn,last,48,82.5]]:[[2,last,8,82.5]];
      for(const [lo,hi,left,right] of columns){
        inkText(svg,left,start,t(twoColumns?'length':'trailLength'),twoColumns?2.3:2.6,400,'#587062');
        inkText(svg,right,start,t('count'),twoColumns?2.3:2.6,400,'#587062','end');
        svg.appendChild(svgEl('line',{x1:left,y1:start+2.1,x2:right,y2:start+2.1,stroke:'#dce7df','stroke-width':.22}));
        for(let k=lo;k<=hi;k++){
          const y=start+6+(k-lo)*spacing,labelSize=compact?1.95:2.4;
          inkText(svg,left+.5,y,k+' '+edgeWord(k),labelSize,400,'#587062');
          const val=card.trail_counts[k-1],digits=String(val).length;
          const numSize=twoColumns?(digits>6?2.9:digits>3?4.1:5.5):Math.min(compact?5.3:8.4,digits>6?4.7:digits>3?6.6:8.4);
          const chainWidth=Math.min(twoColumns?21:54,(right-left)-digits*numSize*.56-7);
          chain(svg,k,left+1.5,y+(compact?2.8:4.7),Math.max(12,chainWidth),compact);
          inkText(svg,right-1,y+(compact?3:5.8),String(val),numSize,700,'#183d30','end');
        }
      }
      inkText(svg,8,start+6+perColumn*spacing+2.3,t('longerTrails'),2.5,400,'#587062');
    }else{
      inkText(svg,8,65,t('noLongTrails'),2.65,400,'#587062');
    }
    svg.appendChild(svgEl('rect',{x:6.5,y:116.1,width:77,height:9.6,rx:2.3,fill:'#eef6ef'}));
    inkText(svg,45,122.9,t('useSticks',{count:card.edge_count,noun:stickWord(card.edge_count)}),5.5,700,'#183d30','middle');
    cardFooter(svg,card,part,totalParts,printing);root.appendChild(svg);return root;
  }
  function graphPositions(card,solution){
    if(solution.positions)return solution.positions;
    const key=card.id+'|'+solution.id;if(positionCache.has(key))return positionCache.get(key);
    const n=card.vertex_count;
    if(n===1)return [[.5,.5]];
    let p=Array.from({length:n},(_,i)=>[.5+.4*Math.cos(2*Math.PI*i/n-Math.PI/2),.5+.4*Math.sin(2*Math.PI*i/n-Math.PI/2)]);
    // Deterministic force layout is only a fallback; generator positions win.
    for(let step=0;step<220;step++){
      const f=Array.from({length:n},()=>[0,0]);const ideal=1/Math.sqrt(n);
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let dx=p[i][0]-p[j][0],dy=p[i][1]-p[j][1];const d=Math.max(.015,Math.hypot(dx,dy));const strength=ideal*ideal/d;f[i][0]+=dx/d*strength;f[i][1]+=dy/d*strength;f[j][0]-=dx/d*strength;f[j][1]-=dy/d*strength;}
      for(const [i,j] of solution.edges){const dx=p[j][0]-p[i][0],dy=p[j][1]-p[i][1],d=Math.max(.015,Math.hypot(dx,dy));const strength=d*d/ideal;f[i][0]+=dx/d*strength;f[i][1]+=dy/d*strength;f[j][0]-=dx/d*strength;f[j][1]-=dy/d*strength;}
      const limit=.035*(1-step/220)+.001;
      p=p.map((q,i)=>{const d=Math.max(.001,Math.hypot(...f[i]));const size=Math.min(limit,d);return[q[0]+f[i][0]/d*size,q[1]+f[i][1]/d*size];});
    }
    const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);const loX=Math.min(...xs),loY=Math.min(...ys),width=Math.max(...xs)-loX,height=Math.max(...ys)-loY,span=Math.max(width,height,.1);
    p=p.map(q=>[.5+(q[0]-loX-width/2)/span*.88,.5+(q[1]-loY-height/2)/span*.88]);positionCache.set(key,p);return p;
  }
  function drawGraph(svg,card,solution,index,box,multiple){
    const group=svgEl('g',{class:'graph-figure'});group.dataset.solutionId=solution.id;
    group.appendChild(svgEl('title',{},t('solutionTitle',{number:index+1,vertices:amount(card.vertex_count,'vertices'),edges:amount(card.edge_count,'edges')})));
    const p=graphPositions(card,solution),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
    const loX=Math.min(...xs),loY=Math.min(...ys),spanX=Math.max(...xs)-loX,spanY=Math.max(...ys)-loY,r=multiple?1.55:2.1;
    const scale=Math.min((box.w-2*r)/Math.max(spanX,.001),(box.h-2*r)/Math.max(spanY,.001));
    const positions=p.map(q=>[box.x+box.w/2+(q[0]-loX-spanX/2)*scale,box.y+box.h/2+(q[1]-loY-spanY/2)*scale]);
    for(const [a,b] of solution.edges)group.appendChild(svgEl('line',{x1:positions[a][0],y1:positions[a][1],x2:positions[b][0],y2:positions[b][1],stroke:'#183d30','stroke-width':multiple?.64:.78,'stroke-linecap':'round'}));
    for(const [x,y] of positions)group.appendChild(svgEl('circle',{cx:x,cy:y,r,fill:'#31b47f',stroke:'#183d30','stroke-width':multiple?.48:.55}));
    svg.appendChild(group);return group;
  }
  function back(card,printing=false,part=0,totalParts=1){
    const root=el('div',printing?'playing-card back':'back-content');root.dataset.cardId=card.id;root.dataset.part=String(part+1);root.dataset.side='back';
    const parts=partsFor(card),firstPart=printing?part:0,lastPart=printing?part+1:parts;
    for(let p=firstPart;p<lastPart;p++){
      const first=p*2,last=Math.min(card.solutions.length,first+2),count=last-first;
      const svg=art(t('backDescription',{number:numberOf(card),first:first+1,last,total:card.solutions.length}));
      inkText(svg,7.5,8,t('card',{number:numberOf(card)})+(parts>1?' · '+t('part',{part:p+1,total:parts}):''),2.1,400,'#71867b');
      inkText(svg,82.5,8,t('solutionsCount',{count:card.solutions.length}),2.1,400,'#71867b','end');
      for(let i=first;i<last;i++){
        const slot=i-first,box=count===1?{x:10,y:17,w:70,h:99}:{x:10,y:14+slot*54,w:70,h:43};
        drawGraph(svg,card,card.solutions[i],i,box,count>1);
        if(card.solutions.length>1)inkText(svg,45,count===1?121:61+slot*54,t('solution',{number:i+1}),2.25,400,'#587062','middle');
      }
      cardFooter(svg,card,p,parts,printing);
      if(printing)root.appendChild(svg);else{const face=el('div','back-face');face.dataset.part=String(p+1);face.appendChild(svg);root.appendChild(face);}
    }
    return root;
  }
  function instructionCard(record,side){
    const root=el('div','playing-card instruction');root.dataset.cardId=record.id;root.dataset.part='1';root.dataset.side=side;
    const svg=art(t('instruction')+': '+t(side==='front'?'howToPlay':'howToCount'));logo(svg);inkText(svg,7.5,9,t('instruction'),2.1,400,'#71867b');
    if(side==='front'){
      inkText(svg,7.5,37.5,t('howToPlay'),5.7,700);
      const paragraphs=language==='en'?[
        {y:48,title:'1. Prepare the pieces.',lines:['The card gives the numbers of vertices,','sticks and simple cycles.']},
        {y:65,title:'2. Build a graph with a cycle.',lines:['Connect all vertices together.','The graph must contain a cycle.','No self-loops or repeated connections','between the same pair of vertices.']},
        {y:89,title:'3. Count trails.',lines:['Match the trail counts for each length.','There are no longer trails.']},
        {y:106,title:'4. Check the back.',lines:['It shows all different graph types.','Rotating or moving the vertices','does not create a new solution.']}
      ]:[
        {y:48,title:'1. Przygotuj elementy.',lines:['Na karcie znajdziesz liczbę wierzchołków,','patyczków oraz cykli prostych.']},
        {y:65,title:'2. Ułóż graf z cyklem.',lines:['Połącz punkty w jedną całość.','Graf musi mieć co najmniej jeden cykl.','Bez pętli i wielokrotnych połączeń','między tą samą parą punktów.']},
        {y:89,title:'3. Policz szlaki.',lines:['Liczby tras dla każdej długości muszą','zgadzać się z kartą. Dłuższych nie ma.']},
        {y:106,title:'4. Sprawdź odwrót.',lines:['Pokazujemy wszystkie różne grafy.','Obrót i zmiana położenia wierzchołków','nie tworzą nowego rozwiązania.']}
      ];
      for(const p of paragraphs){inkText(svg,7.5,p.y,p.title,2.9,700);p.lines.forEach((line,i)=>inkText(svg,7.5,p.y+4.3*(i+1),line,2.8));}
    }else{
      inkText(svg,7.5,37.5,t('howToCount'),5.3,700);
      const lines=language==='en'?[
        [48,'A trail is a route along edges.',700],
        [54,'• Use each edge at most once.'],
        [59,'• You may revisit a vertex.'],
        [64,'• The endpoints must be different.'],
        [69,'• Count a trail and its reverse once.'],
        [74,'• Count all trails, not just shortest ones.'],
        [82,'Length is the number of sticks used.'],
        [87,'Length-1 trails equal the edge count.'],
        [96,'Count cycles separately.',700],
        [101,'A simple cycle returns to its start'],
        [106,'without repeating any other vertex.'],
        [111,'Count it once, regardless of'],
        [116,'starting point or direction.'],
        [123,'Crossing lines do not create a vertex.']
      ]:[
        [48,'Szlak to trasa po krawędziach.',700],
        [54,'• Każdą krawędź przejdź najwyżej raz.'],
        [59,'• Do wierzchołka możesz wrócić.'],
        [64,'• Początek i koniec muszą być różne.'],
        [69,'• Trasę i jej odwrócenie licz razem raz.'],
        [74,'• Licz wszystkie trasy, nie tylko najkrótsze.'],
        [82,'Długość to liczba użytych patyczków.'],
        [87,'Szlaków długości 1 jest tyle co krawędzi.'],
        [96,'Cykle liczymy osobno.',700],
        [101,'Cykl prosty wraca do początku i poza'],
        [106,'tym nie powtarza wierzchołków.'],
        [111,'Ten sam cykl licz raz, niezależnie'],
        [116,'od punktu startu i kierunku.'],
        [123,'Przecięcie linii nie tworzy wierzchołka.']
      ];
      lines.forEach(([y,line,weight])=>inkText(svg,7.5,y,line,y===123?2.45:2.75,weight||400));
    }
    cardFooter(svg,{id:record.id},0,1,true);root.appendChild(svg);return root;
  }
  function renderList(){
    const list=$('cardList');list.replaceChildren();if(!state.deck)return;
    const query=$('search').value.trim().toLocaleLowerCase(language);let shown=0;
    state.deck.cards.forEach((card,index)=>{
      const searchable=[String(index+1),numberOf(card),card.id,card.vertex_count+' punktów',card.vertex_count+' points',card.vertex_count+' vertices',card.vertex_count+' wierzchołków',card.edge_count+' krawędzi',card.edge_count+' edges'].join(' ').toLocaleLowerCase(language);
      if(query&&!searchable.includes(query))return;shown++;
      const li=el('li','card-row'+(index===state.index?' active':''));
      const label=el('label');const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=state.selected.has(card.id);checkbox.setAttribute('aria-label',t('selectCard',{number:index+1}));checkbox.addEventListener('change',()=>{if(checkbox.checked)state.selected.add(card.id);else state.selected.delete(card.id);renderSelection();});label.appendChild(checkbox);
      const button=el('button','',t('card',{number:String(index+1).padStart(2,'0')}));button.type='button';button.setAttribute('aria-current',index===state.index?'true':'false');button.appendChild(el('small','',amount(card.vertex_count,'vertices')+' · '+amount(card.edge_count,'edges')));button.addEventListener('click',()=>show(index));append(li,label,button);list.appendChild(li);
    });
    if(!shown)list.appendChild(el('li','list-empty',t('noMatches')));
    renderSelection();
  }
  function renderSelection(){if(state.deck)$('selectedTotal').textContent=t('selectedTotal',{selected:state.selected.size,total:state.deck.cards.length});}
  function renderCard(){
    if(!state.deck)return;const card=state.deck.cards[state.index],preview=$('cardPreview');
    const content=state.back?back(card):front(card);preview.replaceChildren(...content.childNodes);preview.dataset.side=state.back?'back':'front';preview.dataset.cardId=card.id;
    $('position').textContent=t('cardPosition',{number:state.index+1,total:state.deck.cards.length});
    $('previous').disabled=state.index===0;$('next').disabled=state.index===state.deck.cards.length-1;
    $('flip').textContent=t(state.back?'showChallenge':'showSolutions');$('flip').setAttribute('aria-pressed',String(state.back));
  }
  function show(index){if(!state.deck)return;state.index=Math.max(0,Math.min(state.deck.cards.length-1,index));state.back=false;renderList();renderCard();}
  function renderDeckTitle(){
    const title=state.deck.title;
    $('deckTitle').textContent=!title||/^Gra w grafy - \d+ kart z cyklami$/.test(title)?t('defaultDeckTitle',{count:state.deck.cards.length}):title;
    $('fileLabel').textContent=state.source||t('uploadedJSON');
  }
  function loadDeck(input,source=''){
    const validated=validateDeck(input);
    state.deck=validated;state.index=0;state.back=false;state.selected=new Set(validated.cards.map(c=>c.id));state.source=source;state.printPlan=[];state.printOptions=null;positionCache.clear();$('search').value='';$('printRoot').replaceChildren();
    $('emptyState').hidden=true;$('workspace').hidden=false;renderDeckTitle();$('fileLabel').textContent=source||t('uploadedJSON');renderList();renderCard();status('loaded',{count:validated.cards.length});return validated.cards.length;
  }
  async function importFile(file){
    if(!file)return;
    try{if(file.size>MAX_FILE_BYTES)fail('fileTooLarge');const input=JSON.parse((await file.text()).replace(/^\uFEFF/,''));loadDeck(input,file.name);}catch(error){status('importFailed',{error},true);}finally{$('fileInput').value='';}
  }
  async function loadDefault(){
    if(location.protocol==='file:'){status('localFile');return;}
    try{status('loading');const response=await fetch(new URL('graphs.json', ASSET_BASE),{cache:'no-store'});if(!response.ok)fail('serverStatus',{status:response.status});const content=await response.text();if(content.length>MAX_FILE_BYTES)fail('fileTooLarge');loadDeck(JSON.parse(content.replace(/^\uFEFF/,'')),'graphs.json');}catch(error){status('defaultFailed',{error},true);}
  }
  function chosenCards(scope){
    if(!state.deck)fail('loadFirst');
    if(Array.isArray(scope)){const idSet=new Set(scope);const cards=state.deck.cards.filter(card=>idSet.has(card.id));if(cards.length!==idSet.size)fail('unknownCard');return cards;}
    if(scope==='current')return[state.deck.cards[state.index]];
    if(scope==='selected')return state.deck.cards.filter(card=>state.selected.has(card.id));
    if(scope==='all')return state.deck.cards;
    fail('unknownScope');
  }
  function buildPrint(scope='all',mode='duplex'){
    if(!['duplex','fronts','backs'].includes(mode))fail('unknownPrintMode');
    const cards=chosenCards(scope);if(!cards.length)fail('selectOne');
    const records=[];
    for(const card of cards){
      if(Math.max(0,lastPositive(card)-1)>14)fail('printTooManyRows',{number:numberOf(card)});
      const totalParts=partsFor(card);for(let part=0;part<totalParts;part++)records.push({kind:'card',card,part,totalParts});
    }
    let copies=0;while(records.length%4){copies++;records.push({kind:'instruction',id:'INSTRUCTION-'+String(copies).padStart(2,'0'),copy:copies});}
    const fragment=document.createDocumentFragment(),plan=[];
    const slotNames=['top-left','top-right','bottom-left','bottom-right'];
    for(let i=0;i<records.length;i+=4){
      const quartet=[records[i],records[i+1],records[i+2],records[i+3]];
      for(const side of mode==='duplex'?['front','back']:mode==='fronts'?['front']:['back']){
        const sheet=el('section','print-sheet');sheet.dataset.side=side;sheet.dataset.sheet=String(i/4+1);const page={side,slots:[]};
        // Long-edge duplex flips the page left/right, so mirror columns on
        // the reverse while keeping top and bottom rows in the same order.
        const order=side==='back'?[1,0,3,2]:[0,1,2,3];
        order.forEach((sourceSlot,physicalSlot)=>{
          const record=quartet[sourceSlot];let rendered,slot;
          if(record.kind==='instruction'){
            rendered=instructionCard(record,side);slot={kind:'instruction',card_id:record.id,part:1,parts:1,solution_count:0};
          }else{
            rendered=side==='front'?front(record.card,true,record.part,record.totalParts):back(record.card,true,record.part,record.totalParts);
            slot={kind:'card',card_id:record.card.id,part:record.part+1,parts:record.totalParts,solution_count:side==='back'?rendered.querySelectorAll('.graph-figure').length:0};
          }
          slot.position=slotNames[physicalSlot];sheet.appendChild(rendered);page.slots.push(slot);
        });
        // An absolute SVG overlay supplies continuous cut lines without
        // participating in the 2-by-2 grid or changing the card dimensions.
        const cuts=svgEl('svg',{class:'cut-lines',viewBox:'0 0 210 297','aria-hidden':'true'});
        const cutStyle={fill:'none',stroke:'#66776f','stroke-width':0.176388889,'stroke-linecap':'butt','stroke-linejoin':'miter'};
        cuts.appendChild(svgEl('rect',{x:15,y:15,width:180,height:267,...cutStyle}));
        cuts.appendChild(svgEl('line',{x1:105,y1:15,x2:105,y2:282,...cutStyle}));
        cuts.appendChild(svgEl('line',{x1:15,y1:148.5,x2:195,y2:148.5,...cutStyle}));
        sheet.appendChild(cuts);
        fragment.appendChild(sheet);plan.push(page);
      }
    }
    $('printRoot').replaceChildren(fragment);state.printPlan=plan;state.printOptions={scope:Array.isArray(scope)?[...scope]:scope,mode};return JSON.parse(JSON.stringify(plan));
  }
  $('loadButton').addEventListener('click',()=>$('fileInput').click());$('emptyLoadButton').addEventListener('click',()=>$('fileInput').click());$('reloadButton').addEventListener('click',loadDefault);$('fileInput').addEventListener('change',event=>importFile(event.target.files[0]));
  $('previous').addEventListener('click',()=>show(state.index-1));$('next').addEventListener('click',()=>show(state.index+1));$('random').addEventListener('click',()=>{if(state.deck)show(Math.floor(Math.random()*state.deck.cards.length));});$('flip').addEventListener('click',()=>{if(state.deck){state.back=!state.back;renderCard();}});$('search').addEventListener('input',renderList);
  $('selectAll').addEventListener('click',()=>{state.selected=new Set(state.deck.cards.map(c=>c.id));renderList();});$('selectNone').addEventListener('click',()=>{state.selected.clear();renderList();});
  $('printButton').addEventListener('click',async()=>{try{const plan=buildPrint($('printScope').value,$('printMode').value);status('printReady',{pages:plan.length});if(document.fonts)await document.fonts.ready;requestAnimationFrame(()=>window.print());}catch(error){status('errorOnly',{error},true);}});
  window.addEventListener('beforeprint',()=>{if(!state.deck)return;try{buildPrint($('printScope').value,$('printMode').value);}catch(error){$('printRoot').replaceChildren();state.printPlan=[];status('errorOnly',{error},true);}});
  document.addEventListener('keydown',event=>{if(!state.deck||event.ctrlKey||event.metaKey||event.altKey||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(event.target.tagName))return;if(event.key==='ArrowLeft'){event.preventDefault();show(state.index-1);}else if(event.key==='ArrowRight'){event.preventDefault();show(state.index+1);}else if(event.key===' '){event.preventDefault();state.back=!state.back;renderCard();}});
  let dragDepth=0;document.addEventListener('dragenter',event=>{if(event.dataTransfer&&[...event.dataTransfer.types].includes('Files')){event.preventDefault();dragDepth++;$('dropCover').hidden=false;}});document.addEventListener('dragover',event=>{if(event.dataTransfer&&[...event.dataTransfer.types].includes('Files')){event.preventDefault();event.dataTransfer.dropEffect='copy';}});document.addEventListener('dragleave',event=>{event.preventDefault();dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)$('dropCover').hidden=true;});document.addEventListener('drop',event=>{event.preventDefault();dragDepth=0;$('dropCover').hidden=true;if(event.dataTransfer.files.length!==1){status('singleFile',{},true);return;}importFile(event.dataTransfer.files[0]);});
  window.GraphCards=Object.freeze({validateDeck,loadDeck,buildPrint,setLanguage,showCard:show,flip(){if(state.deck){state.back=!state.back;renderCard();}},getState(){return{language,card_count:state.deck?state.deck.cards.length:0,index:state.index,back:state.back,selected:[...state.selected],source:state.source,print_plan:JSON.parse(JSON.stringify(state.printPlan))};}});
  ['pl','en'].forEach(code=>$('lang-'+code).addEventListener('click',()=>setLanguage(code)));
  setLanguage(language);
  loadDefault();
})();
