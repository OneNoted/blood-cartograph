# How to play

The mail fleet arrives in 32 watches. Light the three lighthouses, Gannet, Rime and Vesper, and be back in Hearth before the last bell. [Play in the browser](https://onenoted.github.io/blood-cartograph/) or type `cartograph helm` in a [terminal](terminal.md).

The first voyage is a lesson of 16 steps on chart 17. Follow the outlined buttons. If you leave the course, **Rejoin** takes you back to it, and **Leave lesson** lets you go on alone with the crates you have.

## Harbors

| Key | Harbor | Makes | Its lamp burns |
| --- | --- | --- | --- |
| 0 | Hearth | | |
| 1 | Tarn | oil | |
| 2 | Gannet | | oil and glass |
| 3 | Limekiln | glass | |
| 4 | Rime | | glass and wick |
| 5 | Thimble | wick | |
| 6 | Vesper | | wick and oil |

Every crate costs 5 crowns in Hearth, 2 or 3 where it is made, and 7 or 8 elsewhere. A harbor pays two crowns less than it asks. Prices outside Hearth change every six watches.

A lit lamp earns eight crowns and takes one watch. The hold has room for four crates.

## Time, tide and food

Time is counted in watches, and only sailing, waiting, fishing and lighting a lamp use any. Trading is instant.

The tide rises and falls every six watches. The ring of harbors around Hearth is always open. Of the six channels into Hearth, one is dredged and the others need a certain depth when you leave. The wind at departure decides whether a crossing takes one watch longer.

A watch at sea costs one meal. Waiting in port costs none. Buy six meals for four crowns, or fish for two watches to catch four. The locker holds ten. You may arrive with an empty locker, but if a crossing needs more meals than you have, the boat drifts and the voyage is over.

## The pilot

Select a harbor to see the next six departures and the route. The pilot looks for the fastest route and for the one that uses the least food, with waits and stops in other harbors. It never proposes a crossing that would end the voyage. It doesn't trade for you, and it doesn't know whether enough time is left for the other lamps.

## Orders and keys

| In the game | Key |
| --- | --- |
| Select a harbor, then sail | `0` to `6`, then Enter |
| Back to the dock | Escape |
| Buy oil, glass, wick | `o` `g` `w` |
| Sell oil, glass, wick | `O` `G` `W` |
| Light the lamp | `l` |
| Buy food, fish | `+` `f` |
| Wait one watch | `.` |
| Undo one order | `u` |
| Logbook, help, sound | `j` `?` `m` |

The other voyages add a few more orders, see [Voyages](voyages.md).

## Points

A safe return is worth 100 points, 10 for each watch left, 2 for each crown and 5 for each harbor visited. A rescued crew adds 20 and a delivered clock case 25.

There are nine ribbons, for example **Flying start** for coming home by watch 22, **Fair wind** for never waiting and **Hand line** for not buying food. The help page of the game lists them all.

## Saves, links and replays

Progress is kept in the browser. The logbook (`j`) can do more:

- **Save file** writes a small text file that the terminal program opens as well. **Open file** reads it back.
- **Copy a link to this voyage** gives you an address such as `https://onenoted.github.io/blood-cartograph/#17/ow6l`. The number is the chart, and the rest are the orders. A link to a finished voyage plays it back.
- **Replay voyage** goes through every order with a slider. The voyage itself stays as it is.
- The voyage you left for another one is kept under **Return to previous voyage**.

The whole game is also a [single file](https://onenoted.github.io/blood-cartograph/offline/) that you can save and open without a connection.
