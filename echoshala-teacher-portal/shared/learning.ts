// Suggests a learning status from recorded answers. The rules are plain numbers, shown
// to the teacher with each suggestion, and the teacher's own decision always counts first.
import type { z } from 'zod'
import type { LearningRules, LearningStatus, learningReasonSchema } from './portal.ts'

export const DEFAULT_RULES: LearningRules = { window: 10, minAnswers: 3, basicsBelow: 50, challengeFrom: 85, challengeAnswers: 5 }

/** `latest` holds right (true) and wrong answers on one topic, newest first. */
export function suggestStatus(latest: boolean[], openGap: string | null, rules: LearningRules): { suggested: LearningStatus | null; reason: z.infer<typeof learningReasonSchema> } {
  const counted = latest.slice(0, rules.window)
  const correct = counted.filter(Boolean).length
  const base = { correct, answers: counted.length, gap: openGap }
  const percent = counted.length ? (correct / counted.length) * 100 : 0
  if (openGap) return { suggested: 'Needs basics', reason: { ...base, rule: 'gap' } }
  if (counted.length < rules.minAnswers) return { suggested: null, reason: { ...base, rule: 'few' } }
  if (percent < rules.basicsBelow) return { suggested: 'Needs basics', reason: { ...base, rule: 'low' } }
  if (percent >= rules.challengeFrom && counted.length >= rules.challengeAnswers) return { suggested: 'Ready for challenge', reason: { ...base, rule: 'high' } }
  return { suggested: 'On track', reason: { ...base, rule: 'steady' } }
}
