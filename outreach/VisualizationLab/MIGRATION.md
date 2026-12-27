# Deploy the modular Visualization Lab

This release is an overlay for [pdlotko/dioscuri-tda](https://github.com/pdlotko/dioscuri-tda). The removal list was checked against [master at 4a62e95](https://github.com/pdlotko/dioscuri-tda/tree/4a62e950c32357bae297e84e6b8aaea5bf32c699/outreach/VisualizationLab). That directory contained 36 files. The release replaces three of them and retires 33. If your branch has changed, review the differences before copying files.

## Install from a local checkout

1. Start on a clean branch or keep a backup of your current changes. In particular, preserve any custom examples, notebooks and modified scripts outside the upload directory.
2. Extract **VisualizationLab_modular_PL_EN.zip** to a temporary directory. Copy its contents into the repository root, preserving paths. Merge the `outreach` folder. Other outreach projects stay in place. The archive itself does not belong in the repository.
3. Review the installation using the first command below. It checks the copied release against its inventory and prints eligible old files. Use the second command to remove the listed unchanged copies. Both commands run from the repository root. Python 3.9 or later is sufficient. The manual alternative is the table below.
4. Test locally and review the Git changes. Publish the new and removed files in the same commit.

```bash
python3 outreach/VisualizationLab/maintenance/cleanup.py
python3 outreach/VisualizationLab/maintenance/cleanup.py --apply
```

The first command never deletes anything. The second removes only recognised legacy files matching the recorded content. It skips changed copies, symbolic links and unknown files. A missing or changed release file stops the operation before deletion. Line endings are normalised for text files. The check covers files after copying. It cannot recover edits overwritten during the copy, so back up before step 2. Run the migration checks before customising the new release.

## What stays in place

| Repository path | Action |
| --- | --- |
| `outreach.html` | Keep unchanged. Existing links to the methods, Hanoi variants and Jupyter download work. |
| `VisualizationLab.html` | Replace with the supplied small redirect. The old 22 MB standalone viewer is superseded. Save a separate local copy if you need that offline edition. |
| `outreach/VisualizationLab/index.html` | Replace with the new game selector. It also forwards old game and lesson fragments. |
| `outreach/VisualizationLab/Game_generator.ipynb` | Replace with the supplied English-documented copy. The external outreach page uses this exact download path. |
| `outreach/VisualizationLab/StateAtlas_reference.html` | Replace with the supplied redirect to the reference atlas under `games/cars/`. |
| `outreach/VisualizationLab/Autka.html` and `test-telefon.html` | Install the new compatibility redirects, including when upgrading from the earlier car package. |
| Other pages, root notebooks and outreach folders | Leave unchanged. This package is scoped to Visualization Lab. |

## Manual removal list for the checked repository

Every path in the table is relative to **`outreach/VisualizationLab/`**. Only the left column can be removed after the upload. Preserve every file in the right column. Archive names repeat in the game folders. Avoid recursive wildcard deletion. Direct bookmarks to old JSON files, archives or the two moved notebooks must be updated using this table. HTML entry points and the outreach notebook link are retained.

| Retire old file | Replacement or current entry point |
| --- | --- |
| `Bridges_generator.ipynb` | `generators/Bridges_generator.ipynb` |
| `VisualizationLab_generator.ipynb` | `generators/VisualizationLab_generator.ipynb` |
| `autka.json` | `games/cars/autka.json` |
| `bridges4-0936c4f8db.gz` | `games/four/bridges4-0936c4f8db.gz` |
| `bridges5-f1b856de0a.gz` | `games/four/bridges5-f1b856de0a.gz` |
| `bridges6-254caf8d05.gz` | `games/four/bridges6-254caf8d05.gz` |
| `bridgesclean5-213896cab0.gz` | `games/four/bridgesclean5-213896cab0.gz` |
| `bridgesclean6-6b3d2df79f.gz` | `games/four/bridgesclean6-6b3d2df79f.gz` |
| `bridgesmirror-cd2bb3d94f.gz` | `games/four/bridgesmirror-cd2bb3d94f.gz` |
| `bridgesrect4x5-080bab0fde.gz` | `games/four/bridgesrect4x5-080bab0fde.gz` |
| `bridgesrect4x6-61de4564b5.gz` | `games/four/bridgesrect4x6-61de4564b5.gz` |
| `bridgesrect5x4-63087c14b6.gz` | `games/four/bridgesrect5x4-63087c14b6.gz` |
| `bridgesrect5x6-64fb2eb7b4.gz` | `games/four/bridgesrect5x6-64fb2eb7b4.gz` |
| `bridgesrect6x4-40ee05af8b.gz` | `games/four/bridgesrect6x4-40ee05af8b.gz` |
| `bridgesrect6x5-c23f5f57bc.gz` | `games/four/bridgesrect6x5-c23f5f57bc.gz` |
| `bridgesrect7x4-2ab36b010f.gz` | `games/four/bridgesrect7x4-2ab36b010f.gz` |
| `bridgesrect7x5-feb2e98b7b.gz` | `games/four/bridgesrect7x5-feb2e98b7b.gz` |
| `bridgesrect7x6-ab011ac4b0.gz` | `games/four/bridgesrect7x6-ab011ac4b0.gz` |
| `bridgesrect8x4-bc0300600f.gz` | `games/four/bridgesrect8x4-bc0300600f.gz` |
| `bridgesrect8x5-c62834887d.gz` | `games/four/bridgesrect8x5-c62834887d.gz` |
| `bridgesrect8x6-2902afec40.gz` | `games/four/bridgesrect8x6-2902afec40.gz` |
| `bridgestemplate4-e0ff99da36.gz` | `games/four/bridgestemplate4-e0ff99da36.gz` |
| `bridgestemplate5-0e21fd8569.gz` | `games/four/bridgestemplate5-0e21fd8569.gz` |
| `bridgestemplate6-7672e6da62.gz` | `games/four/bridgestemplate6-7672e6da62.gz` |
| `bridgestemplate7-9bd6410ad4.gz` | `games/four/bridgestemplate7-9bd6410ad4.gz` |
| `bridgestemplate8-02afd732d0.gz` | `games/four/bridgestemplate8-02afd732d0.gz` |
| `bridgestemplateshort4-3ed9a5b797.gz` | `games/four/bridgestemplateshort4-3ed9a5b797.gz` |
| `cars-db9ea498d2.gz` | `games/cars/plansze/manifest.json` |
| `game-hanoi-2.json` | `games/hanoi/game-hanoi-2.json` |
| `game-hanoi-4.json` | `games/hanoi/game-hanoi-4.json` |
| `game-hanoi.json` | `games/hanoi/game-hanoi.json` |
| `game-nim.json` | `games/nim/game-nim.json` |
| `graf.json` | `games/four/graf.json` |

The former car archive contained a sample dataset. The new manifest indexes the complete catalogue from three slides upwards. The small teaching graph also remains available as `games/cars/autka.json`.

## If you already installed the previous car ZIP

These paths were absent from the checked Git commit. They can exist on a different branch or in your local checkout.

- In `outreach/VisualizationLab/`, the superseded files are `Autka_generator.ipynb`, `autka-poziomy.json`, `car-engine.js`, `distance.js`, `lab.css`, `lab.js`, `maps.js`. The English generator is now in `generators/cars/`. Before removing a customised example pack, compare it with `games/cars/autka-poziomy.json` and keep your own additions.
- The two old flat directories `outreach/VisualizationLab/plansze/` and `outreach/VisualizationLab/distances/` are obsolete after copying and verifying their counterparts in **`outreach/VisualizationLab/games/cars/`**. The helper recognises the 731 catalogue files and 349 distance tables of the previous release. It leaves unknown files alone. Git omits empty directories.
- The earlier archive also contained `README_PL.md` and a `narzedzia/` folder outside the web application. The new site does not use either. Archive these locally if they came from the earlier package. The helper never touches them. Keep any unrelated files or local research scripts.

## Test and commit

From the repository root, start a static server.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

1. Open [the selector](http://127.0.0.1:8000/outreach/VisualizationLab/) and switch languages. The home page should fetch no game databases.
2. Open [a legacy Hanoi link](http://127.0.0.1:8000/outreach/VisualizationLab/?lang=en#game-hanoi-4). Verify that the page shows four discs. Check [the old root page](http://127.0.0.1:8000/VisualizationLab.html?lang=pl#methods).
3. In [Sliding cars](http://127.0.0.1:8000/outreach/VisualizationLab/games/cars/?lang=en), choose 6×6 and 51 slides. Board numbers 1 through 3 are valid. Take a step, undo it and switch between Play, Explore and Learn. The move count should follow the board.
4. Open [Four in a line](http://127.0.0.1:8000/outreach/VisualizationLab/games/four/), [Nim](http://127.0.0.1:8000/outreach/VisualizationLab/games/nim/) and [Custom game](http://127.0.0.1:8000/outreach/VisualizationLab/games/custom/). Try importing `games/nim/game-nim.json` on the custom page.
5. For a full data check, use the commands in [the generator guide](generators/cars/CAR_GENERATOR.md). Review the files below and commit only the intended changes.

```bash
git status --short -- VisualizationLab.html outreach/VisualizationLab/
git add -A -- VisualizationLab.html outreach/VisualizationLab/
git diff --cached --stat -- VisualizationLab.html outreach/VisualizationLab/
```

If Git ignores any data file, check the repository's ignore rules before committing. For rollback after publication, revert the single migration commit and redeploy. Keep the previous Git revision available until the new pages have been checked.
