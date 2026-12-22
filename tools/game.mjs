import { readFileSync, writeFileSync } from "node:fs"
import { execFileSync } from "node:child_process"

const read = name => readFileSync("web/" + name, "utf8")
const directory = execFileSync("transfusion", ["run", "--", "guide", "--json"], { encoding: "utf8" })
const parts = {
    GAME_STYLE: read("game.css"),
    GAME_ICONS: read("icons.svg"),
    GAME_DIRECTORY: JSON.stringify(JSON.parse(directory)).replaceAll("<", "\\u003c"),
    GAME_BINARY: readFileSync("build/cartograph.wasm").toString("base64"),
    GAME_SCRIPTS: ["engine.js", "weather.js", "field.js", "year.js", "lesson.js", "panels.js", "replay.js", "audio.js", "game.js"].map(read).join("\n"),
}
const game = read("index.html").replace(/GAME_[A-Z]+/g, key => {
    if (!(key in parts)) throw Error("Missing " + key)
    return parts[key]
})
writeFileSync("build/cartograph.html", game)
console.log("build/cartograph.html")
