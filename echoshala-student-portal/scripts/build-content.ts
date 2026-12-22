// Writes each approved lesson as small files under public/content. The app fetches
// them the way it will later fetch them from the shared server.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { approvedVersion, topics } from '../src/content/catalogue.ts'
import { lessons } from '../src/content/lessons.ts'

const root = new URL('../public/content/', import.meta.url)
rmSync(root, { recursive: true, force: true })
const sizes: Record<string, number> = {}
for (const topic of topics) {
  const lesson = lessons.find((l) => l.id === topic.id && l.version === approvedVersion(topic)!.version)
  if (!lesson) throw new Error(`No lesson text for the approved version of ${topic.id}`)
  const { sections, activity, questions } = lesson
  mkdirSync(new URL(`${topic.id}/`, root), { recursive: true })
  for (const [name, value] of Object.entries({ sections, activity, questions })) {
    const text = JSON.stringify({ version: lesson.version, value })
    sizes[topic.id] = (sizes[topic.id] ?? 0) + Buffer.byteLength(text)
    writeFileSync(new URL(`${topic.id}/${name}.json`, root), text)
  }
}
writeFileSync(new URL('sizes.json', root), JSON.stringify(sizes))
console.log(`Wrote ${topics.length} approved lessons`)
