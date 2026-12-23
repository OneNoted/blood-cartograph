# The engine

The rules, the pilot, the pictures and the sounds are one library without input or output. You can use it from JavaScript as a WebAssembly file, or from Blood as a package.

A voyage is always a chart number and a log, one key per order. The library keeps nothing between calls and replays the log each time, so the same input gives the same answer.

## From JavaScript

`mise run wasm` builds `build/cartograph.wasm`, about 200 KB. It needs no imports.

```js
import { readFileSync } from "node:fs"

const { instance } = await WebAssembly.instantiate(readFileSync("build/cartograph.wasm"))
const engine = instance.exports
engine.__wasm_call_ctors()
const text = engine.blood_alloc(512, 16) >>> 0
const reply = engine.blood_alloc(65536, 16) >>> 0
const log = new TextEncoder().encode("ow6l")
new Uint8Array(engine.memory.buffer, text, log.length).set(log)
const length = engine.voyage(17, text, log.length, reply, 65536)
const answer = JSON.parse(new TextDecoder().decode(new Uint8Array(engine.memory.buffer, reply, length)))
console.log(answer.voyage.port, answer.voyage.crowns)
```

This prints `Vesper 16`. In a browser, use `fetch` instead of `readFileSync`; [`site/game/engine.js`](../site/game/engine.js) is a complete example. Memory can grow during a call, so create typed arrays after it.

| Function | Result |
| --- | --- |
| `guide(reply, size)` | JSON with the harbors, voyages, lessons, letters, specialists and ribbons |
| `voyage(chart, log, length, reply, size)` | JSON with `voyage`, or `refused` with the reason and the number of the order |
| `resume(file, length, reply, size)` | The same for the bytes of a save file |
| `paint_water(chart, watch, pixels, count)` | The islands and the sea at that tide |
| `paint_scene(chart, log, length, toward, frugal, tick, travel, water, count, pixels, count)` | Everything that moves, over a picture from `paint_water` |
| `paint_field(chart, log, length, pixels, count)` | The three finds of a survey, 640 by 112 |
| `paint_year(chart, log, length, pixels, count)` | The crew, the four cases and the clock, 640 by 160 |
| `play_event(chart, log, length, samples, count)` | The sound of the last order, 16-bit mono at 16,000 Hz |
| `play_bar(chart, log, length, bar, samples, count)` | One of the sixteen bars of the harbor tune, 24,000 samples |

The JSON functions return the length of the reply. If it is larger than `size`, the reply did not fit. Painting returns 1, or 0 for a bad log or a short buffer. Playing returns the number of samples, or 0. A chart number above 65535 is refused.

Pixels are RGBA words, ready for `ImageData`. A picture is 640 by 384, so `count` is 245,760. `toward` is the number of the harbor whose route is marked, or 7 for none, and `frugal` picks the route that saves food. Advance `tick` about 18 times a second, and run `travel` from 0 to 256 during a crossing.

To see what an order would do, call `voyage` with that order added to the log. `cartograph report 17 ow6l` prints the same JSON in a terminal.

## From Blood

No function of the `isles` package has a `needs` clause, so none of them uses files, the network or the clock. The compiler checks this.

```sh
blood pkg add https://github.com/OneNoted/blood-cartograph --branch main --path isles --name isles
blood pkg lock
```

```blood
namespace ferry

pub fn main() needs { std.sys.Stdio } fails { isles.BadLog, std.sys.IoError } {
    let journal = isles.Journal.open(isles.Chart { number: 17 }, "ow6l")?
    let v = journal.voyage().to_owned()
    std.sys.Stdio.write_out("${v.port.name()}, ${v.crowns} crowns\n")?
    if v.plot().route(.Gannet, .Fastest) is .Some(route) {
        std.sys.Stdio.write_out("${route.log} arrives in ${route.elapsed} watches\n")?
    }
    try { v.apply(.Sail(.Gannet))? } catch { why => std.sys.Stdio.write_out("$why\n")? }
}
```

```
Vesper, 16 crowns
..12 arrives in 6 watches
no direct lane
```

`Voyage.apply` carries out one order or fails with a `Refusal`. A refused order leaves the voyage as it was.
