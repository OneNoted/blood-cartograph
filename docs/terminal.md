# In a terminal

`cartograph --help` lists all commands, and `cartograph play --help` explains one of them. See the [README](../README.md#install) for how to get the program.

## Take the helm

```sh
cartograph helm
```

Type one order per line, such as `buy oil`, `sail 6` or `light`, or several as keys, such as `ow6l`. If one of them isn't possible, none is carried out. The most useful requests:

| Type | To |
| --- | --- |
| `route 2` or `route gannet` | see the ways to Gannet |
| `go 2` or `coast 2` | take the fastest, or the one that saves food |
| `markets` | compare the prices at the time you could be there |
| `hint` | ask the first mate |
| `chart` | draw the chart |
| `undo`, `retry` | take back one order, or the whole voyage |
| `log` | print the voyage as one line |
| `save morning.wick`, `quit` | keep it for later |
| `help` | see the rest |

`cartograph helm 17 t` starts the lesson. Type `lesson` for the current step.

## Ask about a position

Every other command takes a chart number and a log, and prints an answer. The log is a line of keys: `0` to `6` sail, `.` waits, `o` `g` `w` buy, `O` `G` `W` sell, `l` lights the lamp, `+` buys food and `f` fishes. [Voyages](voyages.md) has the others.

```sh
cartograph play 17 ow6l
cartograph plan 17 gannet ow6l
cartograph markets 17 ow6l1
cartograph recap 17 owg6l1o+2l3g4wl.....0
cartograph trace 17 ow6l
cartograph report 17 ow6l
```

In this order: the harbor, the ways to Gannet, the prices, the points of a finished voyage, one line of CSV per order, and everything as JSON.

`cartograph markets 17 ow6l1` shows for each harbor the next six departures, when you would arrive, the meals, the prices then, and the single cargo that earns the most if you buy it now:

```
From Tarn at watch 6   /   Oil, glass, wick (buy/sell on arrival)
Port        Direct   ETA   Food    O   G   W    Cargo margin
0 Hearth    ..121.    9      1    5/3 5/3 5/3   4 oil +4
1 Tarn      ------    6      0    2/0 7/5 8/6
2 Gannet    322233    9      2    7/5 7/5 7/5   4 oil +12
```

The margin leaves out food and what a lamp would pay.

## Save files

```sh
cartograph save new.wick 17 ow6l
cartograph load new.wick 1o+
cartograph resume new.wick
```

`load` shows the position after some more orders without changing the file, and `resume` goes on playing. A save is one line of text with the chart, up to 512 orders and a checksum. The game in the browser reads and writes the same files. An existing file is never overwritten.

## Pictures and sound

```sh
cartograph paint 17 ow6l --to gannet -o course.png
cartograph paint 17 s..1od3gd5wd --sheet field -o field.png
cartograph paint 17 c --sheet year -o year.png
cartograph listen 17 ow6l -o bell.wav
cartograph listen 17 b --music -o harbor.wav
```

A chart is 640 by 384 pixels. `--to` marks the pilot's course. The other two sheets are the notebook of a survey and the crew with the clock. `listen` writes the sound of the last order, or with `--music` the sixteen bars of the harbor tune, which change with the chart and the weather.

## Exit status

0 if there was an answer, 1 if a file could not be read or written, and 2 if the command, the log or the save makes no sense. The reason goes to standard error.
