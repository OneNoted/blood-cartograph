from dataclasses import dataclass
from re import findall

from voyages import draw, run, tide


def front(seed, watch):
    cycle = list(range(1, 7))
    offset = draw(seed, 691) % len(cycle)
    if draw(seed, 692) % 2:
        cycle = cycle[:1] + cycle[:0:-1]
        offset = (-offset) % len(cycle)
    rotated = cycle[offset:] + cycle[:offset] + [0]
    return rotated[((watch + draw(seed, 693) % 2) // 2) % 7]


def market(seed, t, port, item):
    if not port:
        return 5
    variation = draw(seed, 400 + port * 3 + item + 21 * (t // 6)) % 2
    return (2 if port == 2 * item + 1 else 7) + variation


def crossing(seed, t, a, b, storm, channels):
    if a == b:
        return 0
    if {a, b} in channels:
        return 2
    affected = storm in (a, b) and storm != 0
    if min(a, b) == 0:
        edge = max(a, b)
        dredged = 1 + draw(seed, 7) % 6
        if affected or (edge != dredged and tide(t) < 1 + draw(seed, 8 + edge) % 3):
            return 0
        base = 1
    elif abs(a - b) in (1, 5):
        base = 2 + int(affected)
    else:
        return 0
    return base + draw(seed, 15 + a * 7 + b + 49 * (t % 6)) % 2


@dataclass
class Call:
    at: int
    cost: int
    food: int
    port: int


def search(seed, path, rows):
    _, _, watch, _, start, coins, food, oil, glass, wick, lights, _, result = rows[-1]
    if result:
        return []
    cargo = [oil, glass, wick]
    secured = {r[4] for r in rows if r[1] == ord("a")}
    channels = [{r[4], (r[4] + 2) % 6} for r in rows if chr(r[1]) in "dD"]
    layout = ["RNI", "NIR", "IRN", "RIN", "NRI", "INR"][draw(seed, 640) % 6]
    gear = {layout[r[4] // 2] for r in rows if r[1] == ord("d")}
    free = sum(cargo) < (6 if "R" in gear else 4)
    home = lights == 7 and secured and (path.startswith("b") or len(channels) == 3)
    bell = 26 if path[0] == "b" else 32
    states = [{} for _ in range(bell + 1)]
    states[watch][start, 0, None] = 0
    calls = []

    for t in range(watch, bell):
        storm = front(seed, t)
        if storm in secured:
            storm = 0
        options = dict(states[t])
        if free:
            for (p, spent, carried), price in states[t].items():
                if carried is not None or (p == 0 and home):
                    continue
                for item, amount in enumerate(cargo):
                    cost = market(seed, t, p, item)
                    if amount == 0 and cost <= coins:
                        options[p, spent, item] = min(options.get((p, spent, item), 100), cost)
        lanes = [[crossing(seed, t, a, b, storm, channels) for b in range(7)] for a in range(7)]
        for (port, spent, carried), price in options.items():
            if spent >= food or (port == 0 and home):
                continue
            if storm == port and port != 0:
                need = draw(seed, 709 + port) % 3
                if carried == need or (carried is None and cargo[need]):
                    calls.append(Call(t, price, spent + 1, port))
            for dest, duration in enumerate(lanes[port]):
                if not duration and dest != port:
                    continue
                arrival = t + (duration or 1)
                if arrival >= bell or spent + duration >= food:
                    continue
                key = (dest, spent + duration, carried)
                states[arrival][key] = min(price, states[arrival].get(key, 100))

    if not calls:
        return []
    fastest = min(calls, key=lambda x: (x.at, x.cost, x.food))
    cheapest = min(calls, key=lambda x: (x.cost, x.at, x.food))
    return [fastest, cheapest] if fastest != cheapest else [fastest]


def ledger(seed, path):
    return [list(map(int, row.split(","))) for row in run("trace", seed, path).stdout.splitlines()[1:]]


def check(seed, path):
    rows = ledger(seed, path)
    expected = search(seed, path, rows)
    if rows[-1][-1]:
        assert not expected and "voyage complete" in run("rescue", seed, path, status=2).stderr
        return 0
    text = run("rescue", seed, path).stdout
    plans = findall(r"([.ogwa0-6]+) +help \w+ at (\d+) +spend (\d+) food and (\d+) crowns", text)
    assert len(plans) == len(expected), (seed, path, text, expected)
    for (keys, end, meals, price), call in zip(plans, expected):
        last = ledger(seed, path + keys)[-1]
        assert keys.endswith("a") and keys.count("a") == 1
        assert last[2] == int(end) == call.at and last[4] == call.port
        assert rows[-1][6] - last[6] == int(meals) == call.food
        assert rows[-1][5] + 8 - last[5] == int(price) == call.cost
        assert last[-1] == 0
    return len(plans)


def main():
    seeds = [0, 1, 8, 17, 42, 91, 256, 3574, 65534, 65535]
    tests = [(seed, path) for seed in seeds for path in ["b", "r..."]]
    tests.extend((17, path) for path in ["b..1oooo", "bgw..1g", "bgw..1oo2l..", "bgw..1oo2l..a", "bgw..1oo2l..a3gg+4Gwl5a",
                                       "r..1od", "r..1od3gd", "r..1od3gdga5wd", "b..6161", "b" + "." * 25])
    total = sum(check(*pair) for pair in tests)
    print(f"Checked {len(tests)} distress searches and replayed {total} optimal responses")


if __name__ == "__main__":
    main()
