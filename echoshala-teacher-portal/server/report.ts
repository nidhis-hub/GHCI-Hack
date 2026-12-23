// The verification report: what was looked at, and what was found. It counts open flags,
// so it says what still needs a teacher, never that a lesson is scientifically right.
import { contentSchema, type MapVersion, type VerificationReport } from '../shared/echomap.ts'

type Checks = VerificationReport['checks']
const TRANSLATION = /\b(Marathi|Hindi)\b/

export function runChecks(v: MapVersion, aiStatus: VerificationReport['aiStatus']): Checks {
  const open = v.flags.filter((f) => !f.dismissed)
  const rules = open.filter((f) => f.origin === 'rule')
  const check = (key: Checks[number]['key'], count: number, needed = true): Checks[number] => ({ key, count: needed ? count : 0, result: !needed ? 'not needed' : count ? 'attention' : 'passed' })
  const inSection = (section: string) => rules.filter((f) => f.section === section && f.kind !== 'unsupported' && !TRANSLATION.test(f.message)).length
  const { content } = v
  return [
    check('schema', contentSchema.safeParse(content).success ? 0 : 1),
    check('sources', rules.filter((f) => f.kind === 'unsupported').length),
    check('missing', rules.filter((f) => f.kind === 'missing' && !TRANSLATION.test(f.message)).length),
    check('values', rules.filter((f) => f.message.startsWith('Not in the passage')).length),
    check('diagrams', inSection('diagrams'), content.diagrams.items.length > 0),
    check('equations', inSection('equations'), content.equations.items.length > 0),
    check('graphs', inSection('graphs'), content.graphs.items.length > 0),
    check('prerequisites', content.prerequisites.items.length ? 0 : 1),
    check('translations', rules.filter((f) => TRANSLATION.test(f.message)).length, v.languages.length > 1),
    check('mistakes', content.learning.mistakes.length ? 0 : 1),
    // Nobody but a person with the book can confirm the textbook and page.
    { key: 'reference', result: 'not checked', count: 0 },
    aiStatus === 'checked' ? check('ai', open.filter((f) => f.origin === 'ai').length) : { key: 'ai', result: 'not checked', count: 0 },
  ]
}
