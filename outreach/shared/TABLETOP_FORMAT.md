# Reusable printable materials section

Add this to a module's page template (for example `outreach/trees/page.html`):

```html
<link rel="stylesheet" href="../shared/tabletop.css">
<!-- Place the section where teachers should find the materials. -->
<section id="tabletop" class="outreach-tabletop" data-tabletop="trees"></section>
<script src="../shared/tabletop.js"></script>
```

The `data-tabletop` value is the module slug, not a path. It may contain lowercase
letters, digits, hyphens and underscores, beginning with a letter. The component
resolves its own script URL and reads `outreach/<slug>/tabletop.json`; short public
entry URLs and project subdirectory hosting work the same way.

## Manifest version 1

```json
{
  "version": 1,
  "title": {"pl": "Do druku i gry przy stole", "en": "Print and play at a table"},
  "intro": {"pl": "Opis dostępnych materiałów.", "en": "Description of available materials."},
  "downloads": [
    {
      "label": {"pl": "Karty po polsku", "en": "Cards in Polish"},
      "description": {"pl": "Opis rzeczywistej wersji i zakresu edycji.", "en": "Describe the actual edition and editing scope."},
      "file": "pdf/cards_PL.pdf",
      "format": "PDF",
      "language": "pl",
      "editable": false
    }
  ],
  "print": {"pl": ["Sprawdzone ustawienia druku."], "en": ["Verified printing settings."]},
  "equipment": {"pl": "Materiały potrzebne przy stole.", "en": "Equipment needed at the table."},
  "play": {"pl": ["Pierwszy krok gry."], "en": ["First step of play."]},
  "notes": {"pl": ["Informacje o wersjach lub brakujących formatach."], "en": ["Edition notes or unavailable formats."]}
}
```

All instruction and description fields are plain text. Both languages are
required. `title` and `notes` are optional; the remaining root fields are required.
The download list may be empty. `language` is one of `pl`, `en`, `pl-en`, `none`.
It describes the file itself, independently of the language selected in the page.
`none` is for materials with no language-dependent text. `editable` must reflect
the actual file contents: an OpenDocument file containing a single page image
should not be described as fully editable text and drawing objects.

Each `file` must be a relative file path inside its own module. Absolute URLs,
path traversal, query strings and fragment references are rejected. The renderer
uses text nodes for every label and instruction. No manifest field accepts HTML.
At most 64 downloads, 40 instructions per language per section and 256 KiB JSON
are supported. The component validates metadata and paths, not the contents of
downloaded PDF or OpenDocument files; inspect those separately.

The section initially follows the page's `<html lang>` attribute and observes
later language changes. Its own PL/EN buttons change only this section; after a
manual choice it no longer follows changes to the game's language. They do not
reset the game. Invalid or unavailable data shows a retry button.

For integration checks, await `globalThis.OutreachTabletopReady`. The public API
is `OutreachTabletop.init(scope)`, `getState()` and `validate(raw, moduleURL)`.
Calling `init()` again leaves mounted sections intact and initializes new ones.
