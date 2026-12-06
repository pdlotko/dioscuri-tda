# Outreach activities

Public HTML entry points stay in the repository root. Implementation, data,
generators and downloads live under `outreach/<activity>/`. This preserves short
addresses while keeping each activity together.

| Public page | Purpose | Implementation |
| --- | --- | --- |
| `/MST.html` | MST game, catalogue picker and all downloads | `outreach/mst/` |
| `/MST_generator.html` | Browser generator and catalogue merging | `outreach/mst/` |

The home page links directly to the game and generator. `outreach.html` provides
the activity description and downloads. `outreach/outreach.css` styles this listing.

## MST components

- `MST.html` and `MST_generator.html` in the repository root contain the interfaces.
- `mst-core.js` validates graphs and catalogues and computes exact MST solutions.
- `mst-app.js` implements the game. Its API coordinates asynchronous loads;
  exported catalogues preserve author and generator metadata.
- `mst-library.js` reads `catalogues.json`, loads published or local catalogues,
  renders the JSON download list and accepts a generated catalogue from the same
  browser tab. Styles are in `mst.css` and `mst-library.css`.
- `mst-generator-core.js` constructs planar graphs and assigns weights for a
  requested MST uniqueness mode; `mst-generator-ui.js` provides the bilingual UI.
- `mst_generator.py` provides the Python API and CLI. `MST_generatory.ipynb` imports
  it; keep the two files together. Python generation has no third-party dependency.
- `MST.schema.json` describes the catalogue structure. Graph connectivity and
  drawing geometry are checked by the actual validators as well.
- `MST.config.json`, `generated_catalogues/` and `examples/` contain the JSON data.
- `pdf/` and `cards/` contain the original teaching materials for the basic 12 boards.

Paths in `catalogues.json` are relative to `outreach/mst/`. To publish another
collection, add its JSON and one registry entry. The HTML does not need changing.
Registry IDs must be unique; `generated` is reserved for the browser handoff.
The browser and Python generators share a file format, not a random-number stream.

The browser handoff uses `sessionStorage['dioscuri.mst.catalogue.v1']` and
`MST.html?catalogue=generated`. Saving a JSON keeps the result beyond that session.
Generating a catalogue does not write to the GitHub repository.

## Local use and rebuilding the download

From the repository or extracted toolkit root:

```bash
python outreach/mst/start_local.py
python outreach/mst/build_package.py
```

The first command serves the package at localhost and opens the game. The second
validates registered catalogues and rebuilds `outreach/mst/MST_pakiet.zip` from the
current sources. Rebuild and publish this ZIP after changes to code or data.
It contains the complete toolkit with short root entry points, local navigation,
Python/Jupyter tools, JSONs, schema, documentation and printable materials.

The downloadable toolkit has small local Home/Outreach landing pages. The separate
website-update archive contains the Centre's real `index.html` and `outreach.html`.
Use that website-update archive when updating the existing Centre site.

## Adding another activity

Create `outreach/<activity>/` for its code, data and materials, add a root HTML entry
point with the desired short name, and link it from the site. Keep configuration
files independent of the interface. See `mst/ROZBUDOWA_PL.md` for a complete example.
