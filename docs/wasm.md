# Embedding the engine

Run `mise run wasm` to build `build/cartograph.wasm`. The module needs no imports and keeps no state between calls. Every call replays the log it is given.

```js
const { instance } = await WebAssembly.instantiate(bytes)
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

This prints `Vesper 16`. Allocate buffers with `blood_alloc(bytes, 16)`. Memory can grow during a call, so create typed arrays after it.

| Function | Result |
| --- | --- |
| `guide(reply, size)` | JSON with the ports, charters, lessons, letters, specialists and ribbons |
| `voyage(chart, log, length, reply, size)` | JSON with `voyage`, or `refused` with the order number and the reason |
| `resume(file, length, reply, size)` | The same answer for the bytes of a WICK1 save |
| `paint_water(chart, watch, pixels, count)` | The islands and the sea at that tide |
| `paint_scene(chart, log, length, toward, frugal, tick, travel, water, count, pixels, count)` | Everything that moves, over a picture from `paint_water` |
| `paint_field(chart, log, length, pixels, count)` | Three finds of a survey, 640 by 112 |
| `paint_year(chart, log, length, pixels, count)` | The crew, the four cases and the clock, 640 by 160 |
| `play_event(chart, log, length, samples, count)` | The sound of the last order, as 16-bit mono at 16,000 Hz |
| `play_bar(chart, log, length, bar, samples, count)` | One of the sixteen bars of the harbor tune, 24,000 samples |

The JSON functions return the length of the reply. A length above `size` means the reply did not fit. Painting returns 1 on success and 0 on a bad log or a short buffer. Playing returns the number of samples, or 0.

Pixels are RGBA words, ready for `ImageData`. A picture is 640 by 384, so `count` is 245,760. `toward` is the number of a port whose route is marked, or 7 for none. `frugal` picks the route that saves food. Advance `tick` about 18 times a second and run `travel` from 0 to 256 during a crossing.

To try an order without giving it, call `voyage` with the order added to the log. `cartograph report 17 ow6l` prints the same JSON in a terminal.
