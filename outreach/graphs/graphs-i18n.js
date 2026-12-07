/* Game of Graphs interface messages. Mathematics and card data are language-independent. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.GraphGameI18n = api;
})(typeof globalThis !== 'undefined' ? globalThis : self, function () {
  'use strict';
  const STORAGE_KEY = 'pawel-dlotko-graphs-language';
  const WORDS = {
    pl: {
      pageTitle: 'Game of Graphs — Gra w grafy', pageDescription: 'Ułóż graf spełniający warunki karty. Licz otwarte szlaki i cykle proste, odkrywaj wszystkie różne rozwiązania. Gra Pawła Dłotko.',
      signature: 'Sygnatura', signatureCaption: 'Sygnatura zadania i Twojego grafu według długości otwartego szlaku',
      conventionBrief: 'Różne końce · bez powtarzania krawędzi', signatureRule: 'Kolumna 0 podaje liczbę punktów, 1 — liczbę krawędzi, a dalsze kolumny — liczbę otwartych szlaków danej długości. Długość mierzymy liczbą użytych krawędzi.',
      length: 'Długość', target: 'Cel', now: 'Teraz', liveCounts: 'Licz na bieżąco', notCounted: 'Jeszcze nie policzono', yourGraph: 'Twój graf: {n}', yourCount: 'Twój: {n}',
      lengthZero: '0 — liczba punktów', lengthOne: '1 — liczba krawędzi', trailLength: '{n} — długość otwartego szlaku', longerTrails: 'Dłuższych szlaków: 0', longerActual: ' · Twój graf: {n}',
      previous: 'Poprzednie', next: 'Następne', nextAfterSuccess: 'Następne', chooseChallenge: 'Wybierz zadanie', challengesLabel: 'Zadania', taskNumber: 'Zadanie {n} / {total}',
      taskOption: '{n} · {points} {pointWord} · {edges} {edgeWord}', solvedProgress: 'Rozwiązane: {n} / {total}', deckSummary: '{n} {word} · grafy z cyklami',
      random: 'Losuj zadanie', undo: 'Cofnij', redo: 'Ponów', clear: 'Wyczyść', check: 'Sprawdź', undoTitle: 'Cofnij (Ctrl+Z)', redoTitle: 'Ponów (Ctrl+Shift+Z)',
      checking: 'Sprawdzanie…', counting: 'Liczenie…', checkingDetails: 'Sprawdzam szlaki, cykle i typ grafu…', calculationBudget: 'Obliczenia przekroczyły limit tej przeglądarki. Wynik nie został sprawdzony; żadne szlaki nie zostały pominięte w ocenie.',
      calculationFailure: 'Nie udało się dokończyć obliczeń. Spróbuj prostszego układu lub wyłącz liczenie na bieżąco.', checkFailureTitle: 'Nie udało się sprawdzić grafu', checkFailure: 'Obliczenia nie zakończyły się. Spróbuj prostszego układu lub wyłącz liczenie na bieżąco.',
      remainingPoints: 'Pozostałe punkty', remainingEdges: 'Pozostałe krawędzie', remainingPointsValue: 'Pozostałe punkty: {n} / {total}', remainingEdgesValue: 'Pozostałe krawędzie: {n} / {total}',
      resourcesLabel: 'Pozostałe punkty i krawędzie', connected: 'Jedna całość ✓', connectAll: 'Połącz wszystkie punkty', boardLabel: 'Plansza do budowania grafu', emptyBoard: 'Dotknij planszy, aby dodać punkt.',
      gestures: 'Klik: punkt · Przeciągnij: połącz / przesuń · Dwuklik: usuń', build: 'Buduj', erase: 'Usuń', buildTitle: 'Dodawaj i łącz punkty. Przeciągaj punkty lub krawędzie, aby je przesuwać.', eraseTitle: 'Usuwaj punkty lub krawędzie pojedynczym kliknięciem albo dotknięciem.',
      eraseHint: 'Kliknij lub dotknij punktu albo krawędzi, aby usunąć ten element. Wróć do „Buduj”, aby dodawać, łączyć i przesuwać.', placeVertices: 'Rozstaw punkty za mnie', placeRemaining: 'Dodaj pozostałe punkty',
      pointLimit: 'Masz już wszystkie punkty. Możesz je łączyć, przesuwać lub usuwać.', duplicateEdge: 'Te punkty są już połączone.', edgeLimit: 'Wykorzystano już wszystkie krawędzie. Usuń połączenie, aby ułożyć inne.',
      pointAria: 'Punkt {n}{selected}. Strzałki przesuwają. Enter lub spacja wybiera koniec połączenia. Delete usuwa.', pointEraseAria: 'Punkt {n}{selected}. Strzałki przesuwają. Enter, spacja lub Delete usuwa punkt.', selectedSuffix: ', wybrany',
      edgeAria: 'Krawędź między punktami {a} i {b}. Przeciągnięcie przesuwa oba końce. Delete usuwa.', edgeEraseAria: 'Krawędź między punktami {a} i {b}. Enter, spacja lub Delete usuwa.',
      possibleSolutions: '{n} {word}', foundProgress: 'Znalezione: {n} / {total}', previewSuffix: ' · z podglądem', solved: '✓ Rozwiązane', solvedWithPreview: '✓ Z podglądem',
      incorrectTitle: 'Jeszcze nie — popraw graf', pointsDifference: 'Punktów: {actual}. Potrzebujesz dokładnie {expected}.', edgesDifference: 'Krawędzi: {actual}. Potrzebujesz dokładnie {expected}.', connectedDifference: 'Połącz wszystkie punkty w jedną całość.',
      cyclesDifference: 'Cykli prostych: {actual}. Cel: {expected}. Zmień połączenia i spróbuj ponownie.', trailsDifference: 'Szlaków długości {length} jest {actual}, a potrzebujesz {expected}. Zmień połączenia; w wierszu „Teraz” zobaczysz bieżące wyniki.', differenceFallback: 'Sprawdź połączenia i porównaj liczby szlaków oraz cykli z kartą.',
      correctTitle: 'Zgadza się!', correctMessage: 'Graf spełnia wszystkie warunki zadania.', missingSolutionTitle: 'Graf spełnia warunki zadania', missingSolution: 'Tego typu grafu brakuje w katalogu odpowiedzi wczytanej talii. Lista rozwiązań w JSON-ie wymaga ponownego sprawdzenia.',
      allSolutionsFound: 'Wszystkie rozwiązania znalezione!', alreadyFoundTitle: 'Ten typ grafu już masz', newSolutionTitle: 'Nowe rozwiązanie!', alreadyFoundMessage: 'Graf jest poprawny, ale zmiana rysunku nie daje nowego typu. Poszukaj innych połączeń.', foundTypes: 'Znalezione różne typy: {n} z {total}.', findAnother: ' Wyczyść planszę i poszukaj kolejnego.', usedPreview: ' W tym zadaniu korzystano z podglądu odpowiedzi.',
      exampleSolutions: 'Rozwiązania', showSolutions: 'Pokaż rozwiązania', hideSolutions: 'Ukryj rozwiązania', solutionsHeading: 'Wszystkie rozwiązania zadania {n} ({total})', solution: 'Rozwiązanie {n}', foundLabel: '✓ Znalezione', loadSolution: 'Wstaw na planszę',
      moreSolutions: 'Pokaż kolejne rozwiązania ({n} z {total})', solutionLoadedTitle: 'Rozwiązanie na planszy', solutionLoaded: 'Możesz przesuwać punkty i sprawdzić szlaki oraz cykle. Podgląd nie jest zaliczany jako samodzielne odkrycie.', solutionTitle: 'Rozwiązanie {n}: {points} punktów i {edges} krawędzi',
      solutionDescription: 'Punkty oznaczono literami A, B, C i kolejnymi. Połączenia: {edges}. Oznaczenia nie zmieniają typu grafu.', edgePair: '{a} z {b}', exampleNote: 'To wszystkie nieizomorficzne rozwiązania tego zadania. Przesunięcie lub zmiana nazw punktów nie daje nowego rozwiązania. „Cofnij” przywróci Twoją planszę po wstawieniu przykładu.',
      simpleCycles: 'Cykle proste', cyclesTarget: 'Cel: cykle proste', cycleRule: 'Cykl prosty wraca do początku i poza tym nie powtarza punktów. Zmiana miejsca startu lub kierunku nie daje nowego cyklu. Liczbę cykli prostych dopasowujemy osobno do karty.',
      cycleExample: 'Trójkąt ma 3 szlaki długości 2, żadnego otwartego szlaku długości 3 i 1 cykl prosty.',
      howToPlay: 'Jak grać', rules: 'Zbuduj jeden spójny graf z co najmniej jednym cyklem. Dopasuj całą sygnaturę i podaną liczbę cykli prostych. Każdą parę różnych punktów można połączyć jedną krawędzią; punktu nie łączymy z nim samym.',
      pathRule: 'Otwarty szlak ma dwa różne końce i nie powtarza krawędzi. Punkty mogą się powtarzać. Szlak i jego odwrócenie liczymy raz. Różne trasy między tą samą parą punktów liczymy osobno.',
      gestureRule: 'Kliknij lub dotknij pustego miejsca, aby dodać punkt. Przeciągnij punkt na drugi punkt, aby dodać krawędź, lub w puste miejsce, aby go przesunąć. Dwuklik lub podwójne dotknięcie usuwa punkt wraz z jego krawędziami albo samą krawędź.',
      geometryRule: 'Przeciągnięcie krawędzi przesuwa oba jej końce razem. Położenie i nazwy punktów nie wpływają na wynik; skrzyżowanie linii nie tworzy punktu.',
      keyboardTitle: 'Klawiatura i przyciski', keyboardHelp: 'Przycisk „Rozstaw punkty za mnie” przygotuje punkty. Tab wybiera punkt lub krawędź. Strzałki przesuwają punkt, a Shift zwiększa krok. Enter lub spacja wybierają końce połączenia. Delete lub Backspace usuwa element. Escape anuluje przeciąganie. Cofnij: Ctrl+Z. Ponów: Ctrl+Shift+Z.',
      catalogueHeading: 'O zadaniach', catalogueNote: 'Wczytana talia zawiera {cards} zadań i {solutions} rysunków rozwiązań. Każda karta podaje kompletną listę nieizomorficznych rozwiązań. Położenie punktów nie wpływa na sprawdzanie odpowiedzi.',
      toolkit: 'Materiały i własne zadania', downloadMaterials: 'Do pobrania', notebook: 'Notebook: generator grafów', pythonGenerator: 'Program Python', jsonDeck: 'JSON: 60 zadań', expansionGuide: 'Instrukcja rozbudowy', jsonFormat: 'Format danych', treesGame: 'Gra w drzewa', cardsBrowser: 'Przeglądaj karty',
      cardsPL: 'Karty PL (PDF)', cardsEN: 'Karty EN (PDF)', guideEN: 'Instrukcja EN (PDF)', exercisePL: 'Zasady i przykład PL', loadDeck: 'Wczytaj talię', chooseFile: 'Wybierz plik JSON', fileInputLabel: 'Plik JSON z zadaniami', restoreDefault: 'Przywróć zestaw podstawowy',
      tabletopJump: 'Karty i gra przy stole', loadingDeck: 'Wczytywanie talii…', welcomeHeading: 'Wczytaj zadania', welcomeText: 'Wybierz talię zadań, aby zbudować graf i porównać jego szlaki oraz cykle z kartą.',
      localFileHint: 'Wybierz plik graphs.json przyciskiem „Wybierz plik JSON”.', defaultLoadFailure: 'Nie udało się automatycznie wczytać talii. Wybierz graphs.json z dysku albo spróbuj ponownie.', fileTooLarge: 'Plik jest większy niż 20 MB. Podziel talię na mniejsze pliki.', deckTooLarge: 'Talia jest zbyt duża do jednorazowego wczytania.',
      loadedDeck: 'Wczytano {n} {word}. Możesz zaczynać.', invalidJSON: 'Nie udało się odczytać JSON-u. Sprawdź, czy wybrano plik konfiguracji z generatora.', loadFailure: 'Nie udało się wczytać pliku. Sprawdź jego format i spróbuj ponownie.', configurationHTTP: 'Odczyt konfiguracji nie powiódł się (HTTP {status}).', dropDeck: 'Upuść plik JSON z talią',
      footerDescription: 'Gra w grafy uzupełnia Grę w drzewa.', printCards: 'Karty do druku', nextAfter: 'Następne', scrollSignature: 'Przesuń tabelę w bok, aby zobaczyć dalsze długości.'
    },
    en: {
      pageTitle: 'Game of Graphs', pageDescription: 'Build a graph matching a challenge card. Count open trails and simple cycles, and discover every different solution. A game by Paweł Dłotko.',
      signature: 'Signature', signatureCaption: 'Target and current graph signatures by open trail length',
      conventionBrief: 'Different endpoints · no repeated edges', signatureRule: 'Column 0 gives the number of points, 1 the edges, and later columns the open trails of that length. Length is the number of edges used.',
      length: 'Length', target: 'Target', now: 'Now', liveCounts: 'Live counts', notCounted: 'Not counted yet', yourGraph: 'Your graph: {n}', yourCount: 'Yours: {n}',
      lengthZero: '0 — number of points', lengthOne: '1 — number of edges', trailLength: '{n} — open trail length', longerTrails: 'Longer trails: 0', longerActual: ' · Your graph: {n}',
      previous: 'Previous', next: 'Next', nextAfterSuccess: 'Next', chooseChallenge: 'Choose a challenge', challengesLabel: 'Challenges', taskNumber: 'Challenge {n} / {total}',
      taskOption: '{n} · {points} {pointWord} · {edges} {edgeWord}', solvedProgress: 'Solved: {n} / {total}', deckSummary: '{n} {word} · graphs with cycles',
      random: 'Random challenge', undo: 'Undo', redo: 'Redo', clear: 'Clear', check: 'Check', undoTitle: 'Undo (Ctrl+Z)', redoTitle: 'Redo (Ctrl+Shift+Z)',
      checking: 'Checking…', counting: 'Counting…', checkingDetails: 'Checking trails, cycles and graph type…', calculationBudget: 'The calculation exceeded this browser’s limit. The answer has not been checked; no trails were omitted from the assessment.',
      calculationFailure: 'The calculation could not finish. Try a simpler graph or turn off live counts.', checkFailureTitle: 'The graph could not be checked', checkFailure: 'The calculation did not finish. Try a simpler graph or turn off live counts.',
      remainingPoints: 'Points remaining', remainingEdges: 'Edges remaining', remainingPointsValue: 'Points remaining: {n} / {total}', remainingEdgesValue: 'Edges remaining: {n} / {total}',
      resourcesLabel: 'Remaining points and edges', connected: 'Connected ✓', connectAll: 'Connect all points', boardLabel: 'Graph building board', emptyBoard: 'Tap the board to add a point.',
      gestures: 'Tap: point · Drag: connect / move · Double tap: delete', build: 'Build', erase: 'Delete', buildTitle: 'Add and connect points. Drag points or edges to move them.', eraseTitle: 'Delete a point or edge with a single click or tap.',
      eraseHint: 'Click or tap a point or edge to delete it. Return to Build to add, connect and move.', placeVertices: 'Place the points for me', placeRemaining: 'Add the remaining points',
      pointLimit: 'All points for this challenge are in use. You can connect, move or delete them.', duplicateEdge: 'These points are already connected.', edgeLimit: 'All edges for this challenge are in use. Delete an edge to add another.',
      pointAria: 'Point {n}{selected}. Arrow keys move it. Enter or Space selects an endpoint. Delete removes it.', pointEraseAria: 'Point {n}{selected}. Arrow keys move it. Enter, Space or Delete removes the point.', selectedSuffix: ', selected',
      edgeAria: 'Edge between points {a} and {b}. Drag to move both endpoints. Delete removes it.', edgeEraseAria: 'Edge between points {a} and {b}. Enter, Space or Delete removes it.',
      possibleSolutions: '{n} {word}', foundProgress: 'Found: {n} / {total}', previewSuffix: ' · with a preview', solved: '✓ Solved', solvedWithPreview: '✓ With a preview',
      incorrectTitle: 'Not yet — adjust the graph', pointsDifference: 'Points: {actual}. You need exactly {expected}.', edgesDifference: 'Edges: {actual}. You need exactly {expected}.', connectedDifference: 'Connect all points into one graph.',
      cyclesDifference: 'Simple cycles: {actual}. Target: {expected}. Change the connections and try again.', trailsDifference: 'There are {actual} trails of length {length}; you need {expected}. Change the connections and compare the Now row.', differenceFallback: 'Check the connections and compare the trail and cycle counts with the card.',
      correctTitle: 'Correct!', correctMessage: 'The graph satisfies every condition of the challenge.', missingSolutionTitle: 'The graph satisfies the challenge', missingSolution: 'This graph type is missing from the loaded deck’s answer catalogue. The solution list in its JSON file needs to be checked again.',
      allSolutionsFound: 'All solutions found!', alreadyFoundTitle: 'You have found this graph type already', newSolutionTitle: 'New solution!', alreadyFoundMessage: 'The graph is correct, but changing its drawing does not create a new type. Try different connections.', foundTypes: 'Different types found: {n} of {total}.', findAnother: ' Clear the board and look for another.', usedPreview: ' An answer preview was used for this challenge.',
      exampleSolutions: 'Solutions', showSolutions: 'Show solutions', hideSolutions: 'Hide solutions', solutionsHeading: 'All solutions to challenge {n} ({total})', solution: 'Solution {n}', foundLabel: '✓ Found', loadSolution: 'Load onto board',
      moreSolutions: 'Show more solutions ({n} of {total})', solutionLoadedTitle: 'Solution loaded onto the board', solutionLoaded: 'You can move the points and check the trails and cycles. A preview is not counted as an independent discovery.', solutionTitle: 'Solution {n}: {points} points and {edges} edges',
      solutionDescription: 'Points are labelled A, B, C and so on. Edges: {edges}. Labels do not change the graph type.', edgePair: '{a} to {b}', exampleNote: 'These are all non-isomorphic solutions to this challenge. Moving or renaming points does not create a new solution. After loading an example, Undo restores your own board.',
      simpleCycles: 'Simple cycles', cyclesTarget: 'Target: simple cycles', cycleRule: 'A simple cycle returns to its start without repeating any other point. Changing the starting point or direction does not create a new cycle. Match the simple cycle count separately to the card.',
      cycleExample: 'A triangle has 3 trails of length 2, no open trails of length 3, and 1 simple cycle.',
      howToPlay: 'How to play', rules: 'Build one connected graph containing at least one cycle. Match the entire signature and the required number of simple cycles. Each pair of different points can have one edge; a point cannot connect to itself.',
      pathRule: 'An open trail has two different endpoints and never repeats an edge. Points may repeat. Count a trail and its reverse once. Count different routes between the same pair of points separately.',
      gestureRule: 'Click or tap an empty space to add a point. Drag a point onto another point to add an edge, or into an empty space to move it. Double-click or double-tap a point to delete it and its edges, or an edge to delete it.',
      geometryRule: 'Dragging an edge moves both endpoints together. Point positions and names do not affect the result; crossing lines do not create a point.',
      keyboardTitle: 'Keyboard and buttons', keyboardHelp: 'Place the points for me prepares the points. Use Tab to focus a point or edge. Arrow keys move a point; Shift increases the step. Enter or Space selects edge endpoints. Delete or Backspace removes an item. Escape cancels a drag. Undo: Ctrl+Z. Redo: Ctrl+Shift+Z.',
      catalogueHeading: 'About the challenges', catalogueNote: 'The loaded deck contains {cards} challenges and {solutions} solution drawings. Every card lists all its non-isomorphic solutions. Point positions do not affect answer checking.',
      toolkit: 'Materials and custom challenges', downloadMaterials: 'Downloads', notebook: 'Notebook: graph generator', pythonGenerator: 'Python generator', jsonDeck: 'JSON: 60 challenges', expansionGuide: 'Extension guide (Polish)', jsonFormat: 'Data format (Polish)', treesGame: 'Game of Trees', cardsBrowser: 'Browse cards',
      cardsPL: 'Cards PL (PDF)', cardsEN: 'Cards EN (PDF)', guideEN: 'Guide EN (PDF)', exercisePL: 'Rules and example PL', loadDeck: 'Load a deck', chooseFile: 'Choose a JSON file', fileInputLabel: 'Challenge deck JSON file', restoreDefault: 'Restore the default set',
      tabletopJump: 'Printable cards and tabletop play', loadingDeck: 'Loading the deck…', welcomeHeading: 'Load challenges', welcomeText: 'Choose a challenge deck to build a graph and compare its trails and cycles with the card.',
      localFileHint: 'Choose graphs.json using the Choose a JSON file button.', defaultLoadFailure: 'The deck could not load automatically. Choose graphs.json from your device or try again.', fileTooLarge: 'The file is larger than 20 MB. Split the deck into smaller files.', deckTooLarge: 'The deck is too large to load at once.',
      loadedDeck: 'Loaded {n} {word}. You can begin.', invalidJSON: 'The JSON could not be read. Check that you selected a configuration file from the generator.', loadFailure: 'The file could not be loaded. Check its format and try again.', configurationHTTP: 'The configuration could not be loaded (HTTP {status}).', dropDeck: 'Drop a deck JSON file here',
      footerDescription: 'Game of Graphs complements Game of Trees.', printCards: 'Printable cards', nextAfter: 'Next', scrollSignature: 'Scroll the table sideways to see the remaining lengths.'
    }
  };
  const NOUNS = {
    pl: { points: ['punkt', 'punkty', 'punktów'], vertices: ['wierzchołek', 'wierzchołki', 'wierzchołków'], edges: ['krawędź', 'krawędzie', 'krawędzi'], cycles: ['cykl prosty', 'cykle proste', 'cykli prostych'], tasks: ['zadanie', 'zadania', 'zadań'], solutions: ['możliwe rozwiązanie', 'możliwe rozwiązania', 'możliwych rozwiązań'] },
    en: { points: ['point', 'points'], vertices: ['vertex', 'vertices'], edges: ['edge', 'edges'], cycles: ['simple cycle', 'simple cycles'], tasks: ['challenge', 'challenges'], solutions: ['possible solution', 'possible solutions'] }
  };
  function tr(language, key, params = {}) {
    const text = WORDS[language === 'en' ? 'en' : 'pl'][key];
    if (text === undefined) throw new Error('Missing Game of Graphs translation: ' + key);
    return text.replace(/\{(\w+)\}/g, (_, name) => params[name] === undefined ? '{' + name + '}' : String(params[name]));
  }
  function plural(language, number, kind) {
    const forms = NOUNS[language === 'en' ? 'en' : 'pl'][kind];
    if (language === 'en') return forms[number === 1 ? 0 : 1];
    return forms[number === 1 ? 0 : number % 10 >= 2 && number % 10 <= 4 && (number % 100 < 12 || number % 100 > 14) ? 1 : 2];
  }
  function initialLanguage(location, storage) {
    let requested = null, saved = null;
    try { requested = new URL(location.href).searchParams.get('lang'); } catch (_) {}
    try { saved = storage && storage.getItem(STORAGE_KEY); } catch (_) {}
    return requested === 'en' || requested === 'pl' ? requested : saved === 'en' ? 'en' : 'pl';
  }
  function apply(document, language) {
    if (document.documentElement) document.documentElement.lang = language;
    document.title = tr(language, 'pageTitle');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', tr(language, 'pageDescription'));
    for (const [marker, attribute] of [['data-i18n', null], ['data-i18n-title', 'title'], ['data-i18n-aria-label', 'aria-label'], ['data-i18n-placeholder', 'placeholder']]) {
      document.querySelectorAll('[' + marker + ']').forEach(element => {
        const value = tr(language, element.getAttribute(marker));
        if (attribute) element.setAttribute(attribute, value); else element.textContent = value;
      });
    }
    for (const value of ['pl', 'en']) {
      const button = document.getElementById('lang-' + value);
      if (button) { button.setAttribute('aria-pressed', String(value === language)); button.classList.toggle('active', value === language); }
    }
  }
  const ERROR_TEXT = new Map([
    ['Krawędzie muszą być listą par indeksów.', 'Edges must be a list of index pairs.'],
    ['Każda krawędź musi zawierać dwa końce.', 'Every edge must have two endpoints.'],
    ['Pętle od wierzchołka do niego samego są niedozwolone.', 'An edge cannot join a point to itself.'],
    ['Powtórzone lub równoległe krawędzie są niedozwolone.', 'Duplicate or parallel edges are not allowed.'],
    ['trail_counts musi zawierać dokładnie m wartości, dla długości od 1 do m.', 'trail_counts must contain exactly m values, for lengths from 1 to m.'],
    ['Liczba szlaków długości 1 musi być równa liczbie krawędzi.', 'The number of trails of length 1 must equal the number of edges.'],
    ['Niepoprawna wartość cycle_rank.', 'Invalid cycle_rank value.'],
    ['Plik JSON jest pusty albo przekracza dozwolony rozmiar.', 'The JSON file is empty or exceeds the size limit.'],
    ['Wymagany format game-of-graphs, schema_version 1.', 'The required format is game-of-graphs, schema_version 1.'],
    ['Nieobsługiwana lista reguł gry.', 'This set of game rules is not supported.'],
    ['Brakuje metadanych pełnych enumeracji źródłowych.', 'Metadata for the complete source enumerations is missing.'],
    ['Enumeracja musi mieć complete=true.', 'The enumeration must declare complete=true.'],
    ['Powtórzona para parametrów w enumerations.', 'Duplicate parameter pair in enumerations.'],
    ['Powtórzony identyfikator karty.', 'Duplicate card identifier.'],
    ['Powtórzona sygnatura: scal jej rozwiązania w jedną kartę.', 'Duplicate signature: merge its solutions into a single card.'],
    ['Lista rozwiązań karty musi deklarować complete=true.', 'The card’s solution list must declare complete=true.'],
    ['Brakuje enumeracji źródłowej dla parametrów karty.', 'The source enumeration for the card’s parameters is missing.'],
    ['solution_count nie zgadza się z listą rozwiązań.', 'solution_count does not match the solution list.'],
    ['Powtórzony identyfikator rozwiązania.', 'Duplicate solution identifier.'],
    ['Rozwiązanie ma niepoprawną liczbę krawędzi.', 'The solution has an incorrect number of edges.'],
    ['Rozwiązanie musi być grafem spójnym.', 'The solution must be a connected graph.'],
    ['Powtórzone rozwiązanie w karcie.', 'Duplicate solution in a card.'],
    ['Dwa rozwiązania tej samej karty są izomorficzne. Zostaw tylko jeden rysunek każdego typu grafu.', 'Two solutions on the same card are isomorphic. Keep one drawing of each graph type.'],
    ['positions musi zawierać jedną parę współrzędnych na każdy wierzchołek.', 'positions must contain one coordinate pair for every vertex.'],
    ['Współrzędne muszą należeć do przedziału [0,1].', 'Coordinates must lie in the interval [0,1].'],
    ['Liczby kart lub rozwiązań przekraczają deklarowaną enumerację źródłową.', 'The card or solution counts exceed the declared source enumeration.']
  ]);
  const ERROR_NAMES = new Map([
    ['Opcje obliczeń', 'Calculation options'], ['Liczba wierzchołków', 'Vertex count'], ['Indeks wierzchołka', 'Vertex index'], ['Karta', 'Card'], ['Liczba szlaków', 'Trail count'], ['Talia', 'Deck'], ['Enumeracja', 'Enumeration'],
    ['vertex_count enumeracji', 'Enumeration vertex_count'], ['edge_count enumeracji', 'Enumeration edge_count'], ['Liczba klas grafów', 'Graph class count'], ['Liczba grup sygnatur', 'Signature group count'], ['Metoda enumeracji', 'Enumeration method'], ['Identyfikator karty', 'Card identifier'], ['Rozwiązanie', 'Solution'], ['Identyfikator grafu', 'Graph identifier']
  ]);
  function errorMessage(error, language) {
    if (error && error.uiKey) return tr(language, error.uiKey, error.params || {});
    const message = error && error.message || '';
    if (language !== 'en') return message || tr('pl', 'loadFailure');
    if (error && error.code === 'BUDGET') return tr('en', 'calculationBudget');
    if (ERROR_TEXT.has(message)) return ERROR_TEXT.get(message);
    let match;
    if ((match = /^(.*): wymagana liczba całkowita od (.+) do (.+)\.$/.exec(message))) return `${ERROR_NAMES.get(match[1]) || match[1]}: an integer from ${match[2]} to ${match[3]} is required.`;
    if ((match = /^(.*): wymagany obiekt\.$/.exec(message))) return `${ERROR_NAMES.get(match[1]) || match[1]}: an object is required.`;
    if ((match = /^(.*): wymagany niepusty identyfikator o długości do 256 znaków\.$/.exec(message))) return `${ERROR_NAMES.get(match[1]) || match[1]}: a non-empty identifier of at most 256 characters is required.`;
    if ((match = /^Obsługiwane są grafy mające najwyżej (\d+) krawędzi\.$/.exec(message))) return `Graphs may have at most ${match[1]} edges.`;
    if ((match = /^Niepoprawna reguła (.+)\.$/.exec(message))) return `Invalid rule: ${match[1]}.`;
    if ((match = /^Talia musi zawierać od 1 do (\d+) kart\.$/.exec(message))) return `The deck must contain 1 to ${match[1]} cards.`;
    if ((match = /^Karta wymaga od 1 do (\d+) rozwiązań\.$/.exec(message))) return `A card requires 1 to ${match[1]} solutions.`;
    if ((match = /^Talia przekracza limit (\d+) rozwiązań\.$/.exec(message))) return `The deck exceeds the limit of ${match[1]} solutions.`;
    if (/^Nie można odczytać poprawnego JSON:/.test(message) || error && error.name === 'SyntaxError') return tr('en', 'invalidJSON');
    return tr('en', error && error.code === 'VALIDATION' ? 'invalidJSON' : 'loadFailure');
  }
  return Object.freeze({ STORAGE_KEY, WORDS, tr, plural, initialLanguage, apply, errorMessage });
});
