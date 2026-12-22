import { writeFileSync } from "node:fs"
import { event, wave } from "./wave.mjs"

const [seed = "17", log = "ow6l", ...extra] = process.argv.slice(2)
if (!/^\d+$/.test(seed) || extra.length) throw Error("Use sound SEED LOG")
const clip = event(Number(seed), log)
const path = `build/event-${Number(seed)}-${clip.kind}.wav`
writeFileSync(path, wave(clip))
console.log(`${path}  ${clip.frames} mono samples at ${clip.rate} Hz`)
