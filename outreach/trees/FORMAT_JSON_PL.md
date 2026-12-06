# JSON Game of Trees, wersja 2

Plik jest danymi, nie kodem. Strona wczytuje domyślnie
`outreach/trees/Game_of_Trees.config.json`. Identyczny format tworzy notebook.

| Pole | Wymaganie |
|---|---|
| `schemaVersion` | Dokładnie `2`. |
| `game` | Dokładnie `"trees"`. |
| `signatureConvention` | Dokładnie `"simple-paths-v1"`. |
| `connectedOnly` | Dokładnie `true`. |
| `catalogueId` | Identyfikator o długości 1–160 znaków: pierwszy znak litera ASCII lub cyfra, dalej również `.`, `_`, `:`, `-`. |
| `generation` | Opcjonalny obiekt opisujący pochodzenie zestawu. |
| `tasks` | Niepusta lista zadań. |

Każde zadanie ma unikatowy `id`, liczbę wierzchołków `n` w zakresie 1–12,
liczbę krawędzi `m=n−1`, pełną `signature` i niepustą listę `solutions`.
Opcjonalne `solutionCount` musi być równe długości tej listy.
`solutionsComplete: true` deklaruje, że lista zawiera każdą nieizomorficzną
realizację tej sygnatury; `false` lub brak pola oznacza listę znanych przykładów.

`signature[k]` liczy ścieżki długości `k`, a `signature[0]` jest umownie równe
liczbie wierzchołków. Ścieżka i jej odwrócenie są jednym obiektem. W drzewie
ścieżka nie powtarza wierzchołków. Końcowe zera wolno pominąć; wewnętrznych
pozycji tablicy nie usuwamy. Dla drzew nie ma niezerowych współczynników dla
długości większych niż `n−1`.

Reprezentant ma `edges`: dokładnie `n−1` par różnych indeksów z `0,…,n−1`,
tworzących spójne drzewo. `layout` jest opcjonalną listą `n` par współrzędnych
z `[0,1]`; jej brak daje rozmieszczenie na okręgu. `id` reprezentanta jest
opcjonalny, lecz jeśli występuje, musi być unikatowy wewnątrz zadania.

Opcjonalne metadane reprezentanta muszą odpowiadać strukturze: `degrees`
to stopnie posortowane malejąco, `components=1`, `cycleRank=0`,
`cycleSignature=[0]`, `cycleCount=0` i `triangles=0`.
Zduplikowane izomorficzne rozwiązania są odrzucane. Każdy reprezentant musi
odtwarzać całą sygnaturę, nie tylko liczbę krawędzi lub stopnie.

```json
{
  "schemaVersion": 2,
  "game": "trees",
  "signatureConvention": "simple-paths-v1",
  "connectedOnly": true,
  "catalogueId": "example-p3",
  "tasks": [{
    "id": "path-3", "n": 3, "m": 2,
    "signature": [3, 2, 1],
    "solutionsComplete": true,
    "solutions": [{"edges": [[0, 1], [1, 2]]}]
  }]
}
```

Schema JSON kontroluje kształt i typy danych; relacje matematyczne sprawdzają
`trees_generator.validate_catalogue` oraz przeglądarkowy importer.
Kompletność rozwiązań można sprawdzić przez `audit_completeness`.

Notebook i program zachowują dodatkowe metadane przy eksporcie oraz łączeniu
katalogów. Interfejs normalizuje dane do potrzeb rozgrywki, dlatego nie każde
pole dodatkowe jest widoczne na stronie.

Limit lokalnego importu i eksportera wynosi 5 MB. Wyniki większe należy dzielić
na osobne katalogi, a nie skracać listy rozwiązań z zachowaniem deklaracji
kompletności.
