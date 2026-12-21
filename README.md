# Cartograph

Chart the Wick Isles, seven harbors around a tidal sound. Generate an original relief map and a departure table in your terminal. The chart and sailing rules are written in Blood.

## Open a chart

Install [mise](https://mise.jdx.dev/). It builds the pinned [Transfusion](https://github.com/AfkaraLP/transfusion) interpreter once. Use a terminal at least 80 columns wide.

```sh
mise install
mise run test
mise run run -- chart 17
mise run run -- chart 17 2
```

The first number is the chart seed. The optional second number is the watch, starting at zero. Both accept 0 through 65535. Digits mark the ports. Read a row of the passage table from the departure harbor. On chart 17 at watch 2, Hearth's `3:1+1` means wait one watch and then sail one watch to Limekiln.

The tide runs from 0 to 3 and back over six watches. The outer ring of harbors and one dredged inlet to Hearth stay open. Other inlets have a minimum departure tide. Travel time depends on the wind at departure, including after any wait. The table shows the earliest departure on each lane. Only marked lanes are navigable, regardless of the visible coastline.

## Engine

Use `island(seed, port)` and `relief(seed, island, x, y)` on the 80 by 48 survey grid. The terminal chart samples every other row. `passage(seed, watch, from, to)` returns the travel duration, minimum tide and wait before departure. A zero duration means no lane. Ports run from 0 through 6. All functions use integers and need no clock, files or randomness from the host.
