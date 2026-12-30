// Writes the files made from the heart's data: the translations to review, and the two tactile pages.
// Run "npm run heart:files" after changing the heart's words or shapes. A test checks that they are up to date.
import { mkdirSync, writeFileSync } from 'node:fs'
import { BODY, HEART, HEART_QUESTIONS, INTRO, LUNGS, RELATION_LABELS, type Words } from '../../echoshala-teacher-portal/shared/heart.ts'
import { BEAT, JOURNEY, LAYERS } from '../../echoshala-teacher-portal/shared/heartLayers.ts'
import { tactileHeart, tactileKey } from '../../echoshala-teacher-portal/shared/heartTactile.ts'
import { W } from '../src/explore/heart/words.ts'

type Row = [where: string, words: Words]
const isWords = (x: object): x is Words => 'en' in x && 'mr' in x && 'hi' in x
/** Every text in a nested list, with the way to it. */
const flat = (x: object, at: string): Row[] => (isWords(x) ? [[at, x]] : Object.entries(x).flatMap(([k, v]) => flat(v, at ? `${at}.${k}` : k)))
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ')
const table = (title: string, rows: Row[]) => `## ${title}\n\n| Where | English | Marathi | Hindi | Correct? |\n|---|---|---|---|---|\n${rows.map(([where, w]) => `| ${cell(where)} | ${cell(w.en)} | ${cell(w.mr)} | ${cell(w.hi)} | |`).join('\n')}\n`

export const sections: [string, Row[]][] = [
  ['Names, places and explanations', [['introduction', INTRO], ...HEART.flatMap((p): Row[] => (['name', 'position', 'short', 'long', 'touch', 'label'] as const).map((k) => [`${p.letter} ${k}`, p[k]]))]],
  ['The four layers', [...LAYERS.flatMap((l): Row[] => [[`Layer ${l.level}: title`, l.title], [`Layer ${l.level}: introduction`, l.intro], [`Layer ${l.level}: example`, l.example]]), ['heartbeat', BEAT]]],
  ['The twelve steps of the blood', JOURNEY.flatMap((s, i): Row[] => [[`step ${i + 1}`, s.text], ...(s.more ? [[`step ${i + 1}, more`, s.more] as Row] : [])])],
  ['Where parts lie, the lungs and the body', [...flat(RELATION_LABELS, ''), ...flat({ lungs: LUNGS, body: BODY }, '')]],
  ['Questions', HEART_QUESTIONS.flatMap((q): Row[] => [[`${q.id}: question`, q.ask], ...q.options.flatMap((o, i): Row[] => ('part' in o ? [] : [[`${q.id}: option ${i + 1}`, o.text], [`${q.id}: why, ${i + 1}`, o.why]])), [`${q.id}: explanation`, q.explain]])],
  ['Buttons, instructions and sounds', flat(W, '')],
]
export const files: Record<string, string> = {
  'docs/HEART_TRANSLATIONS_REVIEW.md': `# Heart lesson: translations to review

Every new Marathi and Hindi text in the heart lesson. **No fluent speaker has checked them yet.** The reviewer should be a science teacher who speaks the language as a first language. They should check that each text is right, natural when heard aloud, and uses the terms of the state textbook.

This file is made from the app's own data. Write corrections in the last column. Then change \`shared/heart.ts\`, \`shared/heartLayers.ts\` and \`shared/heartWords.ts\` in the Teacher Portal or \`src/explore/heart/words.ts\` in the Student Portal, and run \`npm run heart:files\`.

A word in braces, such as {x}, is filled in by the app. Keep it.

${sections.map(([title, rows]) => table(title, rows)).join('\n')}`,
  '../echoshala-teacher-portal/docs/heart/heart-tactile.svg': tactileHeart(),
  '../echoshala-teacher-portal/docs/heart/heart-tactile-key.svg': tactileKey(),
}
if (import.meta.main) {
  mkdirSync('../echoshala-teacher-portal/docs/heart', { recursive: true })
  for (const [path, text] of Object.entries(files)) writeFileSync(path, text)
  console.log(`Wrote ${Object.keys(files).length} files, with ${sections.flatMap(([, r]) => r).length} texts to review.`)
}
