# Ramsey — cały moduł w `outreach/ramsey/`

Publiczny adres: **`/Ramsey.html`**. Plik w katalogu głównym jest małym wejściem;
cała zawartość aplikacji znajduje się w tym katalogu. Zestaw zachowuje trzy
badane wzory: trójkąt, cykl C4 i K4 (szkielet 3-sympleksu), oraz tryby eksperymentu,
Sim i interaktywnego dowodu dla trójkątów.

## Zawartość

- `page.html`, `ramsey.css`, `ramsey-app.js`: interfejs w językach PL/EN.
- `core.js`, `config.js`, `ramsey-worker.js`: dokładna analiza planszy,
  sprawdzanie konfiguracji i komputerowy przeciwnik.
- `ramsey-configurations.json`: **26 zadań** automatycznie wczytywanych przez grę:
  16 dotyczących trójkątów oraz po 5 dotyczących C4 i K4.
- `ramsey_generator.py`, `Ramsey_generator.ipynb`: jeden wspólny generator
  dla terminala i notebooka, bez zewnętrznych bibliotek obliczeniowych.
- `ramsey-config.schema.json`, `Ramsey_CONFIG.txt`: schemat i szczegółowy opis danych.

## Uruchomienie i wdrożenie

Rozpakuj całość, zachowując rootowy `Ramsey.html` obok folderu `outreach`.
W katalogu paczki uruchom:

```bash
python outreach/tools/start_local.py Ramsey.html
```

Możesz również uruchomić `python -m http.server 8000` i otworzyć
`http://localhost:8000/Ramsey.html`. Lokalny serwer jest wymagany do wczytania
modułowego interfejsu i JSON; `file://` nie wystarcza. Gra oblicza wyniki w
przeglądarce i nie wymaga Pythona na serwerze WWW.

Wgraj zawartość paczki do repozytorium z zachowaniem ścieżek.
Paczka nie zawiera `index.html` ani `outreach.html`. `Ramsey.html` nie występował
w sprawdzonym publicznym repozytorium; zachowujemy nazwę wcześniej przygotowanej gry.

## Notebook: nowe zadania krok po kroku

1. Otwórz `Ramsey_generator.ipynb` w katalogu `outreach/ramsey`, obok
   `ramsey_generator.py`. Potrzebny jest Python 3.10+; Jupyter jest opcjonalnym
   interfejsem (`python -m pip install jupyterlab`). W Colab prześlij także moduł `.py`.
2. Zmień `SEED`, listę wzorów `GENERATED_TARGETS`, liczby zadań `COUNTS`,
   liczby ustalonych krawędzi `FIXED_EDGES` i poziomy `DIFFICULTY`.
3. Dodaj własne pozycje w `CUSTOM_TASKS`, jeśli ich potrzebujesz.
4. Wybierz **Run All**. Notebook sprawdzi wyniki i zapisze `ramsey-nowe.json`.
   Nie zastępuje domyślnego katalogu strony. Gdy plik wynikowy już istnieje,
   zmień nazwę albo świadomie włącz `overwrite=True` w komórce eksportu.
5. W grze wybierz **Wczytaj JSON**, potem **Otwórz zadanie**.
6. Gdy zestaw jest gotowy, zastąp nim `ramsey-configurations.json`, aby stał się
   domyślnym zestawem witryny. Zachowaj historię poprzedniej wersji.

## Terminal i Python

```bash
python ramsey_generator.py generate --seed 20261206 --output ramsey-nowe.json
python ramsey_generator.py validate ramsey-nowe.json
```

```python
import ramsey_generator as rg

liczby = dict(rg.COUNTS)
liczby['clique4-five'] = 3
zestaw = rg.build_pack(123, ['triangle', 'cycle4', 'clique4'],
                      liczby, rg.FIXED_EDGES, rg.DIFFICULTY, 2)
rg.save_pack(zestaw, 'moj-zestaw.json')
```

Zapisy są atomowe; istniejący plik wymaga jawnego `overwrite=True` lub
`--force`. Identyfikatory nowych zadań muszą być unikalne w zestawie.

## Zakres rozbudowy

Format `ramsey-lab/v1` obsługuje maksymalnie 200 zadań i 1 MiB JSON.
Eksperymenty używają 4–6 punktów, Sim sześciu punktów; dowód dotyczy trójkątów
na sześciu punktach. W C4 liczą się cztery krawędzie cyklu, niezależnie od
kolorów przekątnych. K4 wymaga wszystkich sześciu krawędzi w jednym kolorze.

Można dopisywać zadania i zmieniać zestawy bez edycji HTML. Dodanie nowego wzoru,
większych plansz lub innej liczby kolorów wymaga wspólnej zmiany `core.js`,
`config.js`, generatora, schematu oraz tekstów interfejsu. Dokładna analiza
dokończeń w obecnym zakresie jest czymś innym niż ograniczone czasowo
przeszukiwanie przeciwnika w Sim — najwyższy poziom AI nie obiecuje idealnej gry.

## Organizacja plików

`page.html` jest pełnym, edytowalnym szablonem. Wejście `/Ramsey.html` ładuje
go przez `outreach/shared/entry.js`, bez przekierowania i bez iframe.
Wszystkie ścieżki danych i workera są wyznaczane względem pliku skryptu.
Następne moduły dopisujemy w `outreach/<nazwa>/`; nawigacja Centrum jest
aktualizowana osobno, po przygotowaniu wszystkich gier.
