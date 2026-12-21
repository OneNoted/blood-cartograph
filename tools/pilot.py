from heapq import heappop, heappush
from re import findall

from voyages import draw, run, tide


def shortest(seed, start, watch, budget, last_bell, complete, destination, shortcuts):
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
        for to in range(7):
            if port == to:
                continue
            if {port, to} in shortcuts:
                if food + 2 <= budget and t + 2 < last_bell:
                    heappush(queue, (t + 2, food + 2, to))
                continue
            if min(port, to) == 0:
                inlet = max(port, to)
                base = 1
                sill = 0 if inlet == draw(seed, 7) % 6 + 1 else draw(seed, 8 + inlet) % 3 + 1
            elif abs(port - to) in (1, 5):
                base, sill = 2, 0
            else:
                continue
            for leave in range(t, t + 6):
                if tide(leave) < sill:
                    continue
                hours = base + draw(seed, 15 + port * 7 + to + 49 * (leave % 6)) % 2
                if food + hours > budget:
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
    starts.extend((17, path) for path in ["6", "ow6l1", "owg6l1o+2l3g4wl", "." * 31])
    tracks = {
        "s..1": [],
        "s..1D": [{1, 3}],
        "s..1od3gd": [{1, 3}, {3, 5}],
        "s..1od3gd5wd": [{1, 3}, {3, 5}, {5, 1}],
        "sowg6l1o+2l3g4wl.....0+": [],
    }
    starts.extend((17, path) for path in tracks)
    for seed, path in starts:
        state = run("trace", seed, path).stdout.splitlines()[-1]
        _, _, watch, _, start, _, budget, _, _, _, lights, _, _ = map(int, state.split(","))
        for dest in range(7):
            text = run("plan", seed, dest, path).stdout
            links = tracks.get(path, [])
            complete = lights == 7 and (path not in tracks or len(links) == 3)
            expected = shortest(seed, start, watch, budget, 32, complete, dest, links)
            actual = set()
            if "Already in port" in text:
                actual.add((watch, 0))
            for keys, t, cost in findall(r"([0-6.]+) +arrive (\d+) +spend (\d+)", text):
                row = run("trace", seed, path + keys).stdout.splitlines()[-1].split(",")
                assert (row[2], int(row[4]), int(row[6])) == (t, dest, budget - int(cost))
                actual.add((int(t), int(cost)))
            assert actual == expected, (seed, path, dest, expected, actual)
            checks += 1
    print(f"{checks} pilot plans verified against a time-dependent shortest path search")


if __name__ == "__main__":
    main()
