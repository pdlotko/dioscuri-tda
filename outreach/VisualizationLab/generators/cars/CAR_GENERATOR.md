# Sliding cars catalogue generator

The generator groups every solvable starting position in the supported model by its **minimum number of slides to the exit**. A level contains all positions at that distance, including ties within one connected component. The default catalogue covers 3×3 through 6×6 and distances from 3 to 51. A 7×7 census is outside this implementation.

Use [Autka_generator.ipynb](Autka_generator.ipynb) to build the stand-alone game and data together. Use the [command line](#build-the-data-from-source) to rebuild the data for the integrated game or to change the generation code.

## Run the notebook

Use a 64-bit Linux system or WSL with Python 3.9 or later, Jupyter, and GNU g++ with C++17 and OpenMP support. The Python generation code uses only the standard library. Run with assertions enabled. For the default full build, allow roughly 4 GB of free RAM and 3 GB of free disk space. The 6×6 census alone took about 21 minutes in a reference run. Runtime varies with CPU, thread count and available memory.

1. Open the notebook. In **1. Settings**, set `PELNE_6 = False` for a quick first run. This builds all qualifying 3×3, 4×4 and 5×5 positions.
2. Select **Run All**. Check the printed counts, verification message and ZIP path.
3. For the complete catalogue, set `PELNE_6 = True` and run all cells again. Each run creates a fresh directory under `Autka_wyniki/`.

The settings retain their existing names for compatibility.

| Setting | Default | Effect |
| --- | --- | --- |
| `PELNE_6` | `True` | Include 6×6, using a fresh or saved census. |
| `MINIMUM` | `3` | First distance offered, either 3 or 4. At 4 the 3×3 catalogue is empty. |
| `GOTOWE_GRAFY_OD` | `40` | Store full graphs for 6×6 components whose maximum distance reaches this threshold. Use 52 to skip graph files. Lower values can greatly increase generation time and storage. |
| `WATKI` | 1–9, based on CPU count | Number of OpenMP workers for the 6×6 census. Reduce on memory-constrained machines. |
| `KOMPILATOR` | `CXX` or `g++` | Compiler executable. The build supplies the flags. |
| `KATALOG` | `Path('Autka_wyniki').resolve()` | Parent of the per-run output directories. |
| `GOTOWY_SPIS` | `None` | Path to a previously completed, compatible 6×6 working directory. |

To change the minimum level or graph threshold without repeating the census, set `GOTOWY_SPIS = Path("/path/to/previous/run/roboczy")` and keep `PELNE_6 = True`. The notebook checks job coverage and raw byte length, then copies `raw`, `jobs` and `stats` into the new run. All three must come from the same complete census, with the same rules, byte order and record layout.

### Publish the result

- **Integrated game.** Replace the contents of [the game's data directory](../../games/cars/plansze/) with the complete contents of `RUN/Autka/plansze/` from a verified build. Keep the integrated HTML, scripts, styles and `autka-poziomy.json` examples in place. Publish the entire data set together so every manifest entry resolves to its matching file.
- **Stand-alone game.** Extract `RUN/Autka_do_wgrania.zip`. Serve its files together over HTTP, or open `Autka.html` locally and select the adjacent `plansze` folder. This archive contains the stand-alone game only.
- **Working files.** Keep `RUN/roboczy/` locally for reuse. The notebook also exports the three hardest starts as `RUN/trzy_starty_51.json` for the board editor when 6×6 is enabled.

## Build the data from source

Run these commands from `outreach/VisualizationLab/generators/cars/`. Use a fresh output directory for each build. The indexer splits large files in place and obsolete parts from an earlier run can distort totals.

```bash
set -eu
run=$(mktemp -d)
mkdir -p "$run/roboczy" "$run/plansze"
minimum=3
cache_from=40

g++ -std=c++17 -O3 -march=native catalogue_small.cpp -o "$run/catalogue_small"
"$run/catalogue_small" "$run/plansze" "$minimum"

# Omit this entire block for a 3x3 to 5x5 build.
g++ -std=c++17 -O3 -march=native -fopenmp census6.cpp -o "$run/census6"
OMP_NUM_THREADS=4 "$run/census6" 0 999999 "$run/roboczy"
g++ -std=c++17 -O3 -march=native pack6.cpp -o "$run/pack6"
"$run/pack6" "$run/roboczy" "$run/plansze" "$minimum"

python3 build_index.py "$run/plansze" "$run/roboczy" "$minimum" "$cache_from"
printf 'Data directory %s\n' "$run/plansze"
```

The census accepts a half-open range of job IDs. Its upper bound is capped at 72,335, so `0 999999` runs every job. OpenMP schedules the jobs dynamically. Completion order may change, but sorting in the packer makes the published data deterministic. The command-line build produces the catalogue only.

### Source map

| File | Entry points | Responsibility |
| --- | --- | --- |
| [catalogue_small.cpp](catalogue_small.cpp) | `enumerate`, `flood` | Generate complete 3×3 through 5×5 layers as sorted global position ranks. |
| [census6.cpp](census6.cpp) | `visit`, `Solver::run`, `Solver::solve` | Find each solvable 6×6 component, compute distances, record one representative and a histogram. |
| [pack6.cpp](pack6.cpp) | `countReachableMasks`, `rankBoard`, `put` | Convert representative masks to global ranks, sort and encode independent parts. |
| [build_index.py](build_index.py) | `read_six`, `graph6`, `graph_bytes`, `make_manifest` | Build and validate cached graphs, level indexes and the manifest. |

The notebook embeds its own sources. After editing a file, also update the corresponding cell if the notebook should reproduce the change. The C++ cells are `autka-05`, `autka-07`, `autka-09` in the order above. Cell `autka-14` embeds the Python indexer without its command-line entry point. The settings, build helpers and final checks in cells `autka-03`, `autka-11`, `autka-21` share one notebook namespace.

## Rules and completeness

A board is an arrangement of non-overlapping horizontal and vertical vehicles of length two or three. The two-cell target is the rightmost horizontal vehicle in the third row, counted from the top. Vertical vehicles can block its path. Other vehicles' names and colours do not distinguish positions. One slide moves one vehicle any positive number of free cells along its axis, without jumping a blocker. The target reaches the goal when its right end touches the right edge. There is no extra slide off the board.

Each slide is reversible. The graph retains all legal edges at goal positions as well, even though play ends on reaching a goal. In a connected component $C$ containing the nonempty set $F$ of goals, define

$$
d(v)=\min_{f\in F}\operatorname{dist}_C(v,f),\qquad
M=\max_{v\in C}d(v),\qquad
h_k=\left|\{v\in C:d(v)=k\}\right|.
$$

A breadth-first search (BFS) with every goal in the initial queue gives exact distances. Every edge satisfies $|d(u)-d(v)|\leq 1$. Each positive-distance vertex has a neighbour one slide closer to a goal. A move can decrease, preserve or increase the distance. All three cases stay within the same graph. The minimum catalogue level filters selectable starts only.

### Finding each component once

**3×3 through 5×5.** Enumerate every goal. For each unseen goal, traverse the entire component and store distances for its vertices. A second scan in global rank order writes one position rank per qualifying board. The scan increments the rank even for unsolvable boards, preserving the decoder's numbering.

**6×6.** A horizontal or vertical vehicle cannot change lanes or pass another vehicle in the same lane. Within one component, the order and lengths in each lane are fixed. A 60-bit mask of starting cells and orientations therefore uniquely identifies each vertex *within that component*. A second mask identifies the length-three vehicles when storing a representative independently.

1. Consider the goal with the smallest starting-cell mask in a component. If a non-target vehicle could move up or left, the resulting goal would have a smaller mask. Enumerate only goals passing this local test.
2. Search from each candidate. Reject it as soon as the search finds a goal with a smaller mask. The unique minimum survives, and every other candidate can reach it. This accounts for each solvable component exactly once.
3. Compute distances from all goals. For $M\geq3$, retain one representative at distance $M$ and the counts $h_3,\ldots,h_M$. The smallest goal identifies the component during the census. Its farthest representative seeds later reconstruction.
4. Sort by $M$ and then by the representative's global rank. Every shortest path from a farthest vertex meets each intermediate layer, so all stored counts are positive.

### Selecting an individual board

Three kinds of numbers appear in the code.

| Number | Meaning |
| --- | --- |
| Placement index | One vehicle at one location. The 6×6 browser order is H2 (0–29), H3 (30–53), V2 (54–83), V3 (84–107), target (108–112). Each group uses row-major order. |
| Global position rank | A 1-based ID among all legal layouts for one board size, including goals and unsolvable layouts. Group by target column from left to right, then scan cells in row-major order. At a free cell the branch order is empty, H2, V2, H3, V3. The packer counts legal suffixes by dynamic programming to skip whole branches. |
| Level ordinal | A 1-based number within one board size and exact distance. On small boards it follows increasing global rank. On 6×6 it follows component maximum, representative rank, then BFS discovery order within the requested distance layer. |

For a 6×6 level $k$, every component with $M\geq k$ contributes exactly $h_k$ starts. Draw a uniform ordinal from 1 through the total number of starts for a uniform distribution over boards. The level index identifies a part. Subtract the counts of successive records in that part until the remaining ordinal falls inside a single component's layer.

For example, `poziom-6-50.json` has 23 starts. Ordinals 1–17 use `cars-6-50-001.bin`, while 18–23 use `cars-6-51-001.bin`. The latter component contributes six starts at distance 50 and three at 51. Both levels share the same graph.

The browser loads a cached graph when available and otherwise reconstructs the selected component from the board. This trades storage and download size against computation on the player's device. A high maximum measures puzzle difficulty. It does not bound the component's size. Changing the graph threshold leaves the set of starts unchanged.

## File formats

The following files belong together in `plansze/`. Integers of fixed width in published binaries are little-endian. Unsigned LEB128 uses seven payload bits per byte, least-significant group first. A set high bit means another byte follows.

| File | Contents |
| --- | --- |
| `manifest.json` | `vislab.atlas/1` with `minimum`, `complete`, `totals`, `levels`, `parts`, `graphs`. Each referenced file has a byte count and an eight-digit hexadecimal CRC32. |
| `poziom-N-DD.json` | `vislab.layer/1` for exactly DD slides. Each block contains an inclusive first ordinal, last ordinal and part filename. |
| `cars-N-DD[-PPP].bin`, N ≤ 5 | Flat array of unsigned 32-bit global ranks, one per eligible board at distance DD. Parts hold at most 65,536 boards. |
| `cars-6-MM-PPP.bin` | Component records grouped by maximum MM. Files split at record boundaries near 256 KiB. Each part can be decoded independently. |
| `g6-RANK.graph` | A full graph for the component of the given representative rank, including goals and all intermediate layers. |

### CAR6 component part

The 12-byte header uses Python `struct` layout `<4sBBBBI`. Fields in order are `CAR6`, maximum $M$, first stored distance 3, version 1, reserved byte 0 and record count. The first stored distance stays 3 even when `MINIMUM = 4`. Each record holds unsigned LEB128 values in this order.

1. Increment from the previous representative rank, starting from zero in each file.
2. Counts $h_3-1,\ldots,h_M-1$. Add one to each value when decoding.

### GRF1 cached graph

The 13-byte header uses `<4sIIB`. Fields in order are `GRF1`, vertex count, undirected edge count and vehicle count $w$. Vertices use zero-based BFS order from the representative. For vertex $i$, read $w$ sorted one-byte placement indices, one byte for distance and one byte for the number of neighbours with index greater than $i$. These neighbour indices follow in ascending order as unsigned LEB128 increments. The first increment is relative to $i$, the others to the preceding neighbour. Add both directions on decoding. Each undirected edge appears once.

### Local census files

| File | Contents |
| --- | --- |
| `jobs` | Each row gives the job ID and number of 32-bit words it appended to `raw`, in completion order. Empty jobs still get a row. |
| `raw` | Native unsigned 32-bit words. Store the start mask and length-three mask as two 64-bit values, each written low word then high word. Their high nibbles hold the low and high halves of $M$ respectively. Then store $M-2$ counts for distances 3 through $M$. |
| `stats` | The first row reports candidate goals, search visits including rejected and restarted searches, and largest accepted component size. Each later row gives $d$, number of components with $M=d$, number of boards at distance $d$, and total vertices in components with $M=d$. |
| `parts.tsv` | One row per packed file with filename, maximum, record count and totals for each layer from 3 through the maximum. |

## Verify a build

For the default settings the following totals apply. Solvable positions include goals and distances 1 and 2. Selectable starts count distances 3 and above.

| Size | Legal layouts | Solvable positions | Selectable starts | Maximum slides |
| --- | ---: | ---: | ---: | ---: |
| 3×3 | 96 | 86 | 2 | 3 |
| 4×4 | 13,146 | 9,444 | 951 | 7 |
| 5×5 | 10,492,784 | 7,104,587 | 1,003,346 | 20 |
| 6×6 | 40,148,868,698 | 31,501,652,578 | 9,022,092,103 | 51 |

The 6×6 census has 126,547,850 solvable components, of which 24,244,894 contain a start at distance 3 or above. The largest has 541,934 vertices. With the default threshold of 40 the complete data directory contains 513 binary parts, 73 level indexes, 144 graphs and one manifest, totalling 135,279,197 bytes.

Run this example from the generator directory against the default integrated data. Change `folder` to the new data directory when verifying a fresh build. The first check verifies file lengths and checksums. The second reconstructs the hardest component independently of the stored graph and compares every layer count.

```python
from collections import Counter
import json
from pathlib import Path
from build_index import checksum, graph6, read_six

folder = Path("../../games/cars/plansze")
meta = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
assert meta["complete"]
for record in [*meta["parts"], *meta["levels"].values(), *meta["graphs"].values()]:
    data = (folder / record["file"]).read_bytes()
    assert len(data) == record["bytes"] and checksum(data) == record["crc"]

[(rank, counts)] = list(read_six((folder / "cars-6-51-001.bin").read_bytes()))
states, edges, distances = graph6(rank)
observed = Counter(distances)
assert [observed[d] for d in range(3, 52)] == counts
assert rank == 29636899848 and counts[-2:] == [6, 3]
assert len(states) == 4780 and sum(map(len, edges)) // 2 == 18691
assert max(distances) == distances[0] == 51
print("Verified all files and the three 51-slide starts.")
```

If the census is interrupted, start a new run or reuse a known complete census. A mismatched job count, truncated record, histogram mismatch or checksum error warrants rebuilding the affected stage in a fresh directory. Use partial runs only for development. Changing the movement rules, board size, rank order or BFS traversal requires coordinating the generator, browser decoder and regression checks. Regenerate the catalogue after any such change.


### Browser engine regression tests

These optional tests run in Node.js 18 or later from this directory. They load the integrated game source directly. Use the default catalogue for the reference counts.

```bash
node check_small.cjs
node check_engine.cjs
node check_atlas.cjs
```

- `check_small.cjs` validates the rank order and layer counts of all 3×3 to 5×5 starts. It solves sampled components. Pass `--full` to check every one.
- `check_engine.cjs` compares the compact engine with the reference solver on the bundled 6×6 examples.
- `check_atlas.cjs` checks the binary parts, layer indexes, sample ordinal lookups and every saved graph against a fresh browser-engine reconstruction.

The reference tables [levels.csv](levels.csv) and [components_6x6.csv](components_6x6.csv) use semicolons as delimiters. The first lists every selectable layer. The second distinguishes positions at distance `d` from entire components with maximum `d`. Import [starts_51.json](starts_51.json) in the game to inspect the three hardest boards.

## Extra example packs

The example pack is independent of the complete catalogue. Use the board editor to create a challenge, add it to the current set, and download the result. To publish that set, replace `games/cars/autka-poziomy.json` with the exported file. The game expects `vislab.cars/1` with `examples` and `levels`. An entry in `levels` has the board size `n`, a sorted array `state` of placement IDs, and an optional minimum slide count `moves`. The loader checks legality and recalculates the distance when the challenge opens.

To refresh the optional distance tables for this pack, run the following from the generator directory. The first command writes files under `games/cars/distances/`. The second checks every distance against the reference solver and follows a shortest solution.

```bash
node make_tables.cjs
node distances-test.cjs
```

These tables accelerate Play mode for bundled examples. Play computes a graph locally if a table is missing or invalid. The catalogue uses a different mechanism, described above. Changing an example pack does not require rerunning the 6×6 census.
