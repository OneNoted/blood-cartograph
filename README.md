# Cartograph

Cartograph is a turn-based sailing and trading game for the browser and the terminal: carry oil, glass and wick between seven pixel-art islands, light three lighthouses and get home before the fog.

[Play it now](https://onenoted.github.io/blood-cartograph/) · [How to play](docs/playing.md) · [Releases](https://github.com/OneNoted/blood-cartograph/releases) · [![CI](https://github.com/OneNoted/blood-cartograph/actions/workflows/ci.yml/badge.svg)](https://github.com/OneNoted/blood-cartograph/actions/workflows/ci.yml)

[![The game: a chart of seven islands with the lamp at Vesper burning, a golden course to Gannet, and the orders for the crossing on the right](docs/game.webp)](https://onenoted.github.io/blood-cartograph/)

You have a cutter with room for four crates, 18 crowns, eight meals and 32 watches on the clock. The tide closes channels, the wind stretches crossings, and prices depend on where you are. Nothing moves until you give an order.

## What you can do

- **Learn it by playing.** The first voyage is a lesson that outlines the next button. It takes 16 steps and ends with three burning lamps.
- **Choose a harder one.** Search wrecks in the [Coastal survey](https://onenoted.github.io/blood-cartograph/#17/s), reach boats in distress in [Storm relief](https://onenoted.github.io/blood-cartograph/#17/b), or sail [Four seasons](https://onenoted.github.io/blood-cartograph/#17/c) with a hired crew. See [Voyages](docs/voyages.md).
- **Send a voyage as a link.** A voyage is a chart number and one key per order. [This link](https://onenoted.github.io/blood-cartograph/#17/owg6l1o+2l3g4wl.....0) replays one that scores 252 points. The best mail run on that chart scores 374.
- **Ask the pilot.** `cartograph plan 17 gannet ow6l` finds the fastest way and the one that saves food, across tides and stops.
- **Print a chart.** `cartograph paint 17 ow6l --to gannet -o course.png` paints any position. `cartograph listen 17 b --music -o harbor.wav` writes the harbor tune.
- **Take it with you.** The whole game is also [one HTML file](https://onenoted.github.io/blood-cartograph/offline/) that works without a connection.

## Install

**In the browser:** nothing to install, [open the page](https://onenoted.github.io/blood-cartograph/). It has no trackers and loads nothing from other hosts.

**As a program:** take the archive for your system from the [latest release](https://github.com/OneNoted/blood-cartograph/releases/latest): `cartograph-linux-x86_64.tar.gz`, `cartograph-linux-arm64.tar.gz` or `cartograph-macos-arm64.tar.gz`. The program inside is `cartograph/cartograph`, and it needs nothing else.

**From source:** install [Blood](https://blood-lang.org) and Clang, then build.

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh && sh install.sh
export PATH="$HOME/.blood/bin:$PATH"

git clone https://github.com/OneNoted/blood-cartograph
cd blood-cartograph
blood pkg update
mkdir -p build
blood build -o build/cartograph
export PATH="$PWD/build:$PATH"
```

## A first session

`cartograph helm` lets you play line by line. The other commands take a chart and the orders so far, and answer one question. Here the orders buy oil and wick, sail to harbor 6 and light its lamp:

```
$ cartograph play 17 ow6l
THE WICK ISLES   /   Chart 17   /   Watch 3 of 32   /   Tide 3 of 3
Vesper (6)   16 crowns   6/10 food   0/4 cargo
  oil 0   buy 7   sell 5
  glass 0   buy 7   sell 5
  wick 0   buy 7   sell 5
Beacons
  2 Gannet  oil + glass
  4 Rime  glass + wick
  6 Vesper  lit
Light three beacons and return to Hearth by watch 32.
Crossings (one food per watch at sea)
  0 Hearth  sail 2
  1 Tarn  sail 3
  5 Thimble  sail 2
0-6 sail   . wait   l light (+8 crowns, 1 watch)   + buy 6 food (4 crowns)
o/g/w buy oil/glass/wick   O/G/W sell   f fish (+4 food in 2)
$ cartograph plan 17 gannet ow6l
Pilot to Gannet from Vesper at watch 3
Fastest   ..12   arrive 9   spend 4 food
  Vesper  wait 2  leave 5  >  Tarn 7
  Tarn  leave 7  >  Gannet 9
Frugal    .0....2   arrive 10   spend 2 food
  Vesper  wait 1  leave 4  >  Hearth 5
  Hearth  wait 4  leave 9  >  Gannet 10
$ cartograph play 17 ow6l2
cartograph: order 5: no direct lane
```

[In a terminal](docs/terminal.md) covers the helm, save files, pictures and sound.

## How it works

The rules, the pilot, the pictures and the sounds are one library that keeps nothing between calls. It gets a chart number and a log of orders, replays them, and returns the harbor, the routes or the pixels. The page and the terminal share all of it. The game contains no picture or sound files.

| Folder | Contents |
| --- | --- |
| [`isles/`](isles/) | The library: harbors, orders, tide, weather and scoring, with `paint`, `sound` and `lore` below it |
| [`cli/`](cli/) | The terminal program, one enum of commands |
| [`wasm/`](wasm/) | Nine functions for JavaScript, see [The engine](docs/engine.md) |
| [`site/`](site/) | The web page, and the program that paints its pictures and puts it together |

If you read [Blood](https://blood-lang.org), start with [`voyage.blood`](isles/voyage.blood) and [`apply.blood`](isles/apply.blood). Orders, harbors and refusals are enums, and `Voyage.apply` fails with the reason and leaves the voyage untouched. One table spells every order as a key and as words. A function that uses files, the network or the clock has to declare it with `needs`. The compiler checks that, and nothing in the library does. Property tests compare the pilot with an exhaustive search on random charts.

With [mise](https://mise.jdx.dev), `mise run check`, `lint`, `test`, `build` and `site` do what CI does. `mise run test-page` plays every voyage in Chromium and needs Node.

## Limits

- You choose the route. There is no steering during a crossing, and no real-time action.
- All 65,536 charts have the same seven harbors in about the same places. The coast, channels, wind and prices differ.
- English only. The browser keeps one voyage and the one before it, so save a file for the rest.
- Blood is pre-alpha and changes often.

## More

[Apogee](https://github.com/OneNoted/blood-apogee) flies the mail through mountains in 3D, and [Ridgeline](https://github.com/OneNoted/blood-ridgeline) works with maps of real terrain. Both belong to a [collection of programs in Blood](https://github.com/OneNoted/blood-transfusions-boogaloo).
