# Embedding the engine

Run `mise run wasm` to build `build/cartograph.wasm`. The module needs no imports. Each call replays its own input, so independent boats can share the same instance and scratch space between turns. Use non-overlapping input and output buffers allocated with `blood_alloc(byteCount, 8)`. Pointers are byte addresses in the module's exported memory. Lengths count elements. Pass aligned, allocated ranges only.

## Read the current boat

```js
const engine = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
const input = engine.blood_alloc(512, 8)
const output = engine.blood_alloc(16 * 4, 8)
const log = new TextEncoder().encode("ow6l")
new Uint8Array(engine.memory.buffer, input, 512).set(log)
const result = engine.snapshot(17, input, log.length, output, 16)
if (result) throw new Error("Rejected replay " + result)
const row = new Uint32Array(engine.memory.buffer, output, 16)
console.log(row[2], row[4], row[10])
```

This prints watch 3, port 6 and a lights mask of 4. The first 13 little-endian 32-bit words follow the CSV ledger. In order they hold the number of completed orders, last ASCII code, watch, tide, port, crowns, food, oil, glass, wick, lights, visited and result. The last three words give the watch limit, crate capacity and food capacity.

To evaluate one prospective action without editing the replay, call `preview(seed, input, length, ascii, output, 16)`. On success this writes the same row as appending the action and calling `snapshot`. A successful order can still end the voyage. Inspect the result column before confirming a risky crossing.

Use `advise(seed, input, length, output, 3)` to read a first-mate hint. The three output bytes select a hint template, a port and a good in the directory from `cartograph guide --json`. Tokens in braces stand for the port name, its required pair of goods, the requested item, or the name of its source harbor. Finished voyages return 254.

Use `debrief(seed, input, length, output, 12)` for twelve 32-bit words. They count watches at sea, completed crossings, waits, crates bought, crates sold, crowns spent, crowns received, fishing trips, food purchases, harbors visited, points and a ribbon mask. A failed crossing counts time at sea. Only a safe return earns points or ribbons. Bit N of the mask corresponds to entry N of `awards` in the field guide.

Use `soundings(seed, input, length, output, 9)` to read nine bytes. The first six give charter (0 mail, 1 survey, 2 relief or 3 winter), surveyed reef mask, installed fitting mask, readiness to return, watches per fishing trip and gross catch. The last three give the parts discovered at Tarn, Limekiln and Thimble in that order. Zero means unrevealed. Reef bits 1, 2 and 4 correspond to those same ports. Part bits 1, 2 and 4 mean rack, net and chest, as in `fittings` in the field guide. A completed reef with no matching installation was sold.

`recovery_plan(seed, input, length, install, output, 6)` returns the checked orders for the wreck in the current port. Set `install` to 1 to fit or 0 to sell. The output bytes contain the order count, two ASCII slots, crowns spent, crowns received and elapsed watches. Fitting includes buying a local crate when needed. A refused recovery returns the order error alone. Check for a terminal outcome before committing the orders.

`storm_calendar(seed, input, length, output, 132)` returns 254 outside a storm charter. Otherwise, read four bytes for the sheltered port mask (bit N for port N), rescue count, current watch and deadline. At offset `4 + watch * 4` read four bytes for the exposed port (zero during a lull), requested good, watches remaining in that front and whether a crew still needs help. The same current shelter mask applies to all rows. Ignore past watches. Entries at and beyond the deadline are zeroed.

## Exchange save files

`seal(seed, input, length, output, 544)` validates a replay and writes WICK1 bytes. Its positive return is the file size. `unseal(file, size, output, 514)` verifies the tally and the actual voyage before writing a little-endian 16-bit seed followed by compact ASCII orders. Its positive return includes both seed bytes. Both functions return zero and leave the destination untouched for a rejected request.

## Look ahead

`forecast(seed, watch, from, output, 98)` writes seven rows of fourteen 32-bit words, one per destination including the departure port. Each row gives the island x, y, radius, spur x and y, then the sailing duration, sill and wait. A zero duration means there is no direct lane. Prices follow as three asks and three bids in oil, glass, wick order. Prices apply at the supplied watch.

`harbor_board(seed, input, length, output, 98)` uses the same layout as `forecast`, starting at the current port and watch with all discovered channels. Use `forecast` for the base chart only. In native code, `crossing(voyage, watch, from, to)` includes discoveries and `passage(seed, watch, from, to)` uses the original lanes.

`passage_plan(seed, input, length, destination, frugal, output, 35)` uses a byte buffer. Pass 0 for fastest and 1 for least food. The first three bytes contain the order count, elapsed watches and food consumed. The next count bytes are ASCII orders. Zero orders with a successful return means you have already arrived.

`outlook(seed, input, length, output, 126)` writes seven rows of eighteen bytes. Each row gives the fastest route's reachability, elapsed watches, food cost, three asks, three bids, most profitable single good (0 oil, 1 glass, 2 wick), number of crates, total cargo margin and six consecutive direct departure windows. Window values are sailing times, 0 closed, 254 no lane or 255 past the final bell. Ignore the prices for unreachable ports and the item code for zero crates. Finished voyages return 254.

`relief_plan(seed, input, length, cheap, output, 41)` plans a complete rescue. Pass zero to minimize arrival time, then price, or one for price first, then time. Each uses food as the final tiebreaker. The first eight bytes give order count, target, requested item, elapsed watches, food including one meal, crowns spent, supply port and purchase watch. A carried crate sets both purchase fields to 255. Up to 33 ordinary ASCII orders follow, including a final `a` to hand over aid. The eight-crown rescue reward comes after any purchase. A result of 254 means no feasible response.

## Render event audio

Use `event_info(seed, input, length, output, 4)` for four 32-bit words. They give sample rate, cue number, frame count and number of voices. The last order selects the cue, with endings taking priority. An empty log plays the opening chord. The synth emits 16,000 Hz, signed 16-bit mono PCM.

`event_wave(seed, input, length, firstFrame, output, byteCount)` writes little-endian PCM for the requested interval. Provide two bytes per frame. Odd lengths or windows beyond the end of the cue return 255. Any chunking gives the same samples. The host chooses how to play or save them.

`music_wave(seed, input, length, firstFrame, output, byteCount)` uses the same format as `event_wave`. Read `music_rate()`, `music_frames()` and `bar_frames()` for the sample rate, loop size and bar size. The 24-second score gives each bar 24,000 frames. A read may cross bars but cannot run past the loop boundary. The browser requests one bar at a time with the current replay, so the accompaniment follows the boat without resetting the melody.

## Return codes

The simulation functions return zero on success and preserve the output buffer on rejection. A code of 254 means no safe route and 255 means invalid bounds. Otherwise divide by 256 and round down to get the one-based index of the first rejected order. The remainder is the order error defined in [voyage.blood](../src/voyage.blood).

The seed and forecast watch must be in 0 through 65535, port numbers in 0 through 6 and logs at most 512 bytes. Reuse buffers or discard the module instance when finished. `mise run differential` uses Node.js to compare the exported functions with the terminal interface.

## Replay a campaign

For logs beginning with `c`, read the current charter from `soundings`. Ordinary snapshot, rescue register and debrief fields describe the active season. A status of 1 after spring, summer or autumn means shore leave. Use `preview` with C, K, L or X to inspect the next departure. A case aboard reduces the snapshot’s cargo capacity by one. Use `preview` with p to check pickup or delivery.

`yearbook(seed, input, length, output, 60)` writes 60 32-bit words. A valid ordinary log returns 254. The first 12 words hold the current season (1–4), crew mask, banked points, total points, clock part mask, current case status (0 waiting, 1 aboard, 2 delivered), pickup port, delivery port, shore leave flag, complete clock flag, watches per light and combined ribbon mask. Crew bits 1, 2 and 4 identify the carpenter, cook and keeper. Clock bits 1, 2, 4 and 8 mark the four seasons.

Four 12-word rows follow. Unreached seasons are all zero. Each row gives the start and end log lengths, opening order in ASCII, starting and current crowns, watch, completed crossings, rescues, gear mask, outcome, score and ribbon mask. Replay the prefix of length `start` to retry the leg with the chosen hire. A prefix of length `start - 1` returns to the previous hiring decision for seasons after spring.

## Read crew messages

`rescue_register(seed, input, length, output, 19)` writes a count byte and six triples in rescue order. Each triple contains a port number, the watch when aid arrived and a good number. Read `ports[port].launch` and `ports[port].signal` from the directory for the responding boat and its message. Unused rows are zeroed. The register also covers unfinished voyages. Unlike the weather calendar it records what actually happened on past watches.

## Illustrate the yearbook

`annual_plate(seed, input, length, output, pixels)` paints a 640 × 160 RGBA sheet in 102,400 words. Four 80 × 80 portraits start at x offsets 0, 96, 192 and 288 on the top row. They show Ada, Pimm, Orla and Mara. The same offsets at y = 80 contain the four case illustrations, highlighted on delivery. Crop 224 × 160 pixels at x = 400 for the clock cabinet. On a Clockmaker finish, the long hand points to the final tide. Ordinary voyages return 254.

## Give sailing lessons

Start the guided mail run with `t` on chart 17. Call `lesson_status(seed, input, length, output, 6)` with room for six 32-bit words. They are the zero-based index into `guide --json`'s lessons, the next ASCII order, the remaining waits before that order, the number of replay bytes at the last checkpoint, a detour flag and a completion flag. On completion the index equals the number of lessons. Do not index the list then. On detour, truncate the log to the checkpoint to rejoin. Drop just the leading `t` to play freely. Return code 254 means that a valid log is outside training. A training order on another chart fails with order code 27.

## Illustrate the field notebook

`field_plate(seed, input, length, output, pixels)` needs 71,680 words. The transparent RGBA result spans 640 × 112 pixels. Crop 160 × 112 stamps starting at horizontal offsets 16, 240 and 464 for the three survey ports. An undiscovered site shows a question mark. The call returns 254 outside a survey and leaves the surface untouched on errors.

## Draw a map

Allocate `chart_width() * chart_height()` words for the landscape. Call `raster(seed, watch, ptr, pixels)` to draw opaque RGBA pixels in row order. The top left corner is the origin. Keep a copy of the clean field for each water level in use. `decorate(seed, lights, tick, ptr, pixels)` adds all seven settlements, including the state of each lantern. Restore the clean field before painting another frame to avoid leaving old sails and smoke behind. Use `island_centers(seed, ptr, 14)` to get seven x and y pairs in 32-bit words. A caller can use the pixel bytes directly as a canvas ImageData buffer.

For the full game overlay, restore a clean raster and call `scene(seed, input, length, focus, tick, travel, ptr, pixels)`. The first three arguments match `snapshot`. Use a destination ID as focus or add seven for a low-food route. Focus on the current port for no highlight. Advance tick about 18 times per second and animate travel from 0 to 256 on a crossing. Use 256 to draw a settled position. The scene includes the settlements. On storm charts it also paints the sky tint, squall, rescue boats, secured markers, lights and reflections. A 16-watch cycle controls darkness. Hold tick constant and set travel to 256 to suppress animation. It expects the underlying raster for the replay's seed and watch.
