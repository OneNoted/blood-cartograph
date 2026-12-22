from heapq import heappop, heappush
from re import findall

from relief import crossing, front, ledger
from voyages import run


def shortest(seed, start, watch, budget, last_bell, complete, destination, shortcuts, protected):
    queue = [(watch, 0, start)]
    arrivals = {}
    seen = set()
    while queue:
        t, food, port = heappop(queue)
        if (port, food) in seen:
            continue
        seen.add((port, food))
        if port == destination:
            arrivals[food] = t
            continue
        if complete and port == 0:
            continue
        for leave in range(t, last_bell):
            storm = front(seed, leave)
            if protected is None or storm in protected:
                storm = 0
            for to in range(7):
                hours = crossing(seed, leave, port, to, storm, shortcuts)
                if not hours or food + hours > budget:
                    continue
                if leave + hours < last_bell or (to == 0 and complete and leave + hours == last_bell):
                    heappush(queue, (leave + hours, food + hours, to))
    if not arrivals:
        return set()
    soon = min((w, f) for f, w in arrivals.items())
    economical = min(arrivals)
    return {soon, (arrivals[economical], economical)}


def main():
    checks = 0
    starts = [(seed, "") for seed in (0, 8, 41, 813, 65535)]
    starts.extend((17, path) for path in [
        "6", "ow6l1", "owg6l1o+2l3g4wl", "." * 31, "s..1", "s..1D", "s..1od3gd",
        "s..1od3gd5wd", "sowg6l1o+2l3g4wl.....0+", "b", "bgw..1oo2l..a", "r..1od3gd",
        "r..1od3gdga5wdwww6Wol1o3gg4lf", "bgw..1oo2l..a3gg+4Gwl5awo+6l",
    ])
    starts.extend([(0, "r"), (42, "b..."), (65535, "b")])
    for seed, path in starts:
        rows = ledger(seed, path)
        _, _, watch, _, start, _, budget, _, _, _, lights, _, _ = rows[-1]
        links = [{r[4], (r[4] + 2) % 6} for r in rows if chr(r[1]) in "dD"]
        protected = {r[4] for r in rows if r[1] == ord("a")} if path.startswith(("b", "r")) else None
        complete = lights == 7 and (not path.startswith(("s", "r")) or len(links) == 3)
        complete = complete and (protected is None or bool(protected))
        bell = 26 if path.startswith("b") else 32
        for dest in range(7):
            text = run("plan", seed, dest, path).stdout
            expected = shortest(seed, start, watch, budget, bell, complete, dest, links, protected)
            actual = set()
            if "Already in port" in text:
                actual.add((watch, 0))
            for keys, t, cost in findall(r"([0-6.]+) +arrive (\d+) +spend (\d+)", text):
                row = ledger(seed, path + keys)[-1]
                assert (row[2], row[4], row[6]) == (int(t), dest, budget - int(cost))
                actual.add((int(t), int(cost)))
            assert actual == expected, (seed, path, dest, expected, actual)
            checks += 1
    print(f"{checks} pilot plans verified against a time-dependent shortest path search")


if __name__ == "__main__":
    main()
