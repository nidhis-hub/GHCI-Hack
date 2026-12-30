import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

test('every text box can be filled by voice', () => {
  const root = new URL('../src/', import.meta.url)
  let boxes = 0
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'))) {
    for (const line of readFileSync(new URL(file, root), 'utf8').split('\n')) {
      if (!/<(input|textarea)\b/.test(line) || /type="(radio|checkbox)"/.test(line)) continue
      boxes++
      assert.match(line, /<SpeakIt[^]*<(input|textarea)\b/, `${file}: ${line.trim().slice(0, 80)}`)
    }
  }
  assert.ok(boxes >= 4)
})
