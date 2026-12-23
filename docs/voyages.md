# Voyages

Under the game, choose a voyage and a chart from 0 to 65535. In the terminal, a voyage is chosen by the first key of the log, so `cartograph helm 17 b` starts Storm relief on chart 17.

| Voyage | Key | Watches | What to do |
| --- | --- | ---: | --- |
| [Mail run](https://onenoted.github.io/blood-cartograph/#17/) | | 32 | Light three lighthouses and return |
| [Coastal survey](https://onenoted.github.io/blood-cartograph/#17/s) | `s` | 32 | The same, and search three wrecks |
| [Storm relief](https://onenoted.github.io/blood-cartograph/#17/b) | `b` | 26 | The same as the mail run, and help at least one crew |
| [Winter survey](https://onenoted.github.io/blood-cartograph/#17/r) | `r` | 32 | Lighthouses, wrecks and a rescue |
| [Four seasons](https://onenoted.github.io/blood-cartograph/#17/c) | `c` | 4 voyages | All four, one after the other |

## Coastal survey

Tarn, Limekiln and Thimble lie in mist. Sail there and search the wreck. It holds one of three parts:

| Part | Fitted, it gives you |
| --- | --- |
| Cargo rack | a hold for six crates |
| Drift net | six meals from one watch of fishing |
| Ice chest | a full locker of fourteen meals |

Fit the part with a crate of what the harbor makes (`d`, one watch), or sell it for six crowns (`D`, two watches). Either way a new channel opens: Tarn to Limekiln, Limekiln to Thimble, or Thimble to Tarn. It takes two watches in both directions at any tide.

```sh
cartograph field 17 s..1od3gd5wd
cartograph plan 17 limekiln s..1D
```

## Storm relief

A squall stays over one harbor for two watches, then moves on. It closes the channel from there to Hearth and makes the coast around it one watch slower. Survey channels are sheltered.

A crew in distress asks for one crate and one meal. Bring them while the squall is there and press `a`. They pay eight crowns, and that harbor stays safe for the rest of the voyage.

Press `b` for the forecast. The pilot plans a whole rescue, the purchase included, and shows the fastest and the cheapest:

```sh
$ cartograph rescue 17 b
Fastest   g...4a   help Rime at 5   spend 3 food and 5 crowns
  Buy glass in Hearth at watch 0. The crew pays eight crowns on rescue.
Cheapest  ...3..ga   help Limekiln at 6   spend 2 food and 2 crowns
  Buy glass in Limekiln at watch 6. The crew pays eight crowns on rescue.
```

![Gannet by moonlight with its lamp lit, and the cutter at Rime](nightfall.png)

## Four seasons

Mail run in spring, survey in summer, relief in autumn and the winter survey, all on one chart. The points of each safe return are added up.

Between two seasons you keep half of your crowns, at most eight, on top of the usual 18. You can also hire one specialist, who stays for the rest of the year:

| Key | Who | Crowns | Effect |
| --- | --- | ---: | --- |
| `C` | Ada, carpenter | 6 | Two more crates |
| `K` | Pimm, cook | 8 | Twelve meals at the start and room for two more |
| `L` | Orla, keeper | 11 | Lamps are lit without spending a watch |
| `X` | nobody | 0 | |

Everything else starts anew. If a season goes wrong, **Retry** starts it again with the earlier points and crew.

### The tide clock

Each season a case with a part of the clock waits in one harbor for the keeper of a lighthouse. Press `p` to take it and `p` to hand it over. It fills one place in the hold, pays six crowns, and is worth 25 points when you get home. All four cases and a safe return in winter make the clock run again. The yearbook (`y`) has the letters, the accounts and the clock.

![The crew, the four parts and the finished clock](clockmaker.png)

`examples/clockmaker.wick` is one crossing away from it:

```sh
cartograph load examples/clockmaker.wick 0
```
