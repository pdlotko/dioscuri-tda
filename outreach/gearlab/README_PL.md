# Gear Lab na stronie Dioscuri

Wersja prototypowa z 13 grudnia 2026 r. · koncepcja gry Paweł Dłotko

## Pierwsze wgranie

1. Rozpakuj `GearLab_Dioscuri.zip`. W środku są plik `GearLab.html` i katalog `outreach`.
2. Otwórz [repozytorium pdlotko/dioscuri-tda](https://github.com/pdlotko/dioscuri-tda) w głównym katalogu gałęzi `master`. Możesz od razu przejść do [formularza wgrywania](https://github.com/pdlotko/dioscuri-tda/upload/master).
3. Wybierz **Add file → Upload files**. Przeciągnij z rozpakowanej paczki równocześnie `GearLab.html` oraz katalog `outreach`. Wyślij oba elementy z wnętrza paczki, bez nadrzędnego katalogu i bez samego ZIP-a. Zachowaj istniejący katalog `outreach` i wszystkie pozostałe gry.
4. Sprawdź listę siedmiu ścieżek w tabeli poniżej. Jeśli wcześniej wgrałeś pierwszy prototyp, `GearLab.html` i `outreach/landing/page.html` zostaną zaktualizowane. Plik główny `outreach.html` pozostaje bez zmian.
5. Wpisz opis zmiany, np. `Add bilingual Gear Lab with JSON puzzles and Jupyter generator`. Wybierz **Commit changes** na gałęzi `master`. Jeśli repozytorium wymaga pull requestu, scal go do gałęzi publikowanej przez GitHub Pages.
6. Po zakończeniu publikacji sprawdź [Outreach po polsku](https://dioscuri-tda.org/outreach.html?lang=pl) i [Outreach po angielsku](https://dioscuri-tda.org/outreach.html?lang=en). W razie potrzeby odśwież stronę przez Ctrl+F5 lub Cmd+Shift+R.

| Ścieżka w repozytorium | Rola |
|---|---|
| `GearLab.html` | Gra PL/EN z wbudowanym zestawem zapasowym |
| `outreach/landing/page.html` | Katalog gier i tabela „Generatory i dane” |
| `outreach/gearlab/gearlab.json` | Domyślny zestaw 120 zadań |
| `outreach/gearlab/gearlab_plus.json` | 80 zadań zaawansowanych |
| `outreach/gearlab/GearLab_generator.ipynb` | Samodzielny notebook Jupyter |
| `outreach/gearlab/gearlab_generator.py` | Te same funkcje do użycia w skryptach Pythona |
| `outreach/gearlab/README_PL.md` | Ta instrukcja |

**Jeśli katalog Outreach został w międzyczasie zmieniony**, zachowaj te zmiany. Wgraj `GearLab.html` w katalogu głównym i sam folder `gearlab` w [katalogu outreach](https://github.com/pdlotko/dioscuri-tda/tree/master/outreach). W aktualnym [pliku katalogu](https://github.com/pdlotko/dioscuri-tda/edit/master/outreach/landing/page.html) wstaw z paczki tylko dwa wiersze. Wyszukaj `id="gearlab"` oraz `id="gearlab-data"`. Pierwszy wiersz umieść po grze Ramseya na liście, drugi po wierszu Ramsey w tabeli generatorów. Jeśli wpis o danym identyfikatorze już istnieje, zastąp go. Nie powielaj wpisów.

## Sprawdzenie po wgraniu

- [Gra PL](https://dioscuri-tda.org/GearLab.html?lang=pl) i [gra EN](https://dioscuri-tda.org/GearLab.html?lang=en) mają dwupunktową instrukcję u góry. Oba adresy korzystają z jednego pliku.
- Wybierz **Zadania → 21 → Podpowiedź → Pokaż na planszy**. W pełnym zestawie umieść koło 20 na osi A. Następna podpowiedź wskazuje koło 32 na osi B w pierwszej parze, a kolejna koło 40 na tej samej osi w drugiej parze. Opcja „Pokaż całe rozwiązanie” jest dostępna osobno.
- Wybierz **Zadania → Zaawansowane** lub [otwórz zestaw bezpośrednio](https://dioscuri-tda.org/GearLab.html?lang=pl&pack=plus). Wybierz osiem par w filtrze listy. Zobaczysz 20 zadań wymagających 16 kół i 9 osi.
- W sekcji „Generatory i dane” sprawdź pobranie obu JSON-ów i notebooka. Samo działanie gry nie dowodzi, że pliki JSON zostały wgrane. Gra ma również kopię zapasową.

## Jak dodać nowe zadania

1. Pobierz notebook i, jeśli dopisujesz zadania, dotychczasowy plik JSON. Umieść je w jednym katalogu. Otwórz notebook w JupyterLab, Jupyter Notebook lub Google Colab z Pythonem 3.10 lub nowszym. W Colab dołącz używany plik JSON do plików sesji.
2. Zmień ustawienia w pierwszej komórce i wybierz **Run All**. Kod używa biblioteki standardowej Pythona. Osobny skrypt .py jest opcjonalny.
3. Najpierw przetestuj wynik, wybierając w grze **Zadania → Wczytaj JSON**. Wybrany plik jest czytany lokalnie. Odświeżenie strony przywraca zestaw wybrany adresem. Przycisk **Pobierz JSON** eksportuje aktywny zestaw wraz z odpowiedziami.
4. Żeby zmienić standardowe zadania na stronie, nazwij wynik `gearlab.json` i zastąp **tylko ten plik** w [outreach/gearlab](https://github.com/pdlotko/dioscuri-tda/tree/master/outreach/gearlab). Dla zestawu zaawansowanego użyj `gearlab_plus.json`. Jeśli zmieniła się liczba zadań, odnośniki w katalogu nadal działają.
5. Aby zachować oba istniejące zestawy i dodać osobny na warsztaty, wgraj obok nich np. `warsztaty.json`. Link po wgraniu to [GearLab.html?lang=pl&config=outreach/gearlab/warsztaty.json](https://dioscuri-tda.org/GearLab.html?lang=pl&config=outreach/gearlab/warsztaty.json). Plik musi być na tej samej domenie. Dla języka angielskiego wpisz `lang=en`.

### Przykład rozszerzenia ze 120 do 140 zadań

W pierwszej komórce wpisz poniższe wartości. Pozostaw inne domyślne ustawienia.

```python
METHOD = "exact"
BASE_FILE = "gearlab.json"
COUNTS = {2: 10, 3: 10}
OUTPUT = "gearlab_140.json"
TITLE = "Gear Lab · 140"
```

Dopisujesz 10 nowych zadań wymagających dwóch par i 10 wymagających trzech. Wszystkie wcześniejsze numery i podstawowe rozwiązania zostają zachowane.

### Przykład 1000 zadań zaawansowanych

```python
METHOD = "prime"
BASE_FILE = ""
COUNTS = {4: 300, 6: 300, 10: 400}
OUTPUT = "gearlab_1000.json"
TITLE = "Gear Lab · 1000"
```

W trybie **exact** poziom określa najmniejsza liczba par. Znamy wszystkie najkrótsze odpowiedzi oraz liczbę rozwiązań dla każdej dozwolonej długości. W bazie jest 20 zadań na jedną parę, 40 na dwie i 60 na trzy. Zachowano pierwotne zadania 1–30 i zaproponowane dla nich rozmieszczenie kół. Dla nowych zadań trzeba oddzielnie sprawdzić, czy płyta fizyczna ma odpowiednie mocowania. Filtr obrysów nie weryfikuje rozmieszczenia otworów, tolerancji ani trwałości.

W trybie **prime** każdy rozmiar koła jest liczbą pierwszą. Gra podaje jeden najkrótszy układ i wyjaśnia, dlaczego mniejsza liczba par nie wystarczy. Są to zadania internetowe z innym zestawem kół. Gra uznaje każdą dokładną odpowiedź. Ustawienia zestawu zaawansowanego dostarczonego z grą to 20 zadań na każdy z poziomów 4, 5, 6 i 8 par.

Liczba różnych prędkości dla skończonego zestawu i ustalonego limitu par jest skończona. Gdy zabraknie celów, zmień zakres prędkości, mianowniki lub liczbę par. Przy dużych głębokościach korzystaj z metody prime. Czas pełnego przeszukiwania rośnie kombinatorycznie, a duże plansze i JSON-y wymagają więcej pamięci. Przy długich ułamkach tarcza pokazuje przybliżenie. Wynik jest sprawdzany na dokładnych ułamkach.

### Tryb bez internetu

Otwórz sam `GearLab.html` dwukrotnym kliknięciem. Wybierz język PL lub EN. Przy otwarciu z dysku gra korzysta z wbudowanych 200 zadań. Własny JSON wybierz ręcznie w menu „Zadania”. Późniejsze podmiany JSON-ów na serwerze zmieniają wersję WWW, a wbudowana kopia w pobranym HTML pozostaje taka jak w dniu wydania.

### Dokumentacja

- [Dodawanie plików przez przeglądarkę w GitHubie](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
- [Dokumentacja GitHub Pages](https://docs.github.com/en/pages)
