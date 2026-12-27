# Visualization Lab

The catalogue at [index.html](index.html) opens one game at a time. Choose **Play** to work on a puzzle, **Explore** to compare the board with its graph and projections, or **Learn** for a guided experiment. Use the language switch to change the interface between Polish and English.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the lab](http://127.0.0.1:8000/outreach/VisualizationLab/). Serve the complete tree. Opening individual pages from disk restricts fetching data in some browsers. Sliding cars supports selecting the entire local `plansze` folder manually.

There is no server-side solver or build step. The home page requests its own HTML, CSS and JavaScript. Data files for a game are requested after entering that game. The methods page uses small examples. The native browser gzip decoder is needed for compressed Four in a line graphs served without HTTP decompression.

## Where to make changes

| Path | Purpose |
| --- | --- |
| [games/cars/](games/cars/) | Vehicle movement, level selection, catalogue decoder, board editor, graph and Web Worker. |
| [games/four/](games/four/) | Four in a line, board editor, opponent and precomputed game graphs. |
| [games/hanoi/](games/hanoi/) | Two, three and four discs. Use `?disks=4` to open the largest variant. |
| [games/nim/](games/nim/) | Three heaps and the game graph. |
| [games/custom/](games/custom/) | Import a `vislab.game/1` JSON file. The file stays in the browser tab. |
| [methods/](methods/) | Linked visualisations of example data and explanations of PCA, Mapper and Ball Mapper. |
| [shared/](shared/) | Common header and controls, layout, PCA, graph operations, sample data, validation and the shared viewer. |
| [generators/](generators/) | Jupyter notebooks for the included examples and full car catalogue. |
| [maintenance/](maintenance/) | Version-specific migration checks. No browser dependency. |

Each game has its own `index.html`. Use paths relative to that page so that the site can be hosted under a subdirectory. A game can load a local example script to support opening files from disk. Keep that copy and the corresponding downloadable JSON in sync. The game-specific datasets and move rules stay inside their game directories.

## Add or change content

- To add a game described by a finite graph, start with [Game_generator.ipynb](generators/Game_generator.ipynb), export a JSON file and test it in **Custom game**. The generic viewer validates the file before displaying it. To give a game a dedicated page, place its rules, data and page under `games/`, register the page in `shared/ui.js` and add a link with both languages in the home page.
- For car challenges, use the board editor and export a pack, or build the complete catalogue with [Autka_generator.ipynb](generators/cars/Autka_generator.ipynb). The [generator guide](generators/cars/CAR_GENERATOR.md) covers the exact rules, the completeness argument, graph storage, settings, file formats, verification and deployment. The older [example notebook](generators/VisualizationLab_generator.ipynb) produces a small teaching graph.
- For Four in a line, use [Bridges_generator.ipynb](generators/Bridges_generator.ipynb). The historical name refers to this game's data format.
- Keep the root copy of `Game_generator.ipynb` in sync with `generators/Game_generator.ipynb`. The external outreach page downloads the root copy directly.

## Sliding cars performance

A level file gives a range of board numbers for each relevant data part. The browser loads the selected part. For 6×6 it either reads a cached component graph or reconstructs that component locally. In the default distribution, 144 graphs are cached for components with maximum distance at least 40. A 3-slide start can belong to a component with a much larger maximum. Large uncached components can take longer on phones. Cataloguing by distance does not eliminate all client work.

The board can follow any legal slide, including moves that increase the distance. The distance computation covers the whole selected component. Large visualisations show a subset around the current board. The interface distinguishes the full distance layers from this drawing. The separate [phone benchmark](games/cars/test-telefon.html?lang=en) compares table access and a fresh solution for two bundled examples.

## Migration

Follow [MIGRATION.md](MIGRATION.md) for the upload procedure, exact removal list, previous URLs and rollback. The cleanup inventory applies to this release only.
