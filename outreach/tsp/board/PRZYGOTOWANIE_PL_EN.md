# TSP — przygotowanie mapy, deski i kart

## Polski

### Do czego służy mapa?

**Mapa służy przede wszystkim jako wzornik rozmieszczenia kołków w desce do fizycznego demonstratora.** Przenosimy na deskę środki zaznaczonych miast, montujemy w nich kołki, a gracze prowadzą między nimi sznurek. Wydruk może pozostać na desce jako tło z nazwami miast.

Problem komiwojażera (TSP) polega na znalezieniu najkrótszej trasy odwiedzającej każde wymagane miasto raz, zwykle z powrotem do startu. W tej talii są też trasy otwarte: start i meta są wtedy różnymi miastami.

### 1. Przygotuj zestaw

- Płaska, sztywna deska mieszcząca cały arkusz wzornika **320 × 320 mm**, z miejscem przy krawędziach na montaż.
- Wzornik punktów oraz mapa z nazwami miast; wydruk w rozmiarze rzeczywistym, na jednym arkuszu lub jako cztery kafle A4.
- **17 kołków** o jednakowej średnicy, stabilnych i z zaokrąglonymi końcami; najlepiej z możliwością wyjęcia nieużywanych kołków. Czytelne etykiety miast.
- Sznurek jednego rodzaju i grubości, mało rozciągliwy; docelowo odcinki oznaczone **TSP-01–TSP-16**.
- Karty PL lub EN, miarka, ołówek i taśma do sklejenia wydruku; narzędzia potrzebne do przygotowania deski.

### 2. Wydrukuj i sprawdź skalę

Źródłem skali jest dostarczony [PDF wzornika](TSP_mapa_Polski_320mm.pdf). **320 × 320 mm to rozmiar strony; grafika mapy na tej stronie zajmuje 288,400 × 288,400 mm.** Nie powiększaj samej mapy do 320 mm. Dostępny jest też [SVG](TSP_mapa_Polski_320mm.svg) oraz [ODG wyrównany do PDF](TSP_mapa_Polski_320mm.odg). W ODG można edytować nazwy miast, w tym poprawiony zapis „Łódź”; kontur i punkty pozostają jedną bitmapą.

1. Najpierw wykonaj próbę na zwykłym papierze. Wybierz **100% / rzeczywisty rozmiar / 1:1**, bez dopasowania do strony.
2. Na zwykłej drukarce użyj [wersji na cztery A4](TSP_mapa_Polski_4xA4_1do1.pdf): drukuj **jednostronnie**, bez dodatkowego podziału „plakat”. Każdy kafel przedstawia obszar **165 × 165 mm**. Zmierz belkę kontrolną — musi mieć **100 mm**. Belka jest w pliku 4×A4; pełny oryginalny PDF jej nie zawiera.
3. Ułóż kafle według oznaczeń, przytnij wskazane marginesy i dopasuj znaki oraz fragmenty mapy w pasach **10 mm zakładki**. Zakładki nakładają się na siebie; nie dodawaj między nimi odstępu. Sklej arkusze taśmą.
4. Sprawdź pełny, złożony obszar wzornika: **320 × 320 mm** oraz zgodność linii i punktów na łączeniach. Dopiero potem przenoś środki na deskę. Pełny PDF możesz też wydrukować na odpowiednio dużym arkuszu w skali 100%, zachowując obszar strony 320 × 320 mm.

### 3. Przenieś punkty i zamontuj kołki

1. Ułóż sklejony wzornik płasko na desce i unieruchom go. Zaznacz **środek każdego z 17 punktów**; nie wyznaczaj położenia kołka na podstawie przesuniętego napisu z nazwą miasta.
2. Przed montażem sprawdź komplet punktów i ich etykiety. Przygotuj otwory w zaznaczonych środkach, dobierając ich wymiar do średnicy kołków.
3. Zamontuj kołki stabilnie, na jednakowej wysokości roboczej. Wygładź i zaokrąglij ich końce. Montaż wykonaj przed zajęciami.
4. Umieść nazwy miast obok właściwych kołków, tak aby sznurek nie zasłaniał całej etykiety. Możesz pozostawić mapę jako tło lub użyć oddzielnych podpisów.

Obecna talia korzysta z **puli 15 miast**. **Bydgoszcz i Kielce są na tej 17-punktowej desce na razie nieaktywne.** Każda karta wskazuje własny podzbiór miast — obecne zadania mają od 5 do 15 miast. Podczas gry używaj wyłącznie miast wymienionych na wybranej karcie. Nieużywane kołki nie powinny wymuszać zakrętów ani dodatkowego owijania; wyjmij je, jeśli przeszkadzają w prostym przebiegu trasy.

### 4. Przygotuj karty i sznurki

Pobierz [karty po polsku](../pdf/TSP_16_kart_PL_A4_duplex.pdf) lub [po angielsku](../pdf/TSP_16_kart_EN_A4_duplex.pdf). Drukuj A4 pionowo, w skali 100%, dwustronnie z obrotem po długiej krawędzi. Najpierw sprawdź strony 1–2: numery zadania i odwrotu muszą do siebie pasować. Następnie wydrukuj talię i wytnij karty wzdłuż ramek oraz linii podziału.

Na **awersie** są kod karty, start, meta, lista miast i miejsce na długość sznurka. Na **rewersie** jest schemat oraz przykładowa kolejność odwiedzania miast.

Długości sznurków ustalamy po próbach na gotowej desce. Stosuj ten sam rodzaj sznurka, jednakowy sposób zaczepiania na starcie i mecie oraz jednakowe prowadzenie wokół kołków. Między kołkami prowadź sznurek prosto, bez dodatkowych okrążeń. Napinaj go lekko, **bez rozciągania**. Do pomiaru rozprostuj odcinek i zmierz go miarką, również bez rozciągania.

**Suma odległości między środkami punktów nie jest długością gotowego sznurka.** Sznurek prowadzony wokół kołków potrzebuje długości zależnej również od ich średnicy, sposobu owijania, mocowania końców i przyjętego zapasu. Po testach wpisz ustaloną długość na kartę i do [arkusza pomiarów sznurków](../print/TSP_dlugosci_sznurkow.csv), a odcinek oznacz tym samym kodem **TSP-01, TSP-02, …, TSP-16**. Do czasu pomiarów pola długości pozostają puste.

[Tabela długości referencyjnych — TSP_dlugosci_referencyjne.csv](TSP_dlugosci_referencyjne.csv) podaje **przybliżone długości geometryczne w centymetrach**, zaokrąglone do 0,1 cm. Obliczono je dla środków punktów tego wzornika: [TSP_mapa_geometria.json](TSP_mapa_geometria.json), z oszacowaną niepewnością odczytu środków około **±0,3 mm**. Tabela służy do porównań z pomiarami; nie podaje gotowych długości sznurków do cięcia.

Rewersy 16 kart przeliczono dla tych samych punktów. Optymalność dotyczy prostych odcinków między ich środkami; owijanie fizycznych kołków może zmienić najlepszą kolejność. Geometria gry internetowej pozostaje osobna. Dawne długości 94, 81, 63,5 i 80,5 nie odpowiadają nowym minimom po zastosowaniu jednego wspólnego przelicznika. Stara grafika w ODG była też około 4% większa niż w dostarczonym PDF. Do tej wersji używaj wyrównanego wzornika i nowych pomiarów.

### 5. Zagraj i sprawdź wynik

1. Wybierz kartę oraz sznurek z takim samym kodem. Prowadzący powinien wcześniej sprawdzić, że przy ustalonym sposobie mocowania da się wykonać zadanie.
2. Zacznij w podanym mieście, odwiedź każde wymagane miasto dokładnie raz i zakończ na mecie. Jeśli start i meta są takie same, wróć do startu na końcu.
3. Wypróbuj różne kolejności. Między kolejnymi miastami utrzymuj prosty przebieg sznurka i ten sam sposób jego prowadzenia.
4. **Zadanie jest zaliczone**, gdy końce i wszystkie wizyty są poprawne, a sznurek bez rozciągania wystarcza na całą trasę oraz ustalone mocowanie. Pozostały zapas jest dozwolony. Każda poprawna trasa mieszcząca się w tym limicie jest rozwiązaniem.
5. Obejrzyj rewers i porównaj pomysły. Jest to przykład do omówienia; geometryczna trasa referencyjna nie potwierdza sama w sobie optymalności na fizycznych kołkach.

**MST jest oddzielną grą:** wybieramy krawędzie narysowane na karcie, aby połączyć wszystkie wskazane wierzchołki bez cykli i z najmniejszą sumą **wydrukowanych kosztów**. Długość linii na rysunku nie jest jej kosztem. Korzystaj z własnych plansz i kart MST; ta instrukcja nie podaje kalibracji makiety kołkowej ani długości sznurków dla MST.

---

# TSP — preparing the map, peg board and cards

## English

### What is the map for?

**The map is primarily a template for placing pegs in a board to make a physical demonstrator.** Transfer the marked city centres to the board, install pegs at those points, and let players run a cord between them. The printed map may remain on the board as a labelled background.

The travelling salesperson problem (TSP) asks for the shortest route visiting every required city once, usually returning to the start. This deck also includes open routes with different starting and finishing cities.

### 1. Gather the equipment

- A flat, rigid board large enough for the complete **320 × 320 mm** template page, with space around the edges for assembly.
- The point template and labelled map, printed at actual size on one sheet or as four A4 tiles.
- **17 pegs** of equal diameter, firmly mounted and with rounded ends; preferably removable when unused. Readable city labels.
- Low-stretch cord of one type and thickness; eventually prepare lengths labelled **TSP-01–TSP-16**.
- PL or EN cards, a ruler or measuring tape, a pencil and tape for joining the printout; tools for preparing the board.

### 2. Print and check the scale

The supplied [template PDF](TSP_mapa_Polski_320mm.pdf) is the scale reference. **320 × 320 mm is the page size; the map artwork occupies 288.400 × 288.400 mm on that page.** Do not enlarge the map artwork itself to 320 mm. An [SVG](TSP_mapa_Polski_320mm.svg) and an [ODG aligned to the PDF](TSP_mapa_Polski_320mm.odg) are also available. The ODG has editable city names, including the corrected spelling “Łódź”; the outline and points remain a single bitmap.

1. First make a trial print on ordinary paper. Select **100% / actual size / 1:1**, without fitting to the page.
2. On an ordinary printer, use the [four-A4 version](TSP_mapa_Polski_4xA4_1do1.pdf): print **single-sided**, without another “poster” tiling step. Each tile represents **165 × 165 mm**. Measure the calibration bar — it must be **100 mm**. The bar is in the four-A4 file; the full original PDF has no bar.
3. Arrange the tiles using their marks, trim the indicated margins, and align the marks and map features in the **10 mm overlap** strips. These strips overlap; do not leave a gap between them. Tape the sheets together.
4. Check the complete assembled template area: **320 × 320 mm**, with lines and points matching across joins. Then transfer the centres to the board. Alternatively, print the full PDF on a sufficiently large sheet at 100%, preserving its 320 × 320 mm page area.

### 3. Transfer the points and install the pegs

1. Lay the assembled template flat on the board and secure it. Mark the **centre of each of the 17 points**. A city’s text label may be offset; use the point centre to position its peg.
2. Before assembly, check that every point and label is present. Prepare holes at the marked centres, matching the hole size to the peg diameter.
3. Mount the pegs firmly at a consistent working height. Smooth and round their ends. Complete assembly before the activity.
4. Place each city label beside its peg so that the cord does not hide the entire name. Keep the printed map as a background or use separate labels.

The current deck draws from a **pool of 15 cities**. **Bydgoszcz and Kielce are currently inactive on this 17-point board.** Each card selects its own subset; the current challenges use between 5 and 15 cities. Use only the cities listed on the selected card. Unused pegs should not force turns or additional wrapping; remove them if they obstruct a straight route segment.

### 4. Prepare the cards and cords

Download the [Polish cards](../pdf/TSP_16_kart_PL_A4_duplex.pdf) or [English cards](../pdf/TSP_16_kart_EN_A4_duplex.pdf). Print portrait A4 at 100%, double-sided with a long-edge flip. Test pages 1–2 first: each challenge number must match its reverse. Then print the deck and cut along the frames and dividing lines.

The **front** gives the card code, start, finish, city list and a space for the cord length. The **back** shows a diagram and an example visit order.

Set cord lengths after trials on the completed board. Use the same cord type, the same method of attaching it at the start and finish, and a consistent way of routing it around the pegs. Run it straight between pegs, without extra turns. Apply light tension, **without stretching**. Straighten the cord when measuring its length with a ruler or tape, again without stretching it.

**The sum of centre-to-centre distances is not the length of a finished cord.** Routing around pegs also depends on peg diameter, wrapping, end attachments and the chosen allowance. After testing, enter the agreed length on the card and in the [cord measurement sheet](../print/TSP_dlugosci_sznurkow.csv), and label the cord with the matching code **TSP-01, TSP-02, …, TSP-16**. Length fields remain blank until measurements are available.

The [reference-length table — TSP_dlugosci_referencyjne.csv](TSP_dlugosci_referencyjne.csv) gives **approximate geometric lengths in centimetres**, rounded to 0.1 cm. These use the template’s point centres from [TSP_mapa_geometria.json](TSP_mapa_geometria.json), with an estimated centre-reading uncertainty of about **±0.3 mm**. Use the table to compare with measurements; it does not give finished cord-cut lengths.

All 16 card backs have been recalculated for these same points. Optimality applies to straight segments between their centres; wrapping around physical pegs may change the best visit order. The online game retains its separate geometry. The old values 94, 81, 63.5 and 80.5 cannot be converted to the new minima using one common scale factor. The old ODG artwork was also about 4% larger than the supplied PDF. Use the aligned template and new measurements for this edition.

### 5. Play and check the result

1. Choose a card and the cord bearing the same code. The facilitator should first verify that the challenge is achievable with the agreed attachment method.
2. Begin at the stated start, visit each required city exactly once, and finish at the stated end. If start and finish are the same city, return to it at the end.
3. Try different visit orders. Keep the cord straight between successive cities and use the same routing convention.
4. **The challenge is complete** when both endpoints and all visits are correct, and the unstretched cord is long enough for the route and the agreed attachments. Unused allowance is permitted. Every valid route within that limit is a solution.
5. Turn over the card and compare approaches. The reverse provides an example for discussion; its geometric reference route does not by itself establish an optimum on physical pegs.

**MST is a separate game:** choose edges drawn on its card to connect all specified vertices without cycles and with the smallest sum of the **printed costs**. A line’s drawn length is not its cost. Use the MST boards and cards; these instructions provide neither peg-board calibration nor cord lengths for MST.
