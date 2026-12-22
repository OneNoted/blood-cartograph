# Cartograph

The mail fleet is due in 32 watches. Light three beacons before the sound fills with fog, then get your cutter back to Hearth. Cartograph is a single-player trading game and a deterministic island engine written in Blood.

![The seven harbors at the start of chart 17](docs/first-watch.png)

## Play offline

Install [mise](https://mise.jdx.dev/). It builds the pinned [Transfusion](https://github.com/AfkaraLP/transfusion) interpreter once. Use Node.js 22.23 or newer for the browser build.

```sh
mise install
mise run game
```

Open **build/cartograph.html** directly in a modern browser. All the art, game logic and controls are inside the file. It runs offline with no server or downloads.

Choose **Take the first voyage** at the opening market for a guided trip on chart 17. Follow the outlined controls through sixteen steps. Rejoin rolls back a detour. Leave lesson keeps your trades and crossings. From a terminal, use `mise run run -- helm 17 t` and type `lesson`, `rejoin` or `leave lesson`.

Start by buying oil and wick in Hearth. Select Vesper on the map and follow the gold route. Light the beacon when you arrive. Use the same approach for Gannet and Rime, or sell goods on the way to pay for provisions. Check the arrival prices before you sail.

* Choose **Mail run** under the title to switch charters, play a four-season campaign or try another chart.
* Select an island or press its number. Enter takes the planned route. Escape returns to the current dock.
* Press O, G or W to buy oil, glass or wick. Hold Shift to sell. Press L to light a beacon, F to fish, + to buy food or period to wait.
* Press U to undo one order or J for the logbook. The logbook offers new charts, local save files, the previous voyage and reduced motion.
* Progress is kept in browser storage when available. Moving or replacing the HTML file can affect local storage. Export a save for keeps or to play in the terminal.

The build embeds an import-free Blood WebAssembly module and its field guide. Blood paints the chart, runs the pilot and checks each order. The browser handles input, the ledger and storage. `mise run test-game` exercises the single file in an isolated Chromium profile. Set `CHROMIUM` to choose a different Chromium executable.

## Open a terminal chart

Use a terminal at least 80 columns wide.

```sh
mise run test
mise run run -- chart 17
mise run run -- chart 17 2
```

The first number is the chart seed. The optional second number is the watch, starting at zero. Both accept 0 through 65535. Digits mark the ports. Read a row of the passage table from the departure harbor. On chart 17 at watch 2, Hearth's `3:1+1` means wait one watch and then sail one watch to Limekiln.

The tide runs from 0 to 3 and back over six watches. The outer ring of harbors and one dredged inlet to Hearth stay open. Other inlets have a minimum departure tide. Travel time depends on the wind at departure, including after any wait. The table shows the earliest departure on each lane. Only marked lanes are navigable, regardless of the visible coastline.

## Print an illustrated chart

With Node.js 22.23 or newer, `mise run postcard -- 17 3` draws a 640 by 384 pixel map to `build/chart-17-3.png`. Compare it with watch 0 to see exposed reefs and sand. Blood renders the pixels and the Node task packages them as PNG. Run `mise run test-chart` to check the tide cycle and drawing bounds.

Use `mise run voyage-card -- 17 ow6l 2` to paint a voyage after lighting Vesper, with the pilot's course to Gannet in gold. The output is `build/voyage-17-3.png`. Omit the destination to show just the current lanes. Both image commands replace their own output for the same chart and watch.

## Play at the helm

```sh
mise run run -- helm 17
```

Type `buy oil`, `buy wick`, `sail 6` and `light`, one line at a time. Try `chart`, `help`, `log` or `undo`. The helm also accepts a line of compact orders. A bad order rejects the entire line. Undo removes just the last character, including after a win or loss.

Type `save morning.wick` to create a save, then `quit`. Save files are never overwritten. Continue in a later session or try the included voyage.

```sh
mise run run -- resume morning.wick
mise run run -- resume examples/vesper.wick
```

Ask for a `hint` at the helm or run `mise run run -- hint 17 ow`. The first mate considers the supplies aboard and which unlit beacons you could still reach. This is local advice, so check the return passage yourself. Type `guide` to meet the keepers and read about each harbor's trade. `mise run run -- guide --json` exposes the directory to other programs.

## Take a coastal survey

Choose **Coastal survey** under the game title and set out. In the terminal, use `mise run run -- helm 17 s` or type `survey` before any other order. This charter also requires a sounding at each of the three trading ports. Find a piece of ship's gear when you reach each reef. Choose `fit` (`d`) to spend a crate of local produce and one watch on installation, or `salvage` (`D`) to sell the find for six crowns over two watches. Either choice completes that survey.

In the game, choose **Inspect the wreck** or press N to open your notebook. Missing the local crate? The crew can buy it at the current price and fit the part in the same visit. Use `outfit` at the helm to do this. Open `examples/tarn.wick` to start at a wreck on chart 17.

A cargo rack holds six crates. A drift net brings in six food in one watch. An ice chest fills your locker and takes its capacity to fourteen. Every chart has one of each fitting. Try `mise run run -- play 17 s..1od` to equip the drift net in Tarn.

Every survey opens a two-watch channel in both directions. Tarn opens the cut to Limekiln, Limekiln to Thimble and Thimble back to Tarn. These routes bypass the rocky headlands at every tide. Try `mise run run -- plan 17 3 s..1D` and compare the result with `mise run run -- plan 17 3 s..1`.

Open `field` at the helm or run `mise run run -- field 17 s..1od3gd5wd` to read the recovered notes. Use `mise run field-card -- 17 s..1od3gd5wd` for a transparent PNG of the finds. Two new ribbons reward fitting or selling all three parts before you bring the cutter home.

## Answer a distress call

**Storm relief** gives you 26 watches to help at least one crew, light the beacons and return home. **Winter survey** gives you 32 watches and requires all three reef surveys as well. Choose either from the game title or start `mise run run -- helm 17 b` for relief and `mise run run -- helm 17 r` for winter.

Open the weather signal over the map or press B. Type `weather` at the helm. A squall moves every two watches, closing one harbor's direct connection to Hearth and adding one watch on its exposed coastal lanes. The forecast lists every departure watch. A sheltered survey channel still takes two watches. Sailing time depends on conditions at departure.

Visit the affected harbor during the squall. Bring the requested crate and one food. Press A or type `aid` to help. The crew pays eight crowns and keeps the harbor open during future storms. Ordinary tide limits still apply. Each rescue adds 20 points on safe return. Try `mise run run -- weather 17 bgw..1oo2l..` for an active call at Gannet.

Ask the pilot for a complete rescue at `mise run run -- rescue 17 b` or type `rescue` at the helm. On this chart, the first answer buys glass at Hearth for five crowns and reaches Rime at watch 5. The cheapest answer waits to buy glass in Limekiln for two crowns and helps the crew at watch 6. Type `answer` or `economize` to execute one of the plans. In the browser, open **Weather signals** and select **Send aid**.

The rescue pilot accounts for the exact signal window and reserves a meal for the crew. It can wait, sail and buy one missing crate before giving aid. It leaves selling, provisioning, lighting beacons and surveying to you. A plan secures one harbor and can still use up time or supplies you need for later goals.

Try `mise run run -- resume examples/gannet.wick` followed by `aid` and `recap`. Read the rescued crews’ messages in the logbook. Help at least two crews and return safely for the Lifeline ribbon.

![Moonlit Gannet with its lantern working and a green rescue marker](docs/nightfall.png)

The storm charts change light with the watch. The first light you restore casts a beam over the water. A green marker stays behind where the rescue boat used to be. See [Signals in the rain](docs/releases/v0.5.0.md) for a guided rescue.

## Sail a full year

Choose **Four seasons** under the title or start `mise run run -- helm 17 c` for four linked seasons. Sail the spring mail, summer coastal survey, autumn relief and winter survey on one chart. Each safe return banks that season’s score. Complete all four to finish the year.

Before the next voyage, hire one specialist or type `next season`. Pay wages once. Half the remaining crowns, rounded down and capped at eight, go on top of the next season’s 18 crowns. The specialists stay aboard. The cargo, discoveries, beacons and shelters reset.

| Helm order | Key | Crowns | Effect |
| --- | --- | ---: | --- |
| hire carpenter | C | 6 | Ada adds two crate spaces, even with a rack |
| hire cook | K | 8 | Pimm brings twelve food and adds two locker spaces |
| hire keeper | L | 11 | Orla lights beacons instantly with the same supplies |
| next season | X | 0 | Keep more of your earnings |

Try `mise run run -- helm 17 cowg6l1o+2l3g4wl.....0` to start with spring safely behind you. Type `hire cook`, check the provisions, then `undo` to compare another hire. Save the whole year with `save year.wick`. The 512-order limit applies to the whole campaign.

Open **Yearbook** with Y or type `year` at the helm to read Mara’s letters, compare the season accounts and see which cases arrived. For structured results, use `mise run run -- year 17 cowg6l1po+2pl3g4wl.....0 --json`. The four leg records give order boundaries and the rewards earned in each season. The ordinary `recap` command focuses on the current leg.

Choose **Retry** after a loss or type `retry` at the helm to restart the current season. Earlier scores, supplies for the new season and the current hire survive. Use `undo` at the start of a new season to revisit the hire. [The tide clock](docs/releases/v0.6.0.md) covers the four-season ending.

### Restore the tide clock

Every season brings a different sealed case. The manifest lists its workshop and lighthouse. Collect the case with `parcel` or `p` at the workshop. It takes up one crate space until you deliver with `p` at the lighthouse. The keeper pays six crowns, and a safe return earns another 25 points. This work is optional. Complete all four shipments and get home in winter to hear the clock strike and earn the Clockmaker ribbon.

![Yearbook portraits and the completed tide clock](docs/clockmaker.png)

Use `mise run year-card -- 17 c` to print a transparent PNG of the crew and empty clock cabinet. Give the task a longer campaign log to see the cases installed. The fixture `examples/clockmaker.wick` is one homeward crossing from a complete clock.

On chart 17, type `owg6l1po+2pl3g4wl.....0` after starting a campaign. The first `p` picks up the brass hands at Tarn and the second delivers them at Gannet. Spring ends with 289 points and 17 crowns.

## Ask the pilot

At the helm, `route 4` previews travel to Rime. `go 4` takes the quickest safe route. `coast 4` uses the least food, then breaks ties by time. Both append ordinary orders to your log. To plan outside the helm use `mise run run -- plan 8 4` or `mise run run -- plan 17 2 6`. The last argument is an optional log.

On chart 8 you can sail via Limekiln in three watches for three food (`34`) or wait for the direct channel and spend one food over four watches (`...4`). The pilot considers a fresh departure every watch, including wind changes during an open tide. It can wait and sail but will never trade, buy food, fish, or commit a loss. A route can still leave you with too little time for later deliveries.

At the helm, `markets` shows six watches of direct departures and all seven markets at the time you could get there. The best single cargo you can fit and afford appears on the right, with its gross margin for the trip. It assumes you sail the quickest safe route and sell everything you just bought. The calculation excludes food costs and any reward for lighting a beacon. Try `mise run run -- markets 17 ow6l1` to look for export opportunities in Tarn.

## Script a voyage

Start a run with `mise run run -- play 17`. Add one command at a time to the last argument to take turns. Each command is one character. Replay stops at the first impossible command.

```sh
mise run run -- play 17 ow
mise run run -- play 17 ow6
mise run run -- play 17 ow6l
```

This buys oil and wick in Hearth, crosses to Vesper and lights its beacon. Each port displays prices and available lanes. Tarn sells cheap oil, Limekiln makes glass and Thimble braids wick. Prices outside Hearth change every six watches. Buy at the source, then sell at a distant port or deliver to a beacon.

| Order | Effect |
| --- | --- |
| `0` to `6` | Sail to a numbered port. Spend one food per watch at sea. |
| `.` | Wait one watch for tide or wind. |
| `o`, `g`, `w` | Buy one oil, glass or wick. Four crates fit in the hold. |
| `O`, `G`, `W` | Sell one crate for the local bid. |
| `l` | Light the local beacon using its two required goods. Earn eight crowns and spend a watch. |
| `+` | Pay four crowns for six food, up to ten in the locker. |
| `f` | Fish for two watches to add four food, up to ten. |

Trading and buying food take no time. A crossing with too little food leaves you adrift. You can dock with an empty locker and fish, even if you're broke. On a mail run, arrive in Hearth with all three lights burning by watch 32 to win. Other charters also check their extra objectives and deadlines. A later arrival loses.

Use `mise run run -- save new.wick 17 ow6l` to write a log directly. The command `mise run run -- load examples/vesper.wick 1o+` replays the save and three extra orders without editing the file. The WICK1 format stores the seed, up to 512 orders and a tally to catch accidental edits. Restoring a save checks the tally, then repeats the orders to reconstruct the boat and all three beacons.

## Replay a voyage

In the logbook, select **Replay voyage**. Drag the slider or play back every order in sequence. Escape returns to the live voyage. The replay shows the holds, prices paid, trading activity, sailing time and visited harbors through the selected order. A replay leaves the saved log intact.

Run `mise run run -- recap 17 owg6l1o+2l3g4wl.....0` or type `recap` at the helm to see the totals. That run returns on watch 22 with 252 points and the Flying start ribbon. A safe return earns 100 points, plus ten per unused watch, two per crown and five per visited harbor. See **How to play** in the game for the ribbons.

## Inspect a run

`mise run run -- trace 17 ow6l` prints CSV. Row zero is the departure state. Later rows include the order's ASCII number. In the lights column, bits 0, 1 and 2 mark Gannet, Rime and Vesper. In visited, bit N marks port N. Results are 0 underway, 1 home safe, 2 fogbound and 3 adrift. Bad logs exit with status 2 and no partial table.

Run `mise run oracle` with Python 3 to compare complete ledgers against an independent circuit planner, exercise save files in a temporary directory and verify routes, distress calls and campaign accounts. See the [first release notes](docs/releases/v0.1.0.md) for a guided trip.

## Sound

Click the speaker or press M to turn on sound. The logbook offers a volume slider and an option to play effects alone. Audio starts off on each page load and pauses while the tab is hidden.

The harbor tune is in 6/8. A 16-bar whistle melody runs above plucked strings, bass and surf. Each chart changes the picking pattern. Storms bring a low horn, night drops the melody an octave and beacons answer with bells. `mise run music -- 17 b` writes a full storm loop to `build/harbor-17.wav`.

`mise run sound -- 17 ow6l` writes Vesper’s bell to `build/event-17-6.wav`. Use another replay to hear the last accepted order or the voyage ending. `mise run run -- cue 17 ow6l 1320` prints a 16-sample window at frame 1320 as JSON. The cue generator runs entirely in Blood. `mise run test-sound` compares native and WebAssembly output and checks the bell pitch.

## Engine

Run `mise run wasm` to build an import-free WebAssembly library. The [embedding guide](docs/wasm.md) describes replay, forecasts and routing. Run `mise run differential` with Node.js to compare it with native Blood.

Use `island(seed, port)` and `relief(seed, island, x, y)` on the 80 by 48 survey grid. The terminal chart samples every other row. `passage(seed, watch, from, to)` returns the travel duration, minimum tide and wait before departure. A zero duration means no lane. Ports run from 0 through 6. All functions use integers and need no clock, files or randomness from the host.

`voyage(seed)` creates a fresh state. `act(mut state, key)` applies one ASCII command and returns zero on success. Rejections leave state alone. Use `outcome(state)` after each move or `replay(seed, log)` to run a whole sequence.
