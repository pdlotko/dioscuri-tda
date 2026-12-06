# Format JSON: Gra w grafy, wersja 1

Źródłem konfiguracji jest jeden plik UTF-8. Pole `cards` może być rozszerzane
przez generator albo scalanie jego wyników. Zalecana droga to `merge_decks`,
ponieważ łączy duplikaty sygnatur i zachowuje wszystkich przedstawicieli.

## Poziom talii

| Pole | Znaczenie |
|---|---|
| `format` | Dokładnie `game-of-graphs` |
| `schema_version` | Liczba `1` |
| `title`, `language` | Tytuł talii i język (`pl`) |
| `rules` | Jawna konwencja grafów, szlaków, cykli i grupowania; zgodna z generatorem |
| `rules.requires_cycle` | Obowiązkowo `true`: każdy graf musi zawierać co najmniej jeden cykl |
| `enumerations` | Lista pełnych enumeracji par `(vertex_count, edge_count)` użytych do utworzenia kart |
| `selection` | Informacja, czy talia obejmuje wszystkie grupy sygnatur, czy wybrane karty |
| `cards` | Lista zadań w kolejności przeglądania i druku |

Rekord w `enumerations` opisuje pełną przestrzeń źródłową, a nie tylko karty
wybrane do aktualnej talii. Zawiera `complete: true`, liczbę klas grafów
`nonisomorphic_graph_count`, liczbę grup `signature_group_count` i nazwę metody.
Talia domyślna wybiera 60 kart, dlatego `all_signature_groups_included` jest fałszywe.
**Listy rozwiązań wszystkich tych 60 kart są jednak kompletne.**

Gra w grafy przyjmuje wyłącznie spójne grafy proste z cyklami. Obowiązuje
`vertex_count >= 3` oraz `vertex_count <= edge_count <= vertex_count*(vertex_count-1)/2`.
Parametry drzew i rekordy kart z `simple_cycle_count < 1` są odrzucane.
Słowo „cykl” oznacza tu cykl prosty o długości co najmniej 3, nie krawędź
łączącą wierzchołek z nim samym.

## Karta i rozwiązania

| Pole | Znaczenie |
|---|---|
| `id` | Stabilny identyfikator obliczony z klucza zadania; nie numer pozycji w talii |
| `vertex_count`, `edge_count` | Dokładna liczba wierzchołków i krawędzi |
| `trail_counts` | Pełna lista długości `edge_count`; pozycja `k-1` to liczba szlaków długości `k` |
| `simple_cycle_count` | Liczba cykli prostych, modulo start i kierunek; co najmniej `1` |
| `cycle_rank` | Opcjonalne `m-n+1`; informacja pomocnicza, nie liczba cykli prostych |
| `complete` | `true`: lista rozwiązań pochodzi z pełnej enumeracji |
| `solution_count` | Długość listy `solutions` |
| `solutions` | Wszystkie nieizomorficzne realizacje warunków karty |
| `title`, `level` | Opcjonalne informacje redakcyjne |

Rozwiązanie ma `id` wyliczony z dokładnej postaci kanonicznej i `edges`, listę
par indeksów od `0` do `vertex_count-1`. Kolejność par i kolejność końców krawędzi
nie mają znaczenia matematycznego. `positions` jest opcjonalną listą współrzędnych
`[x,y]` w kwadracie `[0,1] × [0,1]`; jej pozycje odpowiadają indeksom wierzchołków.
Współrzędne wpływają wyłącznie na rysunek.

## Prezentacja w stylu Gry w drzewa

Wydruk pokazuje pionowe wiersze długości od 2, z graficznym łańcuszkiem przy każdej
długości. Liczba szlaków długości 1 jest równa `edge_count` i wynika z paska
„Użyj m patyczków”. `trail_counts` w JSON nadal przechowuje wszystkie długości
od 1 do m. Końcowe zera można skrócić tylko na karcie; zera wewnątrz listy zostają.
Miniatura łańcuszka oznacza długość szlaku, a nie zakaz powtarzania wierzchołków.

Wersja schematu pozostaje równa 1; od generatora 1.1 obowiązuje dodatkowo
`rules.requires_cycle: true`. Starsze talie zawierające drzewa trzeba wygenerować
ponownie dla parametrów z `m >= n`. Samo dopisanie flagi nie poprawia niezgodnych
danych; import kontroluje także parametry i rozwiązania każdej karty.

## Poprawny przykład jednej karty

Pominięto opcjonalne współrzędne. Przeglądarka i renderer potrafią dobrać układ
zastępczy, lecz współrzędne z generatora zwykle dają czytelniejsze rysunki.

```json
{
  "format": "game-of-graphs",
  "schema_version": 1,
  "language": "pl",
  "rules": {
    "graph_type": "connected_simple_undirected",
    "requires_cycle": true,
    "trail_type": "open_edge_simple",
    "distinct_endpoints": true,
    "reverse_equivalent": true,
    "cycle_type": "simple_undirected",
    "group_by": [
      "vertex_count",
      "edge_count",
      "trail_counts",
      "simple_cycle_count"
    ]
  },
  "title": "Przykład: trójkąt z ogonkiem",
  "enumerations": [
    {
      "vertex_count": 5,
      "edge_count": 5,
      "complete": true,
      "nonisomorphic_graph_count": 5,
      "signature_group_count": 5,
      "method": "connected_vertex_extension_exact_individualization_refinement"
    }
  ],
  "selection": {
    "all_signature_groups_included": false,
    "all_solutions_for_each_included_card": true
  },
  "cards": [
    {
      "id": "GG-A1115B6F6086",
      "vertex_count": 5,
      "edge_count": 5,
      "trail_counts": [
        5,
        6,
        4,
        4,
        2
      ],
      "simple_cycle_count": 1,
      "cycle_rank": 1,
      "complete": true,
      "solutions": [
        {
          "id": "g_dc69515ef410b4c2",
          "edges": [
            [
              0,
              3
            ],
            [
              1,
              2
            ],
            [
              1,
              4
            ],
            [
              2,
              4
            ],
            [
              3,
              4
            ]
          ]
        }
      ],
      "solution_count": 1
    }
  ]
}
```

## Walidacja po samodzielnych zmianach

```bash
python graph_generator.py validate graphs.json --deep --complete
```

`--deep` przelicza sygnatury i cykle podanych grafów. `--complete` dodatkowo
odtwarza wszystkie klasy dla parametrów kart i wykrywa brakujące rozwiązania.
Sama deklaracja `complete: true` w ręcznie napisanym JSON nie jest dowodem
kompletności. Przeglądarka i renderer sprawdzają strukturę, ale nie wykonują
ponownie kosztownej pełnej enumeracji; do tego służy powyższe polecenie.

Nie zmieniaj ręcznie identyfikatorów po zmianie krawędzi lub sygnatury: wygeneruj
kartę ponownie. Front i odwrot korzystają z tej samej kolejności kart w JSON.
