import csv
import subprocess
from dataclasses import dataclass, field
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory


def run(*words, stdin="", status=0):
    proc = subprocess.run(
        ["transfusion", "run", "--", *map(str, words)],
        input=stdin, text=True, capture_output=True, timeout=15,
    )
    assert proc.returncode == status, (words, proc.stdout, proc.stderr)
    return proc


def draw(seed, index):
    n = seed + 3671 * index
    return (16529 * (79 * n**2 + 473 * n + 27103) + 23) % 65537


def tide(watch):
    return (0, 1, 2, 3, 2, 1)[watch % 6]


@dataclass
class Circuit:
    seed: int
    watch: int = 0
    port: int = 0
    crowns: int = 18
    food: int = 8
    cargo: dict = field(default_factory=lambda: dict(o=0, g=0, w=0))
    lamps: int = 0
    visits: set = field(default_factory=lambda: {0})
    orders: str = ""
    rows: list = field(default_factory=list)
    hold: int = 4

    def record(self, command=""):
        self.orders += command
        self.rows.append([len(self.orders), ord(command) if command else 0,
                          self.watch, tide(self.watch), self.port, self.crowns,
                          self.food, *self.cargo.values(), self.lamps,
                          sum(2**p for p in self.visits), int(self.lamps == 7 and self.port == 0)])

    def trade(self, key):
        good = key.lower()
        i = "ogw".index(good)
        price = 5
        if self.port:
            market = (self.watch // 6) * 21 + 3 * self.port + i
            price = 2 if self.port == 2 * i + 1 else 7
            price += draw(self.seed, 400 + market) % 2
        if good == key:
            self.crowns -= price
            self.cargo[good] += 1
        else:
            self.crowns += price - 2
            self.cargo[good] -= 1
        assert min(self.cargo.values()) >= 0 and sum(self.cargo.values()) <= self.hold
        assert self.crowns >= 0
        self.record(key)

    def sail(self, dest):
        if not self.port or not dest:
            spit = dest or self.port
            if spit != 1 + draw(self.seed, 7) % 6:
                needed = 1 + draw(self.seed, 8 + spit) % 3
                while tide(self.watch) < needed:
                    self.watch += 1
                    self.record(".")
            duration = 1
        else:
            assert abs(self.port - dest) in (1, 5)
            duration = 2
        channel = (self.watch % 6) * 49 + 7 * self.port + dest
        duration += draw(self.seed, channel + 15) % 2
        if duration > self.food:
            self.crowns -= 4
            self.food += 6
            assert self.crowns >= 0
            self.record("+")
        self.food -= duration
        self.port = dest
        self.visits.add(dest)
        self.watch += duration
        self.record(str(dest))

    def light(self):
        for good in {2: "og", 4: "gw", 6: "wo"}[self.port]:
            assert self.cargo[good]
            self.cargo[good] -= 1
        self.lamps += {2: 1, 4: 2, 6: 4}[self.port]
        self.watch += 1
        self.crowns += 8
        self.record("l")

    def plan(self):
        self.record()
        for order in "g1oo2l3gg4Gwl5w6l0":
            if order.isdigit():
                self.sail(int(order))
            elif order == "l":
                self.light()
            else:
                self.trade(order)
        assert self.watch <= 32 and self.lamps == 7 and self.port == 0
        return self


def compare(seed):
    plan = Circuit(seed).plan()
    raw = run("trace", seed, plan.orders).stdout
    actual = [[int(cell) for cell in row] for row in list(csv.reader(StringIO(raw)))[1:]]
    assert len(actual) == len(plan.rows)
    for expected, seen in zip(plan.rows, actual):
        assert expected == seen, (seed, plan.orders, expected, seen)
    return len(actual)


def check_saves():
    with TemporaryDirectory() as folder:
        save = Path(folder) / "night watch.wick"
        commands = f"owg\n61x\nsail 6\nlight\nsave {save}\nquit\n"
        run_helm = run("helm", 17, stdin=commands)
        assert "Refused" in run_helm.stderr
        original = save.read_text()
        assert original.startswith("WICK1/17/owg6l/")
        run("save", save, 8, status=1)
        assert save.read_text() == original
        result = run("resume", save, stdin="1o+2l3g4wl.....0\nlog")
        assert "HOME SAFE" in result.stdout and "play 17 owg6l1o+2l3g4wl.....0" in result.stdout
        assert run("load", save, "1o+").stdout == run("play", 17, "owg6l1o+").stdout
        for bad in (original[:-1], original.replace("17", "18"), "x" * 550):
            save.write_text(bad)
            run("load", save, status=2)


def main():
    seeds = [0, 1, 17, 413, 65534, 65535, *range(87, 65535, 2053)]
    rows = sum(compare(seed) for seed in seeds)
    assert "ADRIFT." in run("play", 17, "6161").stdout
    assert "FOGBOUND." in run("play", 17, "." * 32).stdout
    for log in ["1", "ow6l3", "6161.", "🪔", "." * 33]:
        assert not run("trace", 17, log, status=2).stdout
    check_saves()
    notebook = run("resume", "examples/tarn.wick", stdin="outfit\nfield\ngo 3\nlog\nquit\n")
    assert "Drift net fitted" in notebook.stdout and "play 17 s..1od3" in notebook.stdout
    print(f"{len(seeds)} full circuits, {rows} ledger rows, two losses, rejected orders and save round trips passed")


if __name__ == "__main__":
    main()
