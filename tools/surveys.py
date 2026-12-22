from dataclasses import dataclass, field

from voyages import Circuit, draw, run


@dataclass
class Survey(Circuit):
    gear: set = field(default_factory=set)
    channels: set = field(default_factory=set)

    def start(self):
        self.record()
        self.record("s")

    def record(self, command=""):
        super().record(command)
        self.rows[-1][-1] = int(self.port == 0 and self.lamps == 7 and len(self.channels) == 3)

    def sound(self, fit):
        target = {1: 3, 3: 5, 5: 1}[self.port]
        link = frozenset((self.port, target))
        assert link not in self.channels
        self.channels.add(link)
        if fit:
            goods = {1: "o", 3: "g", 5: "w"}
            item = goods[self.port]
            self.trade(item)
            self.cargo[item] -= 1
            index = draw(self.seed, 640) % 6
            gear = ["RNI", "NIR", "IRN", "RIN", "NRI", "INR"][index][self.port // 2]
            self.gear.add(gear)
            if gear == "R":
                self.hold = 6
            if gear == "I":
                self.food = 14
            self.watch += 1
            self.record("d")
        else:
            self.watch += 2
            self.crowns += 6
            self.record("D")

    def sail(self, dest):
        if frozenset((dest, self.port)) in self.channels:
            assert self.food >= 2
            self.food -= 2
            self.watch += 2
            self.port = dest
            self.visits.add(dest)
            self.record(str(dest))
        else:
            super().sail(dest)

    def fish(self):
        assert "N" in self.gear and "I" in self.gear
        self.watch += 1
        self.food = min(14, self.food + 6)
        self.record("f")

    def follow(self, route):
        self.start()
        for key in route:
            if key.isdigit():
                self.sail(int(key))
            elif key in "dD":
                self.sound(key == "d")
            elif key == "l":
                self.light()
            elif key == "f":
                self.fish()
            else:
                self.trade(key)
        assert self.rows[-1][-1] == 1 and self.watch <= 32
        lines = run("trace", self.seed, self.orders).stdout.splitlines()[1:]
        actual = [list(map(int, row.split(","))) for row in lines]
        assert actual == self.rows, (self.seed, self.orders)
        return len(lines)


def main():
    ship = Survey(17)
    rows = ship.follow("1d3d5dwww6Wol1o3gg4lf02l0")
    assert ship.orders == "s..1od3gd5wdwww6Wol1o3gg4lf02l.0"
    assert ship.gear == set("RNI") and ship.hold == 6 and ship.food == 6
    route = "g1Doo2l3Dgg4Gwl5Dw6l0"
    seeds = [0, 17, 55, 65535]
    for seed in seeds:
        boat = Survey(seed)
        rows += boat.follow(route)
        assert not boat.gear and boat.hold == 4
    arrangements = [3, 8, 1, 0, 14, 4]
    for i, seed in enumerate(arrangements):
        assert draw(seed, 640) % 6 == i
        boat = Survey(seed)
        rows += boat.follow("g1doo2l3Dgg4Gwl5Dw6l0")
        assert boat.gear == {"RNI"[i % 3]}
    runs = len(seeds) + len(arrangements) + 1
    print(f"Survey gear, salvage, channels and trade agree across {runs} complete runs and {rows} ledger rows")


if __name__ == "__main__":
    main()
