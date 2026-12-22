import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

export async function checkCampaign({ click, key, button, direct, order, evaluate, agree, fit, widths, size, capture, navigate, seek, upload }) {
    const home = readFileSync("examples/clockmaker.wick", "utf8").split("/")[2] + "0"
    const launch = async id => {
        await button("choose")
        await click("#charter-" + id)
        await click("#new-chart [type=submit]")
    }
    const modalFits = async () => {
        for (const [w, h] of widths) {
            await size(w, h)
            const clipped = await evaluate(`(() => {
                const controls = [...dialog.querySelectorAll("button")]
                return dialog.scrollWidth > dialog.clientWidth + 1 ||
                    controls.some(b => b.scrollWidth > b.clientWidth + 2)
            })()`)
            assert.equal(clipped, false, "Clipped dialog at " + w)
        }
        await size(1280, 720)
    }
    await launch(4)
    await agree("c")
    assert.equal(await evaluate("state.year.season"), 1)
    await key("u")
    await agree("c")
    for (const [w, h] of widths) {
        await size(w, h)
        const gap = await evaluate(`(() => {
            const book = document.querySelector(".year-open").getBoundingClientRect()
            const label = document.querySelector(".port[data-port='5'] span").getBoundingClientRect()
            return label.left - book.right
        })()`)
        assert(gap > 0, "Yearbook covers Thimble on width " + w)
    }
    await size(1280, 720)
    await key("y")
    await modalFits()
    assert.match(await evaluate("dialog.textContent"), /Brass hands/)
    await capture("yearbook")
    await click("#details [data-port='1']")
    assert.equal(await evaluate("target"), 1)
    await key("Escape")
    for (let i = 1; i < home.length; i++) {
        const move = home[i]
        if (/[0-6]/.test(move)) await direct(Number(move))
        else if ("CKL".includes(move)) {
            await button("hire")
            if (move === "C") {
                assert.match(await evaluate("dialog.textContent"), /23 crowns/)
                await modalFits()
                await capture("crew")
                await click("[data-hire=X]")
                await agree(home.slice(0, i) + "X")
                assert.equal(await evaluate("state.crowns"), 26)
                await key("u")
                await agree(home.slice(0, i))
                await button("hire")
            }
            await click("[data-hire=" + move + "]")
            assert.equal(await evaluate("state.watch"), 0)
        } else if (move === "p" && i % 2) await order("p")
        else await key(move)
        await agree(home.slice(0, i + 1))
        if ([7, 24, 35, 85, 98, 114, 124].includes(i + 1)) {
            for (const [w, h] of widths) await fit(w, h)
            await size(1280, 720)
        }
        if (i === 24) {
            assert.equal(await evaluate("state.hold"), 6)
            for (let wait = 0; wait < 32; wait++) await key(".")
            await button("confirm")
            assert.equal(await evaluate("state.year.total"), 289)
            await button("again")
            await agree(home.slice(0, 25))
            await navigate()
            await agree(home.slice(0, 25))
        }
        if (i === 52) assert.equal(await evaluate("state.food"), 12)
        if (i === 85) assert.equal(await evaluate("state.year.lighting"), 0)
    }
    assert.equal(await evaluate("state.result"), 1)
    assert.equal(await evaluate("state.year.total"), 1149)
    assert.equal(await evaluate("state.year.restored"), 1)
    assert.match(await evaluate("el('ledger').textContent"), /Clockmaker/)
    await capture("clockmaker")
    await size(390, 844)
    await capture("clockmaker-pocket")
    await key("y")
    assert.equal(await evaluate("document.querySelectorAll('.year-entry').length"), 4)
    assert.equal(await evaluate("document.querySelectorAll('.clock-shelf .fitted').length"), 4)
    await modalFits()
    await click("#details [data-jump='86']")
    assert.equal(await evaluate("playback.step.year.season"), 4)
    await button("prev")
    assert.equal(await evaluate("playback.step.year.season"), 3)
    await seek(24)
    assert.equal(await evaluate("playback.step.year.total"), 289)
    await seek(124)
    assert.equal(await evaluate("playback.step.year.total"), 1149)
    await key("Escape")
    await agree(home)
    await button("again")
    await agree(home.slice(0, 86))
    await button("book")
    await button("previous")
    await agree(home)
    await button("book")
    await upload(resolve("examples/clockmaker.wick"))
    await agree(home.slice(0, -1))
    await direct(0)
    await agree(home)
    await launch(0)
    await agree("")
    console.log("Four seasons won via 124 orders, with freight, all hires, a retry, replay and save handoffs.")
}
