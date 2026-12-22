import { writeFileSync } from "node:fs"
import { audioTrack, wave } from "./wave.mjs"

const music = process.argv[2] === "--music"
const [seed = "17", log = music ? "" : "ow6l", ...extra] = process.argv.slice(music ? 3 : 2)
if (!/^\d+$/.test(seed) || extra.length) throw Error("Use sound SEED LOG")
const clip = audioTrack(Number(seed), log, music)
const path = music ? `build/harbor-${Number(seed)}.wav` : `build/event-${Number(seed)}-${clip.kind}.wav`
writeFileSync(path, wave(clip))
console.log(`${path}  ${clip.frames} mono samples at ${clip.rate} Hz`)
