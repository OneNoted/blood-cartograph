# Changelog

## 0.8.0

Cartograph now builds with [Blood](https://blood-lang.org) itself, and the game has a [page of its own](https://onenoted.github.io/blood-cartograph/).

### New

- Play in the browser without building anything. New players start in the first voyage.
- A link opens a voyage: `#17/ow6l` is chart 17 after four orders. The logbook copies one for you, and a link to a finished voyage plays it back.
- `cartograph paint` writes the chart, the field notebook or the yearbook as a PNG, and `cartograph listen` writes sounds and music as WAV.
- Every command has `--help`, harbors can be named (`plan 17 gannet`, `sail gannet`), and `mail` starts a mail run explicitly.
- The rules are a Blood package without any input or output, `isles`.

### Changed

- The WebAssembly library has nine functions that answer in JSON, pixels or samples. The thirty functions with packed bytes are gone.
- `chart` takes a log instead of a watch: chart 17 at watch 2 is `chart 17 ..`.
- `trace` prints names and counts instead of numbers and bit masks.
- A save that cannot be written completely leaves no file behind.
- `play` also shows the lesson text, and an unknown word at the helm gets a plain answer.
- The page waits half as long when the tide changes, about 50 ms.
- `mise run site` builds the page. The single file for offline play is `build/site/offline/index.html`.

### Gone

- `cue`, `guide --json` and `year --json`. Use `listen` and `report`.
- The Python and Node tools. Blood tests and one browser test cover what they checked.

Save files and logs from earlier versions still work.

## Earlier versions

- 0.7.0: a guided first voyage, sound effects and a harbor tune
- 0.6.0: the four-season campaign, a crew for hire and the tide clock
- 0.5.0: storms, rescues and a pilot that plans them
- 0.4.0: surveys, ship’s gear and new channels
- 0.3.0: the game in a browser, with replay and save files
- 0.2.0: the pilot, the market outlook and a WebAssembly library
- 0.1.0: the Wick Isles in a terminal
