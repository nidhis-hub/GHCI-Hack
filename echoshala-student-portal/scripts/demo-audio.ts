// Makes the recordings of the Dashboard demo from its words, with the voices of a Mac. Run: npm run demo:audio
// To use a person's voice instead, replace the files in src/assets/demo and keep their names.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pronounce } from '../src/audio/pronounce.ts'
import { DEMO } from '../src/content/accessDemo.ts'

const RATE = 22050
// Macs have no Marathi voice, so the Hindi one reads Marathi.
const VOICES = { en: 'Aman (English (India))', hi: 'Lekha (Hindi (India))', mr: 'Lekha (Hindi (India))' }
const folder = mkdtempSync(join(tmpdir(), 'demo-'))
const samples = (wav: Buffer) => { let at = 12; while (wav.toString('latin1', at, at + 4) !== 'data') at += 8 + wav.readUInt32LE(at + 4); return wav.subarray(at + 8, at + 8 + wav.readUInt32LE(at + 4)) }
function header(bytes: number) {
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + bytes, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(bytes, 40)
  return h
}
for (const lang of ['en', 'hi', 'mr'] as const) for (const [step, text] of Object.entries(DEMO)) {
  const wav = join(folder, 'part.wav')
  execFileSync('say', ['-v', VOICES[lang], '-r', '165', '-o', wav, `--data-format=LEI16@${RATE}`, pronounce(text[lang])])
  const all = Buffer.concat([samples(readFileSync(wav)), Buffer.alloc(Math.round(RATE * 0.35) * 2)])
  writeFileSync(wav, Buffer.concat([header(all.length), all]))
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '32000', wav, new URL(`../src/assets/demo/${step}-${lang}.m4a`, import.meta.url).pathname])
  console.log(`${step}-${lang}: ${(all.length / 2 / RATE).toFixed(1)} s`)
}
rmSync(folder, { recursive: true })
