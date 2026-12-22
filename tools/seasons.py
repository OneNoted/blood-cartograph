from dataclasses import dataclass, field
from itertools import permutations
from json import loads
from pathlib import Path
from re import findall

from relief import crossing, front, ledger
from voyages import Circuit, draw, run


@dataclass
class Season(Circuit):
    number: int = 0
    crew: str = ""
    channels: list = field(default_factory=list)
    safe: set = field(default_factory=set)
    gear: set = field(default_factory=set)
    parcel: int = 0
    crossings: int = 0

    @property
    def limit(self):
        return 26 if self.number == 3 else 32

    @property
    def pantry(self):
        return 10 + 2 * ("K" in self.crew) + 4 * ("I" in self.gear)

    def storm(self):
        storm = front(self.seed, self.watch) if self.number >= 3 else 0
        return 0 if storm in self.safe else storm

    def record(self, command=""):
        super().record(command)
        done = self.port == 0 and self.lamps == 7
        if self.number in [2, 4]:
            done &= len(self.channels) == 3
        if self.number >= 3:
            done &= bool(self.safe)
        self.rows[-1][-1] = 1 if done and self.watch <= self.limit else 2 if self.watch >= self.limit else 0

    def handle_case(self):
        workshops = [1, 3, 5]
        start = draw(self.seed, 841) % 3
        beacons = [4, 6, 2]
        stop = draw(self.seed, 842) % 3
        if not self.parcel:
            assert self.port == workshops[(start + self.number - 1) % 3]
            assert sum(self.cargo.values()) < self.hold
            self.hold -= 1
        else:
            assert self.parcel == 1
            assert self.port == beacons[(stop + [0, -1, -2, 1][self.number - 1]) % 3]
            self.crowns += 6
            self.hold += 1
        self.parcel += 1

    def move(self, command):
        assert self.rows[-1][-1] == 0
        if command in "ogwOGW":
            self.trade(command)
            return
        if command.isdigit():
            dest = int(command)
            length = crossing(self.seed, self.watch, self.port, dest, self.storm(), self.channels)
            assert 0 < length <= self.food
            self.food -= length
            self.watch += length
            self.port = dest
            self.visits.add(dest)
            self.crossings += 1
        elif command == ".":
            self.watch += 1
        elif command == "+":
            assert self.food < self.pantry and self.crowns >= 4
            self.crowns -= 4
            self.food = min(self.pantry, self.food + 6)
        elif command == "f":
            assert self.food < self.pantry
            self.watch += 1 if "N" in self.gear else 2
            self.food = min(self.pantry, self.food + (6 if "N" in self.gear else 4))
        elif command == "l":
            for good in {2: "og", 4: "gw", 6: "wo"}[self.port]:
                self.cargo[good] -= 1
            self.watch += "L" not in self.crew
            self.crowns += 8
            self.lamps += 2 ** (self.port // 2 - 1)
        elif command == "a":
            assert self.storm() == self.port != 0
            self.cargo["ogw"[draw(self.seed, 709 + self.port) % 3]] -= 1
            self.food -= 1
            self.safe.add(self.port)
            self.crowns += 8
        elif command == "p":
            self.handle_case()
        elif command in "dD":
            assert self.number in [2, 4]
            link = {self.port, {1: 3, 3: 5, 5: 1}[self.port]}
            assert link not in self.channels
            self.channels.append(link)
            if command == "D":
                self.watch += 2
                self.crowns += 6
            else:
                index = self.port // 2
                self.cargo["ogw"[index]] -= 1
                item = ["RNI", "NIR", "IRN", "RIN", "NRI", "INR"][draw(self.seed, 640) % 6][index]
                self.gear.add(item)
                if item == "I":
                    self.food = self.pantry
                if item == "R":
                    self.hold += 2
                self.watch += 1
        else:
            raise ValueError(command)
        assert min(self.food, *self.cargo.values()) >= 0
        self.record(command)

    def score(self):
        if self.rows[-1][-1] != 1:
            return 0
        return (100 + 10 * (self.limit - self.watch) + 2 * self.crowns + 5 * len(self.visits)
                + 20 * len(self.safe) + 25 * (self.parcel == 2))


def verify(seed, path, expected=1):
    actual = ledger(seed, path)
    report = loads(run("year", seed, path, "--json").stdout)
    scores = []
    previous = 0
    cases = 0
    staff = ""
    start = 1
    for i, (hire, orders) in enumerate(findall(r"([cCKLX])([^CKLX]*)", path)):
        fee = {"c": 0, "C": 6, "K": 8, "L": 11, "X": 0}[hire]
        assert previous >= fee
        initial = 18 + min(8, (previous - fee) // 2)
        if hire in "CKL":
            assert hire not in staff
            staff += hire
        boat = Season(seed, number=i + 1, crew=staff, crowns=initial, hold=6 if "C" in staff else 4,
                      food=12 if "K" in staff else 8)
        boat.record(hire)
        for key in orders:
            boat.move(key)
        leg = report["legs"][i]
        for offset, row in enumerate(boat.rows):
            row[0] += start - 1
            assert row == actual[start + offset], (path, i, offset, row, actual[start + offset])
        assert leg["start"] == start and leg["end"] == start + len(orders)
        start += len(orders) + 1
        assert leg["score"] == boat.score() and leg["crossings"] == boat.crossings
        assert leg["helped"] == len(boat.safe) and leg["watch"] == boat.watch
        scores.append(boat.score())
        previous = boat.crowns
        cases += (boat.parcel == 2) << i
    assert start == len(actual) and actual[-1][-1] == expected
    if expected == 1:
        assert len(scores) == 4 and all(scores)
    assert report["total"] == sum(scores) and report["banked"] == sum(scores[:-1])
    assert report["parts"] == cases and report["restored"] == (cases == 15 and len(scores) == 4 and scores[-1] > 0)
    return len(actual)


def main():
    summer = "g..1Doo2l3Dgg+4Gwl5Dw6l+0"
    autumn = "gw..1oo2l..a3gg+4Gwl5awo+6l0"
    winter = "..1od3gdga5wdwww6Wol1o3gg4lf.32l0"
    clock = Path("examples/clockmaker.wick").read_text().split("/")[2] + "0"
    count = verify(17, clock)
    count += verify(17, clock[:25] + "." * 32, expected=2)
    count += verify(17, clock[:-1], expected=0)
    hires = ["XXX", *permutations("CKLX", 3)]
    for staff in hires:
        log = "cowg6l1o+2l3g4wl.....0"
        for i, route in enumerate((summer, autumn, winter)):
            log += staff[i]
            log += route.replace("l", "l.") if "L" in staff[:i + 1] else route
        count += verify(17, log)
    print(f"Checked {len(hires) + 1} campaign finishes, a loss and an unfinished clock over {count} ledger rows")


if __name__ == "__main__":
    main()
