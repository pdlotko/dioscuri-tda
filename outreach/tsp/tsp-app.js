function startTSP(initialData) {
  let TSP_DATA = initialData;
  const $ = function (id) { return document.getElementById(id); };
  const I18N = {
    pl: {
      brandSub:'Nauka przez zabawę',howTo:'Jak grać?',eyebrow:'Problem komiwojażera',title:'Polska na sznurku.',
      subtitle:'Zawijaj sznurek wokół miast i szukaj krótkiej trasy. Czy wystarczy go na całą podróż?',
      challenge:'Plansza',spareLabel:'Zapas sznurka',spareHelp:'ponad najkrótszą możliwą trasę',
      spareDescription:'Zero procent oznacza sznurek o długości najkrótszej możliwej trasy. Zwiększ zapas, aby ułatwić grę.',
      start:'Start',finish:'Meta',remaining:'Zostało sznurka',string:'Twój sznurek',minimum:'Minimum',
      mapCaption:'Mapa schematyczna · j. = jednostki mapy',orTap:'Możesz też dotykać nazw miast',tapHelp:'Poprzednie miasto odwija sznurek',
      yourRoute:'Twoje zaczepy',rewindHint:'Dotknij nazwy, by odwinąć do tego miejsca.',yourSpool:'Twoja szpulka',
      unit:'j.',onSpool:'na szpulce',anchored:'Na kołkach',totalString:'Cały sznurek',visited:'Odwiedzone miasta',
      undo:'Odwiń odcinek',reset:'Zwiń wszystko',checkSpare:'Czy wystarczy do końca?',showOptimal:'Pokaż najkrótszą trasę',hideOptimal:'Ukryj najkrótszą trasę',
      successTitle:'Trasa ukończona',excessLabel:'Powyżej minimum',footerModel:'Model sznurka napiętego między środkami kołków. Przecięcia nie wiążą sznurka.',
      coordinates:'Położenia miast',adapted:'uproszczona mapa i rzut',helpTitle:'Sznurek, kołki i dobra trasa.',
      help1:'Sznurek jest już przywiązany do startu. Złap pomarańczowy koniec i przeciągnij go do kolejnego miasta. Sznurek zaczepi się o kołek. Możesz też klikać miasta lub ich nazwy pod mapą.',
      help2:'Odwiedź każde miasto dokładnie raz. W trasie zamkniętej wróć na końcu do startu; w trasie otwartej zakończ w wyznaczonym mieście. Meta czeka do ostatniego ruchu.',
      help3:'Wróć końcem sznurka do poprzedniego miasta, aby odwinąć odcinek. Przycisk „Odwiń odcinek” robi to samo. W sekcji „Twoje zaczepy” możesz odwinąć kilka odcinków naraz.',
      help4:'Licznik uwzględnia również fragment trzymany w dłoni. Gdy puścisz koniec poza miastem, luźny fragment wróci na szpulkę. Sznurka nie da się wyciągnąć dalej, niż pozwala jego długość.',
      helpLengthTitle:'Długość i poziom trudności',
      helpLength:'Suwak ustala zapas ponad długość najkrótszej możliwej trasy. +30% ułatwia zadanie, a +0% wymaga trasy optymalnej. Możesz dodać sznurek w trakcie gry. Żeby skrócić go poniżej już rozwiniętej długości, najpierw odwiń trasę.',
      helpCheck:'„Czy wystarczy do końca?” sprawdza, czy da się ukończyć trasę z obecnych zaczepów. Jeśli zabraknie sznurka, podaje najmniejszy brakujący odcinek. „Pokaż najkrótszą trasę” odsłania całe rozwiązanie.',
      helpModel:'To uproszczona symulacja: długość liczymy po prostych odcinkach między środkami kołków, bez grubości sznurka, obwodów kołków i tarcia. Zapas jest stały przy zmianie rozmiaru ekranu. Jednostki mapy nie są centymetrami fizycznej makiety ani odległościami drogowymi. Minimum obliczamy dokładnie dla tej planszy.',
      keyboardHelp:'Klawiatura: wybieraj przyciski klawiszem Tab; Enter zatwierdza, Backspace odwija, Escape puszcza sznurek.',play:'Zaczynamy',
      map4:'Mapa 4 · Pętla z Gdańska · 9 miast',map3:'Mapa 3 · Łódź – Rzeszów · 10 miast',map1:'Mapa 1 · Pętla z Warszawy · 14 miast',map2:'Mapa 2 · Białystok – Wrocław · 14 miast',
      pegs:'{n} kołków',sea:'BAŁTYK',grab:'Złap koniec sznurka. Wracaj do poprzedniego kołka, by odwijać.',dragging:'Prowadź koniec do miasta. Wróć do poprzedniego, aby odwinąć.',
      taut:'Sznurek jest napięty — odwiń fragment lub zwiększ zapas.',mapDone:'Trasa gotowa. Możesz odwinąć sznurek i spróbować krócej.',
      ready:'Gotowy do gry',inHandTag:'W Twojej dłoni',tautTag:'Napięty',doneTag:'Trasa gotowa',spoolEmpty:'Szpulka pusta',
      liveIdle:'Zapas wraca na szpulkę przy odwijaniu.',liveDragging:'W dłoni: {n} j. — wliczone do zużycia.',liveDone:'Wszystkie zaczepy połączone.',
      statusStartCycle:'Start: {start}. Odwiedź pozostałe miasta i wróć na start.',
      statusStartPath:'Start: {start}. Odwiedź wszystkie miasta; meta: {end}.',
      statusMid:'Wybierz następne miasto. Możesz wrócić do poprzedniego, by odwinąć sznurek.',
      statusReturn:'Wszystkie wymagane miasta odwiedzone. Został jeszcze powrót do startu: {n} j.',
      statusLast:'Została tylko meta: {end}. Poprowadź tam sznurek.',
      statusDone:'Trasa ukończona. Każde miasto odwiedzone, meta osiągnięta.',closeLoop:'Wróć na start: {city}',
      errTooLong:'Sznurek nie sięga. Odwiń fragment trasy lub zwiększ zapas.',
      errFinish:'Meta jest ostatnim zaczepem. Najpierw odwiedź pozostałe miasta.',
      errReturn:'Wróć na start dopiero po odwiedzeniu wszystkich miast.',
      errVisited:'To miasto już ma zaczep. Wróć do poprzedniego kołka lub użyj listy „Twoje zaczepy”.',
      errBudget:'Najpierw odwiń trochę sznurka — na kołkach jest więcej niż nowa długość.',
      errGeneric:'Ten ruch nie jest teraz możliwy.',optText:'Najkrótsza trasa na tej planszy',optSub:'Dokładne minimum dla odcinków prostych.',
      resultPerfect:'Osiągnięto minimum dla tej planszy.',
      resultOther:'Trasa mieści się w limicie. Można jeszcze zmniejszyć jej długość.',
      feasible:'Wystarczy! Najkrótsze możliwe dokończenie potrzebuje {n} j. Da się ukończyć trasę z zapasem {left} j.',
      infeasible:'Przy obecnych zaczepach zabraknie co najmniej {n} j. Odwiń część trasy albo zwiększ zapas.',
      alreadyComplete:'Trasa jest już ukończona. Możesz ją odwinąć i poszukać krótszej.',
      best:'Najkrótsza ukończona trasa na tym urządzeniu: ',rewindTo:'Odwiń do miasta: {city}',selectCity:'Zaczep sznurek w mieście: {city}',undoTo:'Odwiń ostatni odcinek do miasta: {city}',
      mapTitle:'Mapa Polski z kołkami w miastach',mapDescription:'Przeciągaj sznurek między miastami. Przyciski pod mapą oferują te same ruchy.',close:'Zamknij',
      remainingAria:'Pozostały sznurek',settingsAria:'Ustawienia planszy',boardAria:'Plansza gry',sidebarAria:'Sznurek i sterowanie',
      returnCity:'Powrót',currentCity:'Koniec sznurka',lockedCity:'Meta — na końcu',woundCity:'Odwiedzone',
      shortage:'brakuje {n} j.',resetStatus:'Sznurek zwinięty. Możesz ułożyć nową trasę.',
      fatal:'Nie udało się uruchomić gry. Otwórz ponownie cały pobrany plik HTML w aktualnej przeglądarce.'
    },
    en: {
      brandSub:'Learning through play',howTo:'How to play',eyebrow:'The travelling salesman problem',title:'Poland on a string.',
      subtitle:'Wind your string around the cities and find a short route. Will it last the whole journey?',
      challenge:'Board',spareLabel:'Extra string',spareHelp:'beyond the shortest possible route',
      spareDescription:'Zero percent gives you exactly the shortest possible route length. Add extra string to make the game easier.',
      start:'Start',finish:'Finish',remaining:'String remaining',string:'Your string',minimum:'Shortest route',
      mapCaption:'Schematic map · u. = map units',orTap:'You can also tap the city names',tapHelp:'The previous city unwinds the string',
      yourRoute:'Your pegs',rewindHint:'Tap a name to unwind back to that peg.',yourSpool:'Your spool',unit:'u.',onSpool:'on the spool',
      anchored:'On the pegs',totalString:'Total string',visited:'Cities visited',undo:'Unwind one',reset:'Wind it all in',checkSpare:'Enough to finish?',
      showOptimal:'Show the shortest route',hideOptimal:'Hide the shortest route',successTitle:'Route complete',excessLabel:'Above the minimum',
      footerModel:'A taut string between peg centres. Crossings do not tie the string together.',
      coordinates:'City locations',adapted:'simplified map and projection',helpTitle:'String, pegs and a good route.',
      help1:'The string is already tied to the start. Grab its orange end and drag it to the next city; it will catch on the peg. You can also click the cities or their names below the map.',
      help2:'Visit each city exactly once. On a closed route, return to the start at the end. On an open route, end in the designated city. The finish is reserved for your last move.',
      help3:'Drag the string back to the previous city to unwind the last segment. The “Unwind one” button does the same. Under “Your pegs”, you can unwind several segments at once.',
      help4:'The counter also includes the loose segment in your hand. If you release it away from a city, that loose segment returns to the spool. You cannot pull the string beyond its available length.',
      helpLengthTitle:'Length and difficulty',
      helpLength:'The slider adds string beyond the shortest possible route. +30% makes the task easier; +0% requires an optimal route. You can add string during play. To shorten it below the length already on the pegs, unwind part of your route first.',
      helpCheck:'“Enough to finish?” checks whether you can finish from your current pegs. If not, it shows the smallest amount of extra string needed. “Show the shortest route” reveals the full solution.',
      helpModel:'This is a simplified simulation: length is measured along straight lines between peg centres, ignoring string thickness, peg circumferences and friction. Resizing the screen does not change the length. Map units are neither centimetres on the physical model nor road distances. The minimum is computed exactly for this board.',
      keyboardHelp:'Keyboard: Tab selects buttons; Enter activates them, Backspace unwinds, and Escape releases the string.',play:'Let’s play',
      map4:'Map 4 · Gdańsk loop · 9 cities',map3:'Map 3 · Łódź – Rzeszów · 10 cities',map1:'Map 1 · Warsaw loop · 14 cities',map2:'Map 2 · Białystok – Wrocław · 14 cities',
      pegs:'{n} pegs',sea:'BALTIC SEA',grab:'Grab the string end. Return to the previous peg to unwind.',dragging:'Move the end to a city. Return to the previous one to unwind.',
      taut:'The string is taut — unwind a segment or add more string.',mapDone:'Route complete. Unwind the string to try a shorter route.',
      ready:'Ready to play',inHandTag:'In your hand',tautTag:'Taut',doneTag:'Route complete',spoolEmpty:'Spool empty',
      liveIdle:'Unwinding returns string to the spool.',liveDragging:'In your hand: {n} u. — already counted as used.',liveDone:'All pegs connected.',
      statusStartCycle:'Start in {start}. Visit the other cities, then return to the start.',
      statusStartPath:'Start in {start}. Visit every city; finish in {end}.',statusMid:'Choose the next city. You can return to the previous one to unwind.',
      statusReturn:'Every required city visited. You still need to return to the start: {n} u.',statusLast:'Only the finish remains: {end}. Take the string there.',
      statusDone:'Route complete. Every city visited and the finish reached.',closeLoop:'Return to the start: {city}',
      errTooLong:'The string cannot reach. Unwind part of the route or add extra string.',
      errFinish:'The finish is the last peg. Visit the remaining cities first.',
      errReturn:'Return to the start only after visiting all the cities.',
      errVisited:'This city already has a peg. Return to the previous peg or use the “Your pegs” list.',
      errBudget:'Unwind some string first — more is on the pegs than the new total length.',
      errGeneric:'That move is not available now.',optText:'Shortest route on this board',optSub:'Exact minimum for straight segments.',
      resultPerfect:'The minimum for this board has been reached.',
      resultOther:'The route is within the limit. Its length can still be reduced.',
      feasible:'Enough! The shortest possible completion needs {n} u. At least one completion leaves {left} u. to spare.',
      infeasible:'With the current pegs, you are at least {n} u. short. Unwind part of the route or add extra string.',
      alreadyComplete:'The route is already complete. Unwind it to search for a shorter one.',
      best:'Shortest completed route on this device: ',rewindTo:'Unwind back to: {city}',selectCity:'Catch the string on the peg in: {city}',undoTo:'Unwind the last segment back to: {city}',
      mapTitle:'Map of Poland with city pegs',mapDescription:'Drag the string between cities. Buttons below the map offer the same moves.',close:'Close',
      remainingAria:'String remaining',settingsAria:'Board settings',boardAria:'Game board',sidebarAria:'String and controls',
      returnCity:'Return',currentCity:'String end',lockedCity:'Finish — last',woundCity:'Visited',
      shortage:'{n} u. short',resetStatus:'The string is wound in. You can try a new route.',
      fatal:'The game could not start. Reopen the complete downloaded HTML file in an up-to-date browser.'
    }
  };
  Object.assign(I18N.pl,{
    subtitle:'Zawijaj sznurek wokół podświetlonych miast. Odkrywaj nowe plansze i spróbuj zmieścić się bez zapasu.',
    randomShort:'Losuj',randomTitle:'Wylosuj nową planszę',randomIntro:'Wszystkie 15 miast pozostanie na mapie. Wylosujemy te, które trzeba odwiedzić, oraz start i metę.',
    randomCountLabel:'Miasta do odwiedzenia',randomModeLabel:'Rodzaj trasy',cycleMode:'Pętla — powrót na start',pathMode:'Różne miasta startu i mety',
    randomLevelLabel:'Poziom trudności',randomWarmup:'Rozgrzewka · zapas 40%',randomClassic:'Klasyczna · zapas 30%',randomHard:'Trudna · zapas 10%',randomExpert:'Ekspert · bez zapasu',generate:'Losuj i graj',
    warmup:'Rozgrzewka',classic:'Klasyczne',hard:'Trudne',expert:'Ekspert',randomGroup:'Plansza losowa',randomName:'Losowa plansza',citiesCount:'{n} miast',boardOption:'{title} · {n} miast',
    requiredLegend:'Do odwiedzenia',visitedLegend:'Odwiedzone',inactiveLegend:'Poza zadaniem',
    mission:'Odwiedź {n} podświetlonych miast',missionNote:'Wszystkie {total} miast widać na mapie. Szare pomijamy.',allRequired:'W tym zadaniu odwiedzamy wszystkie miasta.',customSlack:'Własny zapas: +{n}%',defaultSlackNote:'Zapas tej planszy: +{n}%',
    inactiveCity:'To miasto nie należy do tej trasy. Wybieraj podświetlone miasta.',
    help2:'Na mapie zawsze widać wszystkie 15 miast. Odwiedź tylko podświetlone — każde dokładnie raz. Szare miasta pomijamy. W pętli wróć na końcu do startu; w trasie otwartej zakończ w wyznaczonym mieście.',
    helpLength:'Plansze mają własny zapas: rozgrzewka +40%, klasyczne +30%, trudne +10%, eksperckie +0%. Suwak pozwala go zmienić. Przy +0% sznurek wystarczy dokładnie na trasę optymalną. Aby skrócić sznurek poniżej już rozwiniętej długości, najpierw odwiń trasę. Przycisk „Losuj” tworzy kolejne zadania z 5–15 aktywnymi miastami.',
    statusStartCycle:'Start: {start}. Odwiedź podświetlone miasta i wróć na start.',statusStartPath:'Start: {start}. Odwiedź podświetlone miasta; meta: {end}.',
    statusMid:'Wybierz następne podświetlone miasto. Powrót do poprzedniego kołka odwija sznurek.',
    statusDone:'Trasa ukończona. Wszystkie wymagane miasta odwiedzone, meta osiągnięta.',
    mapDescription:'Wszystkie 15 miast jest widocznych. Przeciągaj sznurek wyłącznie do podświetlonych kołków; szare miasta nie należą do zadania. Przyciski pod mapą oferują te same ruchy.',
    orTap:'Miasta należące do zadania',boardSuccessTitle:'Trasa ukończona',boardSuccessText:'Wszystkie wymagane miasta odwiedzone.',showResult:'Wynik',
    successKicker:'Wynik zadania',winTitle:'Podsumowanie trasy',winSummary:'Odwiedzone wymagane miasta: {n}. Osiągnięto metę w dostępnym limicie sznurka.',
    perfectAward:'Minimum osiągnięte',completeAward:'Trasa w limicie sznurka',routeLength:'Długość trasy',winEfficiency:'Minimum: {min} · Powyżej minimum: +{p}% · Zapas: +{slack}%',
    nextBoard:'Następna plansza',retry:'Zagraj ponownie',viewRoute:'Zobacz trasę',pegs:'{n} / {total} miast'
  });
  Object.assign(I18N.en,{
    subtitle:'Wind your string around the highlighted cities. Discover new boards and try a route with no spare string.',
    randomShort:'Random',randomTitle:'Generate a new board',randomIntro:'All 15 cities stay on the map. We will choose the required cities, the start and the finish.',
    randomCountLabel:'Cities to visit',randomModeLabel:'Route type',cycleMode:'Loop — return to the start',pathMode:'Different start and finish',
    randomLevelLabel:'Difficulty',randomWarmup:'Warm-up · 40% extra',randomClassic:'Classic · 30% extra',randomHard:'Hard · 10% extra',randomExpert:'Expert · no extra string',generate:'Generate and play',
    warmup:'Warm-up',classic:'Classic',hard:'Hard',expert:'Expert',randomGroup:'Random board',randomName:'Random board',citiesCount:'{n} cities',boardOption:'{title} · {n} cities',
    requiredLegend:'To visit',visitedLegend:'Visited',inactiveLegend:'Outside this task',
    mission:'Visit the {n} highlighted cities',missionNote:'All {total} cities are visible. Skip the gray ones.',allRequired:'Every city belongs to this task.',customSlack:'Custom extra: +{n}%',defaultSlackNote:'Extra string for this board: +{n}%',
    inactiveCity:'This city is outside the route. Choose the highlighted cities.',
    help2:'All 15 cities are always visible. Visit only the highlighted ones, each exactly once. Skip the gray cities. On a loop, return to the start at the end; on an open route, end in the designated city.',
    helpLength:'Each board has a default allowance: warm-up +40%, classic +30%, hard +10%, expert +0%. The slider lets you change it. At +0%, the string is exactly long enough for an optimal route. To shorten it below the length already used, unwind first. “Random” creates new tasks with 5–15 active cities.',
    statusStartCycle:'Start in {start}. Visit the highlighted cities, then return to the start.',statusStartPath:'Start in {start}. Visit the highlighted cities; finish in {end}.',
    statusMid:'Choose the next highlighted city. Returning to the previous peg unwinds the string.',
    statusDone:'Route complete. Every required city visited and the finish reached.',
    mapDescription:'All 15 cities are visible. Drag the string to highlighted pegs only; gray cities are outside the task. Buttons below the map offer the same moves.',
    orTap:'Cities in this task',boardSuccessTitle:'Route complete',boardSuccessText:'Every required city visited.',showResult:'Result',
    successKicker:'Task result',winTitle:'Route summary',winSummary:'Required cities visited: {n}. The finish was reached within the available string length.',
    perfectAward:'Minimum reached',completeAward:'Within the string limit',routeLength:'Route length',winEfficiency:'Minimum: {min} · Above the minimum: +{p}% · Extra string: +{slack}%',
    nextBoard:'Next board',retry:'Play again',viewRoute:'View route',pegs:'{n} / {total} cities'
  });
  Object.assign(I18N.pl,{
  "scienceJump": "Dlaczego to trudny problem?",
  "scienceKicker": "Matematyka za grą",
  "scienceTitle": "Droga do celu a kolejność miast",
  "scienceLead": "Oba zadania dotyczą podróży, ale wymagają innych decyzji. W tej grze najważniejsza jest kolejność odwiedzania miast.",
  "shortestTitle": "Najkrótsza ścieżka: z A do B",
  "shortestQuestion": "„Jak dojechać z Warszawy do Krakowa?”",
  "shortestText": "Start i cel są ustalone. Nie musisz odwiedzić wszystkich pozostałych miast. Dla sieci dróg z ustalonymi, nieujemnymi kosztami przejazdu znamy wydajne algorytmy wyznaczania najkrótszej ścieżki, np. algorytm Dijkstry.",
  "shortestTag": "Dokładne rozwiązanie w czasie wielomianowym",
  "tourTitle": "Komiwojażer: odwiedź wszystkie miasta",
  "tourQuestion": "„W jakiej kolejności odwiedzić wszystkie wymagane miasta?”",
  "tourText": "Tutaj wybierasz kolejność całej podróży. Najbliższe miasto może kusić, ale zostawić bardzo długi odcinek na koniec. Krótkie pojedyncze odcinki nie gwarantują najkrótszej całej trasy.",
  "tourTag": "Dokładna optymalizacja jest NP-trudna",
  "mapsNote": "Wyznaczanie drogi z A do B jest podstawą nawigacji takiej jak Google Maps. Rzeczywista aplikacja uwzględnia też m.in. ruch drogowy, przewidywany czas przejazdu i ograniczenia na drogach.",
  "growthTitle": "Jak szybko przybywa możliwości?",
  "growthIntro": "Dla pętli przez 15 miast istnieje ponad 43 miliardy różnych tras. Sprawdzenie każdej kolejności osobno szybko przestaje być praktyczne.",
  "growthCities": "Liczba miast",
  "growthTours": "Liczba różnych pętli",
  "growthCaption": "Przykład dla zamkniętej trasy",
  "growthNote": "Ustalamy start, odległości są jednakowe w obie strony, a trasę i jej odwrócenie liczymy jako jedną. Dla n miast, wliczając start, daje to (n − 1)! / 2 pętli.",
  "hardTitle": "Łatwo policzyć długość. Trudniej zagwarantować minimum.",
  "hardText": "Problem komiwojażera jest NP-trudny. Nie znamy ogólnego algorytmu, który zawsze znajdzie dokładnie najkrótszą trasę w czasie wielomianowym względem rozmiaru danych. To nie znaczy, że każda plansza jest trudna ani że trzeba sprawdzić wszystkie kolejności.",
  "tryTitle": "Sprawdź własną strategię",
  "tryText": "Najpierw wybieraj najbliższe dostępne miasto. Potem odwiń sznurek i zmień kolejność. Czy uda się skrócić całą trasę?",
  "advancedTitle": "Dla dociekliwych: NP-trudność i aproksymacja",
  "complexityPrecise": "„Czas wielomianowy” oznacza, że liczba operacji jest ograniczona przez pewien wielomian rozmiaru danych wejściowych. Dla najkrótszych ścieżek mamy takie algorytmy. Dla dokładnego TSP ogólnego algorytmu wielomianowego nie znamy; jego nieistnienia też nie udowodniono.",
  "ptasTitle": "Na płaszczyźnie możemy zagwarantować prawie optimum",
  "ptasText": "Dla euklidesowego problemu komiwojażera — punktów na płaszczyźnie z odległościami mierzonymi w linii prostej — istnieje PTAS, czyli wielomianowy schemat aproksymacji. Klasyczne wyniki Arory i Mitchella mówią, że dla każdego ustalonego ε > 0 można znaleźć pętlę o długości spełniającej:",
  "ptasFormulaLabel": "Długość znalezionej trasy jest nie większa niż jeden plus epsilon razy długość trasy optymalnej.",
  "ptasExample": "Na przykład ε = 0,05 daje gwarancję trasy co najwyżej o 5% dłuższej od optymalnej. Gdyby minimum wynosiło 1000 jednostek, wynik miałby najwyżej 1050 jednostek.",
  "ptasCaveat": "Czas jest wielomianowy w liczbie miast dla ustalonej dokładności ε; zwiększanie dokładności może znacznie zwiększać koszt obliczeń. Nie możemy podstawić ε = 0 i otrzymać w ten sposób wielomianowego algorytmu dokładnego. PTAS daje gwarancję jakości, której dowolna heurystyka nie musi mieć.",
  "planarTitle": "Co oznacza tutaj „planarny”?",
  "planarText": "Nasza mapa przedstawia euklidesowy TSP na płaszczyźnie. Osobny wariant to TSP w metryce najkrótszych ścieżek nieskierowanego grafu planarnego z nieujemnymi wagami. Dla tego wariantu również istnieje PTAS. Nie utożsamiamy tych dwóch modeli: graf wszystkich połączeń między punktami na płaszczyźnie nie musi być planarny.",
  "exactTitle": "Dlaczego ta gra zna dokładne minimum?",
  "exactText": "Mamy najwyżej 15 miast. Gra używa dokładnego programowania dynamicznego: zapamiętuje najlepsze częściowe trasy dla zbiorów odwiedzonych miast i ostatniego miasta. Nie przegląda osobno każdej pełnej kolejności. Klasyczny algorytm Held–Karpa ma czas O(n² · 2ⁿ), więc nadal nie jest wielomianowy, ale wystarcza dla naszych małych plansz.",
  "exactNote": "Twierdzenia o PTAS opisane powyżej dotyczą pętli. To objaśnienie matematyczne; przyciski podpowiedzi w tej grze korzystają z obliczenia dokładnego, także w zadaniach z różnymi startem i metą.",
  "sourcesTitle": "Źródła i dalsza lektura",
  "helpScienceTitle": "Dlaczego kolejność ma znaczenie?",
  "helpScienceText": "Dojazd z A do B i wybór kolejności wielu odwiedzin to różne zadania. Problem komiwojażera jest NP-trudny, choć dla punktów na płaszczyźnie można skutecznie przybliżać optimum. Pod planszą znajdziesz wyjaśnienie, przykład z miliardami tras i część o aproksymacji.",
  "helpScienceLink": "Przeczytaj wyjaśnienie matematyczne",
  "backToGame": "Wróć do planszy"
});
  Object.assign(I18N.en,{
  "scienceJump": "Why is this a hard problem?",
  "scienceKicker": "The mathematics behind the game",
  "scienceTitle": "Finding a route and choosing the order",
  "scienceLead": "Both tasks involve travelling, but they require different decisions. In this game, the crucial choice is the order in which you visit the cities.",
  "shortestTitle": "Shortest path: from A to B",
  "shortestQuestion": "“How do I get from Warsaw to Kraków?”",
  "shortestText": "The start and destination are fixed. You do not have to visit every other city. For a road network with fixed, nonnegative travel costs, efficient algorithms such as Dijkstra’s algorithm find a shortest path.",
  "shortestTag": "An exact solution in polynomial time",
  "tourTitle": "Travelling salesperson: visit every city",
  "tourQuestion": "“In what order should I visit all the required cities?”",
  "tourText": "Here you choose the order of the entire trip. The nearest city may look tempting, but leave a very long final leg. Short individual legs do not guarantee the shortest complete route.",
  "tourTag": "Exact optimisation is NP-hard",
  "mapsNote": "Finding a route from A to B is a foundation of navigation apps such as Google Maps. Real applications also consider factors such as traffic, predicted travel time and road restrictions.",
  "growthTitle": "How fast do the possibilities grow?",
  "growthIntro": "A round trip through 15 cities has more than 43 billion different routes. Checking every order separately quickly becomes impractical.",
  "growthCities": "Number of cities",
  "growthTours": "Different round trips",
  "growthCaption": "Example for a closed tour",
  "growthNote": "The start is fixed, distances are the same in both directions, and a tour and its reverse count as one. For n cities, including the start, this gives (n − 1)! / 2 tours.",
  "hardTitle": "Easy to measure. Harder to guarantee the minimum.",
  "hardText": "The travelling salesman problem is NP-hard. No general algorithm is known that always finds an exactly shortest tour in time polynomial in the input size. This does not mean every board is difficult or that every order must be checked.",
  "tryTitle": "Try your own strategy",
  "tryText": "First, choose the nearest available city at each step. Then unwind the string and change the order. Can you shorten the whole route?",
  "advancedTitle": "Go further: NP-hardness and approximation",
  "complexityPrecise": "“Polynomial time” means the number of operations is bounded by some polynomial in the input size. Such algorithms exist for shortest paths. For exact TSP, no general polynomial-time algorithm is known, but its nonexistence has not been proved either.",
  "ptasTitle": "In the plane, we can guarantee a nearly optimal tour",
  "ptasText": "The Euclidean travelling salesman problem — points in the plane with straight-line distances — has a PTAS, a polynomial-time approximation scheme. Classical results by Arora and Mitchell show that, for every fixed ε > 0, we can find a tour whose length satisfies:",
  "ptasFormulaLabel": "The computed tour length is at most one plus epsilon times the optimal tour length.",
  "ptasExample": "For example, ε = 0.05 guarantees a tour at most 5% longer than optimal. If the minimum were 1,000 units, the result would be at most 1,050 units.",
  "ptasCaveat": "The running time is polynomial in the number of cities for a fixed accuracy ε; demanding higher accuracy can greatly increase the computational cost. We cannot set ε = 0 to obtain an exact polynomial-time algorithm. A PTAS gives a quality guarantee that an arbitrary heuristic need not provide.",
  "planarTitle": "What does “planar” mean here?",
  "planarText": "Our map represents Euclidean TSP in the plane. A separate variant uses the shortest-path metric of an undirected planar graph with nonnegative edge weights. That variant also has a PTAS. These are different models: the graph of all connections between points in the plane need not be planar.",
  "exactTitle": "Why does this game know the exact minimum?",
  "exactText": "We have at most 15 cities. The game uses exact dynamic programming: it stores the best partial routes for sets of visited cities and their final city. It does not check every complete order separately. The classical Held–Karp algorithm takes O(n² · 2ⁿ) time, which is still not polynomial, but is manageable for our small boards.",
  "exactNote": "The PTAS results above concern closed tours. This is a mathematical explanation; the hint buttons in this game use an exact calculation, including boards with different start and finish cities.",
  "sourcesTitle": "Sources and further reading",
  "helpScienceTitle": "Why does the order matter?",
  "helpScienceText": "Travelling from A to B and choosing the order of many visits are different tasks. TSP is NP-hard, although its optimum can be approximated efficiently for points in the plane. Below the board you will find an explanation, an example with billions of tours and a section about approximation.",
  "helpScienceLink": "Read the mathematical explanation",
  "backToGame": "Back to the board"
});
  Object.assign(I18N.pl,{
  "levelPickerTitle": "Poziom gry",
  "levelBoardsCount": "Gotowe plansze: {n}",
  "levelPickerNote": "Poziom ustala liczbę miast i zapas sznurka. Zapas możesz później zmienić suwakiem.",
  "levelWarmupTitle": "1. Rozgrzewka",
  "levelClassicTitle": "2. Klasyczny",
  "levelHardTitle": "3. Trudny",
  "levelExpertTitle": "4. Ekspercki",
  "levelWarmupMeta": "5–7 miast · zapas 40%",
  "levelClassicMeta": "8–14 miast · zapas 30%",
  "levelHardMeta": "11–13 miast · zapas 10%",
  "levelExpertMeta": "14–15 miast · bez zapasu",
  "warmupDescription": "Mało miast i duży zapas. Poznaj zawijanie, odwijanie i powrót na start.",
  "classicDescription": "Więcej możliwych kolejności. Porównuj trasy i sprawdzaj, które decyzje wydłużają podróż.",
  "hardDescription": "Mały zapas sznurka. Planuj całą trasę i poprawiaj kolejność, aby zmieścić się w limicie.",
  "expertDescription": "Sznurek ma długość najkrótszej możliwej trasy. Zadanie wymaga znalezienia optimum.",
  "levelCustomNote": "Zapas zmieniony na +{n}% (domyślnie +{base}%).",
  "nextBoard": "Kolejna plansza tego poziomu",
  "randomIntro": "Wszystkie 15 miast pozostanie na mapie. Poziom określa zakres liczby wymaganych miast i zapas sznurka; start i metę wylosujemy.",
  "shortestTag": "Sprawne algorytmy znajdują najkrótszą drogę",
  "tourTag": "Szukamy najkrótszej całej trasy",
  "hardText": "Łatwo sprawdzić długość podanej trasy. Dużo trudniej zagwarantować, że żadna inna nie jest krótsza. Dla dużych zestawów miast nie znamy ogólnej metody, która zawsze zrobi to sprawnie. Małe plansze, takie jak w tej grze, możemy jednak rozwiązywać dokładnie.",
  "helpScienceText": "Dojazd z A do B i wybór kolejności wielu odwiedzin to różne zadania. Tutaj szukamy najkrótszej całej trasy. Pod planszą znajdziesz proste wyjaśnienie, a w części zaawansowanej znaczenie NP-trudności i opis przybliżania optimum.",
  "complexityPrecise": "„Dokładne rozwiązanie” oznacza znalezienie najkrótszej możliwej trasy. „Czas wielomianowy” oznacza, że liczba operacji jest ograniczona przez pewien wielomian rozmiaru danych wejściowych. Dla najkrótszych ścieżek znamy takie algorytmy.",
  "npMeaningTitle": "Co oznacza NP-trudność?",
  "npMeaning": "NP to klasa problemów decyzyjnych, w których odpowiedź „tak” można potwierdzić świadectwem o wielomianowej długości, sprawdzanym w czasie wielomianowym. NP-trudność TSP oznacza, że każdy problem z NP można sprowadzić w czasie wielomianowym do odpowiedniego zadania TSP. Gdybyśmy umieli znajdować dokładne optimum dla każdego takiego zadania w czasie wielomianowym, umielibyśmy tak rozwiązywać wszystkie problemy z NP. Oznaczałoby to P = NP — czego dotąd ani nie udowodniono, ani nie wykluczono. Jest to stwierdzenie o ogólnym problemie, a nie o trudności każdej małej planszy."
});
  Object.assign(I18N.en,{
  "levelPickerTitle": "Game difficulty",
  "levelBoardsCount": "Preset boards: {n}",
  "levelPickerNote": "The level sets the number of cities and the string allowance. You can adjust the allowance with the slider.",
  "levelWarmupTitle": "1. Warm-up",
  "levelClassicTitle": "2. Classic",
  "levelHardTitle": "3. Hard",
  "levelExpertTitle": "4. Expert",
  "levelWarmupMeta": "5–7 cities · 40% extra",
  "levelClassicMeta": "8–14 cities · 30% extra",
  "levelHardMeta": "11–13 cities · 10% extra",
  "levelExpertMeta": "14–15 cities · no extra string",
  "warmupDescription": "Fewer cities and plenty of spare string. Practise winding, unwinding and returning to the start.",
  "classicDescription": "More possible orders. Compare routes and discover which choices make the trip longer.",
  "hardDescription": "Little string to spare. Plan the whole route and improve the order to stay within the limit.",
  "expertDescription": "The string is exactly as long as a shortest possible route. You need to find an optimum.",
  "levelCustomNote": "Allowance changed to +{n}% (default: +{base}%).",
  "nextBoard": "Next board at this level",
  "randomIntro": "All 15 cities stay on the map. The level sets the range of required cities and the string allowance; we will choose the start and finish at random.",
  "shortestTag": "Efficient algorithms find a shortest path",
  "tourTag": "We seek the shortest complete route",
  "hardText": "It is easy to measure a given route. Guaranteeing that no other route is shorter is much harder. For large sets of cities, no general method is known that always does this efficiently. Small boards, such as those in this game, can nevertheless be solved exactly.",
  "helpScienceText": "Travelling from A to B and choosing the order of many visits are different tasks. Here we seek the shortest complete route. Below the board you will find a simple explanation, followed by an advanced section explaining NP-hardness and approximation.",
  "complexityPrecise": "An “exact solution” means a shortest possible route. “Polynomial time” means the number of operations is bounded by some polynomial in the input size. Such algorithms are known for shortest paths.",
  "npMeaningTitle": "What does NP-hard mean?",
  "npMeaning": "NP is a class of decision problems in which a “yes” answer has a certificate of polynomial length that can be checked in polynomial time. NP-hardness of TSP means that every problem in NP can be reduced in polynomial time to an appropriate TSP instance. If we could find the exact optimum for every such instance in polynomial time, we could solve every problem in NP in polynomial time too. This would imply P = NP, which has neither been proved nor ruled out. The statement concerns the general problem, not the difficulty of every small board."
});
  let lang = 'pl', challenge, points, matrix, exact, rope, slack = 30;
  let selectedLevel='warmup';
  let drag = null, preview = null, lastSnap = null, showOptimal = false, message = null, feasibility = null;
  let randomChallenge=null,restoreSuccessFocus=true;
  const levels=['warmup','classic','hard','expert'];
  const levelSettings={warmup:{min:5,max:7,slack:40},classic:{min:8,max:14,slack:30},hard:{min:11,max:13,slack:10},expert:{min:14,max:15,slack:0}};
  function orderBoards() { return levels.flatMap(function(level){
    return TSP_DATA.challenges.filter(function(c){return c.difficulty===level;}).sort(function(a,b){return a.cities.length-b.cities.length || (Number(a.id.slice(3))-Number(b.id.slice(3))) || a.id.localeCompare(b.id);});
  }); }
  let orderedBoards = orderBoards();
  let records = {};
  const storageKey = 'dioscuri-tsp-rope-v1';
  try { const saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); if (saved && typeof saved === 'object' && !Array.isArray(saved)) records = saved; } catch (_) {}
  const map = $('map'), cityElements = [], cityButtons = [];
  const labels = {
    'Warszawa':[21,-19,'start'],'Białystok':[-22,-22,'end'],'Gdańsk':[20,-20,'start'],'Katowice':[-18,29,'end'],
    'Kraków':[21,26,'start'],'Koszalin':[16,-22,'start'],'Lublin':[21,0,'start'],'Łódź':[21,21,'start'],
    'Olsztyn':[20,4,'start'],'Poznań':[19,-19,'start'],'Rzeszów':[20,27,'start'],'Szczecin':[20,-22,'start'],
    'Wrocław':[-18,-21,'end'],'Zielona Góra':[20,27,'start'],'Opole':[-20,4,'end']
  };
  function t(key, vars) {
    let value = I18N[lang][key] || key;
    if (key === 'randomIntro') value = lang === 'pl' ? 'Wszystkie ' + TSP_DATA.cities.length + ' miast pozostaje na mapie. Wybierz liczbę wymaganych miast, rodzaj trasy i zapas sznurka.' : 'All ' + TSP_DATA.cities.length + ' cities stay on the map. Choose the required city count, route type and extra string.';
    const levelKey = { levelWarmupMeta:'warmup', levelClassicMeta:'classic', levelHardMeta:'hard', levelExpertMeta:'expert' }[key];
    if (levelKey) {
      const entries = TSP_DATA.challenges.filter(function (c) { return c.difficulty === levelKey; });
      value = entries.length ? entries.length + (lang === 'pl' ? ' plansze · ' : ' boards · ') + Math.min(...entries.map(function(c){return c.cities.length;})) + '–' + Math.max(...entries.map(function(c){return c.cities.length;})) + (lang === 'pl' ? ' miast' : ' cities') : (lang === 'pl' ? 'Brak plansz w katalogu' : 'No boards in this catalogue');
    }
    if (TSP_DATA.mapKind === 'custom') {
      const custom = lang === 'pl' ? { title: TSP_DATA.name ? TSP_DATA.name.pl : 'Punkty na sznurku.', mapTitle:'Plansza z punktami', sea:'', mapCaption:'Plansza własna · j. = jednostki mapy' } : { title: TSP_DATA.name ? TSP_DATA.name.en : 'Points on a string.', mapTitle:'Board with points', sea:'', mapCaption:'Custom board · u. = map units' };
      if (Object.prototype.hasOwnProperty.call(custom, key)) value = custom[key];
    }
    if (vars) for (const key of Object.keys(vars)) value = value.replaceAll('{' + key + '}', String(vars[key]));
    return value;
  }
  function fmt(value) { return Math.max(0,value).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', {minimumFractionDigits:1,maximumFractionDigits:1}); }
  function tolerance(value) { return 1e-8 * Math.max(1, value); }
  function unitValue(value) { return fmt(value) + ' ' + t('unit'); }
  function pointList(route) { return route.map(function (i) { return points[i].x + ',' + points[i].y; }).join(' '); }
  function boardTitle(board){return board.id==='random'?t('randomName'):board[lang==='pl'?'titlePL':'titleEN'];}
  function boardOption(board){return t('boardOption',{title:boardTitle(board),n:board.cities.length});}
  function boardsForLevel(){return orderedBoards.filter(function(c){return c.difficulty===selectedLevel;});}
  function renderLevelPicker(){
    document.querySelectorAll('[data-level]').forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.level===selectedLevel));button.disabled=!orderedBoards.some(function(c){return c.difficulty===button.dataset.level;});});
    $('levelBoardCount').textContent=t('levelBoardsCount',{n:boardsForLevel().length});
    let description=t(selectedLevel+'Description');
    if(challenge&&slack!==challenge.defaultSlack)description+=' '+t('levelCustomNote',{n:slack,base:challenge.defaultSlack});
    $('levelDescription').textContent=description;
  }
  function fillBoardOptions(){
    const selected=challenge?challenge.id:boardsForLevel()[0].id;
    $('challengeSelect').replaceChildren();
    boardsForLevel().forEach(function(c){
      const option=document.createElement('option');option.value=c.id;option.textContent=boardOption(c);$('challengeSelect').appendChild(option);
    });
    if(randomChallenge&&randomChallenge.difficulty===selectedLevel){
      const group=document.createElement('optgroup');group.label=t('randomGroup');
      const option=document.createElement('option');option.value='random';option.textContent=boardOption(randomChallenge);group.appendChild(option);$('challengeSelect').appendChild(group);
    }
    $('challengeSelect').value=selected;
  }
  function applyLanguage() {
    document.documentElement.lang = lang;
    document.title = t('title') + ' · Dioscuri TDA';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    $('ptasFormula').setAttribute('aria-label',t('ptasFormulaLabel'));
    document.querySelectorAll('[data-tour-count]').forEach(function(el){el.textContent=el.dataset.tourCount.replace(/\B(?=(\d{3})+(?!\d))/g,lang==='pl'?'\u202f':',');});
    $('langPL').setAttribute('aria-pressed', String(lang === 'pl'));
    $('langEN').setAttribute('aria-pressed', String(lang === 'en'));
    $('mapTitle').textContent = t('mapTitle'); $('mapDescription').textContent = t('mapDescription');
    $('seaLabel').textContent = t('sea');
    $('coordinateAttribution').hidden=TSP_DATA.mapKind==='custom';
    $('closeHelp').setAttribute('aria-label',t('close'));
    $('remainingBar').setAttribute('aria-label',t('remainingAria'));
    $('settings').setAttribute('aria-label',t('settingsAria'));
    document.querySelector('.board').setAttribute('aria-label',t('boardAria'));
    document.querySelector('.sidebar').setAttribute('aria-label',t('sidebarAria'));
    ['closeRandom','closeSuccess'].forEach(function(id){$(id).setAttribute('aria-label',t('close'));});
    $('randomButton').setAttribute('aria-label',t('randomTitle'));
    for(const option of $('randomCount').options)option.textContent=t('citiesCount',{n:option.value});
    fillBoardOptions();
    if (rope) render(); else renderLevelPicker();
    if(rope&&rope.state.complete)updateSuccess();
  }
  function buildBoard() {
    $('country').setAttribute('d',TSP_DATA.outline);
    $('pegs').replaceChildren(); $('inactivePegs').replaceChildren(); $('cityButtons').replaceChildren();
    cityElements.length=0; cityButtons.length=0;
    const ns='http://www.w3.org/2000/svg';
    TSP_DATA.cities.filter(function(p){return !challenge.cities.includes(p.name);}).forEach(function(p){
      const g=document.createElementNS(ns,'g'),offset=Object.prototype.hasOwnProperty.call(labels,p.name)?labels[p.name]:[20,-18,'start'];
      g.setAttribute('class','peg inactive');g.dataset.name=p.name;g.setAttribute('transform','translate('+p.x+','+p.y+')');
      g.innerHTML='<circle class="peg-shadow" cy="3" r="10"/><circle class="peg-dot" r="9"/><text class="map-label" x="'+offset[0]+'" y="'+offset[1]+'" text-anchor="'+offset[2]+'"></text>';
      g.querySelector('.map-label').textContent=p.name;$('inactivePegs').appendChild(g);
    });
    points.forEach(function(p,i) {
      const g=document.createElementNS(ns,'g');
      g.setAttribute('class','peg active'); g.dataset.city=String(i); g.dataset.name=p.name; g.setAttribute('transform','translate('+p.x+','+p.y+')');
      const offset=Object.prototype.hasOwnProperty.call(labels,p.name)?labels[p.name]:[20,-18,'start'];
      g.innerHTML='<circle class="peg-glow" r="23"/><circle class="peg-shadow" cy="4" r="13"/><circle class="peg-ring" r="22"/><path class="peg-wrap" d="M 0 -16 A 16 16 0 1 1 -13 9"/><circle class="peg-dot" r="12"/><text class="peg-order" y=".5"></text><text class="map-label" x="'+offset[0]+'" y="'+offset[1]+'" text-anchor="'+offset[2]+'"></text>';
      g.querySelector('.map-label').textContent=p.name;
      $('pegs').appendChild(g); cityElements.push(g);
      const button=document.createElement('button');button.className='city-button';button.type='button';button.dataset.city=String(i);
      const number=document.createElement('span');number.className='city-number';
      const name=document.createElement('span');name.textContent=p.name;
      button.append(number,name);button.addEventListener('click',function(){cancelDrag();chooseCity(i);});
      $('cityButtons').appendChild(button);cityButtons.push(button);
    });
  }
  function loadChallenge(id) {
    closeSuccess(false);
    cancelDrag(false);
    challenge=id==='random'?randomChallenge:TSP_DATA.challenges.find(function(c){return c.id===id;});
    if(!challenge)throw new Error('Unknown board.');
    selectedLevel=challenge.difficulty;
    slack=challenge.defaultSlack;
    points=challenge.cities.map(function(name){return TSP_DATA.cities.find(function(p){return p.name===name;});});
    matrix=TSPCore.distanceMatrix(points);
    const start=challenge.cities.indexOf(challenge.start),end=challenge.cities.indexOf(challenge.end);
    exact=TSPCore.solveExact(matrix,start,end);
    rope=TSPRope.createGame({matrix:matrix,start:start,end:end,budget:exact.length*(1+slack/100)});
    message=null;feasibility=null;showOptimal=false;
    fillBoardOptions();$('challengeSelect').value=id;buildBoard();render();
  }
  function defaultStatus(state) {
    if (state.complete) return t('statusDone');
    if (state.cycle && state.visitedCount===points.length) return t('statusReturn',{n:fmt(matrix[state.current][state.end])});
    if (!state.cycle && state.remainingCities===1) return t('statusLast',{end:challenge.end});
    if (state.route.length===1) return t(state.cycle?'statusStartCycle':'statusStartPath',{start:challenge.start,end:challenge.end});
    return t('statusMid');
  }
  function setMessage(key,type,vars) { message={key:key,type:type || 'error',vars:vars}; }
  function rejection(reason) {
    const keys={'too-long':'errTooLong','finish-too-early':'errFinish','premature-close':'errReturn','already-visited':'errVisited','budget-below-used':'errBudget'};
    if(reason!=='current-city' && reason!=='at-start' && reason!=='complete') setMessage(keys[reason] || 'errGeneric');
  }
  function chooseCity(index) {
    const action=rope.append(index);
    if(action.ok) {
      if(action.state.complete)cancelDrag(false);
      message=null;feasibility=null;recordComplete();render();
    }
    else {rejection(action.reason);renderStatus();}
    return action;
  }
  function recordComplete() {
    const state=rope.state;
    if(!state.complete)return;
    const key=recordKey();
    const old=records[key];
    if(!Number.isFinite(old)||state.committedLength<old) {
      records[key]=state.committedLength;
      try{localStorage.setItem(storageKey,JSON.stringify(records));}catch(_){}
    }
  }
  function recordKey(){
    return JSON.stringify([challenge.id,points.map(function(p){return [p.name,p.x,p.y];}),challenge.start,challenge.end]);
  }
  function renderStatus() {
    const state=rope.state;
    $('status').textContent=message?t(message.key,message.vars):defaultStatus(state);
    $('status').className='status-text'+(message?' '+message.type:(state.complete?' success':''));
  }
  function renderMetrics() {
    if(!rope)return;
    const s=rope.state;
    const left=preview?preview.remaining:s.remaining;
    const ratio=s.budget?Math.max(0,Math.min(1,left/s.budget)):0;
    $('remainingValue').textContent=fmt(left);
    $('mobileRemaining').textContent=unitValue(left)+' · '+Math.round(ratio*100)+'%';
    $('remainingFill').style.width=(ratio*100)+'%';
    $('remainingFill').style.background=(preview&&preview.clamped)||ratio<.05?'#ffa391':ratio<.18?'#f2ce85':'#8ce0cf';
    $('remainingPercent').textContent=Math.round(ratio*100)+'%';
    $('remainingBar').setAttribute('aria-valuenow',String(Math.round(ratio*100)));
    $('remainingBar').setAttribute('aria-valuetext',unitValue(left));
    $('committedValue').textContent=unitValue(s.committedLength);
    $('budgetValue').textContent=unitValue(s.budget);
    $('liveNote').textContent=preview?t('liveDragging',{n:fmt(preview.actualDistance)}):t(s.complete?'liveDone':'liveIdle');
    $('spoolTag').textContent=t(s.complete?'doneTag':preview?(preview.clamped?'tautTag':'inHandTag'):left<tolerance(s.budget)?'spoolEmpty':'ready');
    $('spoolWind').style.transform='rotate('+((s.budget-left)*.5)+'deg) scale('+(0.72+0.28*ratio)+')';
    $('mapInstruction').textContent=t(s.complete?'mapDone':preview&&preview.clamped?'taut':drag?'dragging':'grab');
  }
  function renderInteraction() {
    if(!rope)return;
    const s=rope.state,current=points[s.current];
    if(preview && !s.complete) {
      const end=preview.endpoint;
      $('freeRope').setAttribute('d','M '+current.x+' '+current.y+' L '+end.x+' '+end.y);
      $('freeRope').setAttribute('visibility',preview.actualDistance>2?'visible':'hidden');
      $('freeRope').classList.toggle('taut',preview.clamped);
      $('tip').setAttribute('transform','translate('+end.x+','+end.y+')');
      $('reachCircle').setAttribute('cx',current.x);$('reachCircle').setAttribute('cy',current.y);
      $('reachCircle').setAttribute('r',Math.max(0,s.remaining));
      $('reachCircle').setAttribute('visibility',s.remaining<700?'visible':'hidden');
    } else {
      $('freeRope').setAttribute('visibility','hidden');$('reachCircle').setAttribute('visibility','hidden');
      $('tip').setAttribute('transform','translate('+current.x+','+current.y+')');
    }
    $('tip').setAttribute('visibility',s.complete?'hidden':'visible');
    renderMetrics();
  }
  function render() {
    renderLevelPicker();
    const s=rope.state,route=s.route,prior=route.length>1?route[route.length-2]:-1;
    $('startCity').textContent=challenge.start;$('finishCity').textContent=challenge.end;
    $('mapBadge').textContent=t('pegs',{n:points.length,total:TSP_DATA.cities.length});
    $('missionText').textContent=t('mission',{n:points.length});
    $('missionNote').textContent=slack!==challenge.defaultSlack?t('customSlack',{n:slack}):t(points.length===TSP_DATA.cities.length?'allRequired':'missionNote',{total:TSP_DATA.cities.length});
    $('difficultyBadge').textContent=t(challenge.difficulty);
    $('difficultyBadge').className='difficulty-badge '+challenge.difficulty;
    $('difficultyBadge').title=t('defaultSlackNote',{n:challenge.defaultSlack});
    $('boardSuccess').hidden=!s.complete;$('missionStrip').hidden=s.complete;
    document.querySelector('.board').classList.toggle('completed',s.complete);
    $('slackOutput').textContent='+'+slack+'%';$('slackInput').value=String(slack);
    const line=pointList(route);
    ['ropeBase','ropeTop','ropeFiber'].forEach(function(id){$(id).setAttribute('points',line);});
    $('optimalLine').setAttribute('points',pointList(exact.route));
    $('optimalLine').setAttribute('visibility',showOptimal?'visible':'hidden');
    $('optimalLegend').hidden=!showOptimal;
    points.forEach(function(p,i){
      const pos=route.indexOf(i),visited=pos!==-1,isCurrent=i===s.current;
      const locked=i===s.end&&!s.complete&&((s.cycle&&s.visitedCount<points.length)||(!s.cycle&&s.remainingCities>1));
      const g=cityElements[i];
      g.setAttribute('class','peg active'+(visited?' visited':'')+(i===s.start?' start':'')+(i===s.end?' finish':'')+(isCurrent?' current':'')+(locked?' locked':''));
      g.querySelector('.peg-order').textContent=visited?String(pos+1):'';
      const b=cityButtons[i];
      const canClose=s.cycle&&i===s.start&&s.visitedCount===points.length&&!s.complete;
      const canUndo=i===prior&&route.length>1&&!canClose;
      b.disabled=isCurrent||(!canUndo&&!canClose&&(visited||locked))||(s.complete&&!canUndo);
      b.className='city-button'+(isCurrent?' current':canUndo?' previous':visited?' wound':'');
      b.firstChild.textContent=canUndo?'−':visited?String(pos+1):locked?'·':'';
      b.setAttribute('aria-label',t(canUndo?'undoTo':'selectCity',{city:p.name})+(locked&&!canUndo&&!isCurrent?' ('+t('lockedCity')+')':''));
      b.title=isCurrent?t('currentCity'):canUndo?t('undoTo',{city:p.name}):locked?t('lockedCity'):visited?t('woundCity'):t('selectCity',{city:p.name});
    });
    $('visitedValue').textContent=s.visitedCount+' / '+points.length;
    $('cityProgress').replaceChildren();
    for(let i=0;i<points.length;i++){const piece=document.createElement('i');if(i<s.visitedCount)piece.className='done';$('cityProgress').appendChild(piece);}
    $('undoButton').disabled=route.length<=1;$('resetButton').disabled=route.length<=1;
    $('checkButton').disabled=s.complete;
    const canClose=s.cycle&&s.visitedCount===points.length&&!s.complete;
    $('closeLoopButton').hidden=!canClose;$('closeLoopButton').textContent=t('closeLoop',{city:challenge.start});
    $('routeChips').replaceChildren();
    route.forEach(function(index,pos){
      const b=document.createElement('button');b.className='route-chip';b.type='button';b.disabled=pos===route.length-1;
      const num=document.createElement('b');num.textContent=String(pos+1);
      b.append(num,document.createTextNode(points[index].name));b.setAttribute('aria-label',t('rewindTo',{city:points[index].name}));
      b.addEventListener('click',function(){cancelDrag();const action=rope.rewindTo(pos);if(action.ok){message=null;feasibility=null;render();$('undoButton').focus();}});
      $('routeChips').appendChild(b);
    });
    $('optimalButton').textContent=t(showOptimal?'hideOptimal':'showOptimal');$('optimalButton').setAttribute('aria-pressed',String(showOptimal));
    $('optimalCard').hidden=!showOptimal;$('optimalCard').replaceChildren();
    if(showOptimal){
      const p=document.createElement('div');p.textContent=t('optText');const n=document.createElement('strong');n.textContent=unitValue(exact.length);
      const sub=document.createElement('div');sub.textContent=t('optSub');$('optimalCard').append(p,n,sub);
    }
    $('result').hidden=!s.complete;
    if(s.complete){
      const percent=Math.max(0,(s.committedLength/exact.length-1)*100);
      $('resultText').textContent=t(s.committedLength-exact.length<=tolerance(exact.length)?'resultPerfect':'resultOther');
      $('resultLength').textContent=unitValue(s.committedLength);
      $('resultMinimum').textContent=unitValue(exact.length);
      $('resultExcess').textContent='+'+fmt(percent)+'%';
      $('resultRemaining').textContent=unitValue(s.remaining);
    }
    const best=records[recordKey()];$('bestRecord').hidden=!Number.isFinite(best);
    if(Number.isFinite(best)){
      const n=document.createElement('strong');n.textContent=unitValue(best);$('bestRecord').replaceChildren(document.createTextNode(t('best')),n);
    }
    renderFeasibility();renderStatus();renderInteraction();
  }
  function updateSuccess(){
    const s=rope.state;
    const perfect=s.committedLength-exact.length<=tolerance(exact.length);
    $('successSummary').textContent=t('winSummary',{n:points.length});
    $('successAward').textContent=t(perfect?'perfectAward':'completeAward');
    $('winLength').textContent=unitValue(s.committedLength);
    $('winRemaining').textContent=unitValue(s.remaining);
    $('winEfficiency').textContent=t('winEfficiency',{min:unitValue(exact.length),p:fmt(Math.max(0,(s.committedLength/exact.length-1)*100)),slack:slack});
    $('nextBoardButton').textContent=t(challenge.id==='random'?'generate':'nextBoard');
  }
  function openSuccess(){
    if(!rope.state.complete)return;
    cancelDrag(false);renderInteraction();updateSuccess();
    restoreSuccessFocus=true;
    if(!$('successDialog').open)$('successDialog').showModal();
    $('nextBoardButton').focus();
  }
  function closeSuccess(restoreFocus){
    restoreSuccessFocus=restoreFocus!==false;
    if($('successDialog').open)$('successDialog').close();
  }
  function resetRoute(){
    closeSuccess(false);cancelDrag();rope.rewindTo(0);message=null;feasibility=null;render();
  }
  function nextBoard(){
    closeSuccess(false);
    if(challenge.id==='random'){generateRandomBoard({count:challenge.cities.length,cycle:challenge.start===challenge.end,extra:challenge.defaultSlack});return;}
    const choices=boardsForLevel(),at=choices.findIndex(function(c){return c.id===challenge.id;});
    loadChallenge(choices[(at+1)%choices.length].id);
    $('challengeSelect').focus();
  }
  function fillRandomCounts(wanted){
    const level=levels.find(function(name){return levelSettings[name].slack===Number($('randomLevel').value);});
    const base=levelSettings[level];
    const settings={min:Math.min(base.min,TSP_DATA.cities.length),max:Math.min(base.max,TSP_DATA.cities.length)};
    const count=Math.max(settings.min,Math.min(settings.max,Number(wanted)||settings.min));
    $('randomCount').replaceChildren();
    for(let n=settings.min;n<=settings.max;n++){const option=document.createElement('option');option.value=String(n);option.textContent=t('citiesCount',{n:n});$('randomCount').appendChild(option);}
    $('randomCount').value=String(count);
  }
  function openRandomDialog(){
    cancelDrag();$('randomLevel').value=String(levelSettings[selectedLevel].slack);
    fillRandomCounts(challenge.cities.length);$('randomMode').value=challenge.start===challenge.end?'cycle':'path';
    $('randomDialog').showModal();
  }
  function generateRandomBoard(configuration){
    const count=configuration?configuration.count:Number($('randomCount').value),cycle=configuration?configuration.cycle:$('randomMode').value==='cycle',extra=configuration?configuration.extra:Number($('randomLevel').value);
    const cityNames=TSP_DATA.cities.map(function(p){return p.name;});
    for(let i=cityNames.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const value=cityNames[i];cityNames[i]=cityNames[j];cityNames[j]=value;}
    const selected=cityNames.slice(0,count);
    randomChallenge={id:'random',cities:selected,start:selected[0],end:cycle?selected[0]:selected[selected.length-1],defaultSlack:extra,difficulty:extra===0?'expert':extra===10?'hard':extra===40?'warmup':'classic'};
    if($('randomDialog').open)$('randomDialog').close();
    loadChallenge('random');$('challengeSelect').focus();
  }
  function renderFeasibility(){
    $('feasibility').hidden=!feasibility;
    if(feasibility){
      $('feasibility').className='feasibility'+(feasibility.enough?'':' warning');
      $('feasibility').textContent=t(feasibility.enough?'feasible':'infeasible',{n:fmt(feasibility.enough?feasibility.required:feasibility.shortage),left:fmt(feasibility.left)});
    }
  }
  function checkRemaining(){
    cancelDrag();const s=rope.state;
    if(s.complete)return;
    const seen=new Set(s.route);
    const indices=[s.current];
    for(let i=0;i<points.length;i++)if(!seen.has(i)&&i!==s.end)indices.push(i);
    if(!indices.includes(s.end))indices.push(s.end);
    const reduced=indices.map(function(i){return indices.map(function(j){return matrix[i][j];});});
    const completion=TSPCore.solveExact(reduced,0,indices.indexOf(s.end));
    const shortage=completion.length-s.remaining;
    feasibility={enough:shortage<=tolerance(s.budget),required:completion.length,shortage:Math.max(0,shortage),left:Math.max(0,-shortage)};
    renderFeasibility();
  }
  function cancelDrag(shouldRender){
    const previous=drag;drag=null;preview=null;lastSnap=null;map.classList.remove('dragging');
    if(previous){try{if(map.hasPointerCapture(previous.id))map.releasePointerCapture(previous.id);}catch(_){}}
    if(shouldRender!==false && rope)renderInteraction();
  }
  function svgPoint(event){
    const matrix=map.getScreenCTM();if(!matrix)return null;
    const p=map.createSVGPoint();p.x=event.clientX;p.y=event.clientY;
    return p.matrixTransform(matrix.inverse());
  }
  function nearestVisibleCity(p,radius){
    let best=null,distance=radius;
    for(const city of TSP_DATA.cities){
      const d=Math.hypot(p.x-city.x,p.y-city.y);
      if(d<distance){distance=d;best=city;}
    }
    return best?{name:best.name,index:challenge.cities.indexOf(best.name)}:null;
  }
  function closestCity(p,radius){
    const nearest=nearestVisibleCity(p,radius);
    return nearest?nearest.index:-1;
  }
  function hitRadius(){
    const transform=map.getScreenCTM();
    const scale=transform?Math.hypot(transform.a,transform.b):1;
    return Math.max(24,22/Math.max(.2,scale));
  }
  // Pulling back along the last segment lifts the last loop off its peg.
  // Its length is immediately available to the loose end, so retraction also
  // works with an empty spool. Crossing any other segment has no effect.
  function retractAlongLastSegment(p,radius,previousPointer){
    const s=rope.state;
    if(s.route.length<2)return false;
    const previous=s.route[s.route.length-2],a=points[s.current],b=points[previous];
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    if(length<1e-8)return false;
    const vx=p.x-a.x,vy=p.y-a.y;
    const along=(vx*dx+vy*dy)/length;
    const sideways=Math.abs(vx*dy-vy*dx)/length;
    const retreat=((p.x-previousPointer.x)*dx+(p.y-previousPointer.y)*dy)/length;
    if(retreat>.2&&along>6&&along<=length+radius*.4&&sideways<Math.min(22,radius*.55)){
      const popped=s.current;
      rope.unwind();message=null;feasibility=null;
      lastSnap=popped;
      render();
      return true;
    }
    return false;
  }
  function movePointer(event){
    if(!drag||event.pointerId!==drag.id)return;
    const p=svgPoint(event);if(!p)return;
    const radius=hitRadius();
    retractAlongLastSegment(p,radius,drag.point);
    drag.point=p;
    if(lastSnap!==null&&Math.hypot(p.x-points[lastSnap].x,p.y-points[lastSnap].y)>radius+10)lastSnap=null;
    const hit=closestCity(p,radius);
    if(hit!==-1&&hit!==lastSnap){
      lastSnap=hit;
      if(hit!==rope.state.current)chooseCity(hit);
    }
    preview=rope.state.complete?null:rope.preview(p,points);
    renderInteraction();
  }
  map.addEventListener('pointerdown',function(event){
    if(!rope||drag||event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0))return;
    const p=svgPoint(event);if(!p)return;
    const nearest=nearestVisibleCity(p,hitRadius()),hit=nearest?nearest.index:-1;
    if(hit===-1){if(nearest){setMessage('inactiveCity');renderStatus();}return;}
    event.preventDefault();
    drag={id:event.pointerId,point:p};lastSnap=hit;
    map.classList.add('dragging');
    try{map.setPointerCapture(event.pointerId);}catch(_){}
    if(hit!==rope.state.current)chooseCity(hit);
    preview=rope.state.complete?null:rope.preview(p,points);renderInteraction();
  });
  map.addEventListener('pointermove',movePointer);
  map.addEventListener('pointerup',function(event){if(drag&&event.pointerId===drag.id){movePointer(event);cancelDrag();}});
  map.addEventListener('pointercancel',function(event){if(drag&&event.pointerId===drag.id)cancelDrag();});
  map.addEventListener('lostpointercapture',function(event){if(drag&&event.pointerId===drag.id)cancelDrag();});
  window.addEventListener('blur',function(){cancelDrag();});
  window.addEventListener('resize',function(){cancelDrag();});
  function unwind(){
    cancelDrag();const result=rope.unwind();
    if(result.ok){message=null;feasibility=null;render();}
  }
  $('undoButton').addEventListener('click',unwind);
  $('resetButton').addEventListener('click',resetRoute);
  $('closeLoopButton').addEventListener('click',function(){cancelDrag();chooseCity(rope.state.start);});
  $('checkButton').addEventListener('click',checkRemaining);
  $('optimalButton').addEventListener('click',function(){cancelDrag();showOptimal=!showOptimal;render();});
  $('challengeSelect').addEventListener('change',function(){loadChallenge(this.value);});
  document.querySelectorAll('[data-level]').forEach(function(button){button.addEventListener('click',function(){if(this.dataset.level===selectedLevel)return;const first=orderedBoards.find(function(c){return c.difficulty===this.dataset.level;},this);if(first)loadChallenge(first.id);});});
  $('slackInput').addEventListener('input',function(){
    cancelDrag();const next=Number(this.value);
    const result=rope.setBudget(exact.length*(1+next/100));
    if(result.ok){slack=next;message=null;feasibility=null;}
    else{this.value=String(slack);rejection(result.reason);}
    render();
  });
  $('langPL').addEventListener('click',function(){cancelDrag();lang='pl';applyLanguage();});
  $('langEN').addEventListener('click',function(){cancelDrag();lang='en';applyLanguage();});
  $('randomButton').addEventListener('click',openRandomDialog);
  $('randomLevel').addEventListener('change',function(){fillRandomCounts($('randomCount').value);});
  $('closeRandom').addEventListener('click',function(){$('randomDialog').close();$('randomButton').focus();});
  $('generateButton').addEventListener('click',function(){generateRandomBoard();});
  $('showResultButton').addEventListener('click',openSuccess);
  $('closeSuccess').addEventListener('click',function(){closeSuccess(true);});
  $('viewRouteButton').addEventListener('click',function(){closeSuccess(true);});
  $('retryButton').addEventListener('click',function(){resetRoute();const first=cityButtons.find(function(b){return !b.disabled;});if(first)first.focus();});
  $('nextBoardButton').addEventListener('click',nextBoard);
  $('successDialog').addEventListener('close',function(){if(restoreSuccessFocus&&rope&&rope.state.complete)$('showResultButton').focus();restoreSuccessFocus=true;});
  function closeHelp(){ $('helpDialog').close();$('helpButton').focus(); }
  $('helpButton').addEventListener('click',function(){cancelDrag();$('helpDialog').showModal();});
  $('closeHelp').addEventListener('click',closeHelp);$('playButton').addEventListener('click',closeHelp);
  $('helpScienceLink').addEventListener('click',function(){cancelDrag();$('helpDialog').close();});
  $('helpDialog').addEventListener('click',function(event){if(event.target===this){const b=this.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)closeHelp();}});
  document.addEventListener('keydown',function(event){
    const tag=document.activeElement&&document.activeElement.tagName;
    if(event.key==='Escape'){cancelDrag();return;}
    if($('helpDialog').open||$('successDialog').open||$('randomDialog').open||['INPUT','SELECT','TEXTAREA'].includes(tag))return;
    if(event.key==='Backspace'||((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z')){
      event.preventDefault();unwind();
    }
  });
  Object.assign(I18N.pl, { resources:'Dane i rozbudowa', notebook:'Notebook generatora', pythonModule:'Moduł Pythona', jsonData:'Katalog JSON', extensionGuide:'Instrukcja rozbudowy', importJSON:'Wczytaj własny JSON', resetCatalogue:'Katalog podstawowy', downloadJSON:'Pobierz bieżący JSON', resourceHint:'Notebook tworzy nowe plansze. Gotowy JSON możesz wczytać tutaj bez zmieniania strony.' });
  Object.assign(I18N.en, { resources:'Data and extensions', notebook:'Generator notebook', pythonModule:'Python module', jsonData:'JSON catalogue', extensionGuide:'Extension guide', importJSON:'Load your JSON', resetCatalogue:'Default catalogue', downloadJSON:'Download current JSON', resourceHint:'Use the notebook to create new boards. Load the resulting JSON here without changing the website.' });
  function loadCatalogue(raw) {
    const next = TSPCatalogue.validate(raw);
    cancelDrag(false); closeSuccess(false);
    TSP_DATA = next; randomChallenge = null; challenge = null;
    orderedBoards = orderBoards();
    const first = next.challenges.find(function(c){return c.id===next.defaultChallenge;});
    selectedLevel = first.difficulty;
    $('randomLevel').value=String(levelSettings[selectedLevel].slack);fillRandomCounts(first.cities.length);
    loadChallenge(first.id);applyLanguage();
  }
  loadCatalogue(initialData);
  return Object.freeze({loadCatalogue:loadCatalogue, getCatalogue:function(){return JSON.parse(JSON.stringify(TSP_DATA));}, getState:function(){return {challenge:challenge.id, language:lang, route:rope.state, optimum:exact.length};}});
}

/* All resource URLs are resolved from this script, independent of the public URL. */
(function () {
  'use strict';
  const assetBase = new URL('.', document.currentScript.src);
  let app = null, loadSerial = 0;
  const feedback = document.getElementById('catalogueStatus');
  function report(message, error) { feedback.textContent = message; feedback.classList.toggle('catalogue-error', !!error); }
  function language() { return document.documentElement.lang === 'en' ? 'en' : 'pl'; }
  function activate(data, serial) {
    if (serial !== loadSerial) return;
    if (app) app.loadCatalogue(data); else { app = startTSP(data); window.TSPApp = app; }
    document.getElementById('fatalError').hidden = true;
    report((language()==='pl'?'Wczytano plansze: ':'Boards loaded: ') + data.challenges.length, false);
  }
  async function loadDefault() {
    const serial = ++loadSerial;
    report(language()==='pl'?'Wczytuję katalog…':'Loading catalogue…', false);
    try {
      const response = await fetch(new URL('TSP.config.json', assetBase), {cache:'no-cache'});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const text = await response.text();
      const data = TSPCatalogue.parse(text);
      activate(data, serial);
    } catch (error) {
      if (serial !== loadSerial) return;
      report((language()==='pl'?'Nie udało się wczytać katalogu. Uruchom start_local.py albo wybierz plik JSON. ':'Could not load the catalogue. Run start_local.py or select a JSON file. ') + error.message, true);
    }
  }
  document.getElementById('catalogueFile').addEventListener('change', async function () {
    const file = this.files && this.files[0]; if (!file) return;
    const serial = ++loadSerial;
    try {
      if (file.size > TSPCatalogue.MAX_BYTES) throw new Error('Maximum JSON size: 2 MB.');
      const data = TSPCatalogue.parse(await file.text());
      activate(data, serial);
    } catch (error) { if (serial === loadSerial) report((language()==='pl'?'Nieprawidłowy katalog. ':'Invalid catalogue. ') + error.message, true); }
    finally { this.value = ''; }
  });
  document.getElementById('defaultCatalogue').addEventListener('click', loadDefault);
  document.getElementById('downloadCatalogue').addEventListener('click', function () {
    if (!app) return;
    const blob = new Blob([JSON.stringify(app.getCatalogue(),null,2)+'\n'], {type:'application/json'});
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href=url;link.download='TSP.config.json';document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);
  });
  loadDefault();
})();
