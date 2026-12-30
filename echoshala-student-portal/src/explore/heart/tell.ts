// How the heart talks. With a screen reader, everything goes to the screen reader, so two voices never meet.
import { useEffect, useEffectEvent } from 'react'
import { audio, say, speech } from '../../audio/index.ts'
import type { Chunk, CueName } from '../../audio/manager.ts'
import { E, type Diagram, type Text } from '../../content/types.ts'
import { tr } from '../../i18n/index.ts'
import { INTRO, JOURNEY, BODY, LUNGS, RELATION_LABELS, flowsInto, flowsOutOf, partById, relationsOf, type HeartPart, type Relation } from '../../shared.ts'
import { settingsStore } from '../../state/settings.ts'
import { known, nearby, openable, wayTo, type Point, type Stage } from './logic.ts'
import { W } from './words.ts'

/** Hindi sentences end with a danda. */
export const stops = (text: string) => (settingsStore.get().language === 'hi' ? text.replace(/([\u0900-\u097F])\.(?=\s|$)/g, '$1।') : text)
const reading = () => settingsStore.get().mode === 'reader'
const channel = () => (reading() ? 'feedback' : 'explain')
export const tell = (text: string) => say(channel(), stops(text))
/** Said because a finger moved. It never cuts off an instruction, and the next part replaces it. */
export const pass = (text: string) => audio.play({ channel: channel(), chunks: speech(stops(text)), passing: true })
/** Tells the student what to do. */
export const instruct = (text: string) => audio.play({ channel: 'feedback', chunks: speech(stops(text)), instruction: true })
export const againOr = (text: string) => (audio.hasInstruction() ? audio.repeatInstruction() : instruct(text))

export const CUE_NAMES = Object.keys(W.cues) as (keyof typeof W.cues)[]
const MIDDLE = { x: 0.5, y: 0.5 }
export const playCue = (name: CueName) => audio.play({ channel: 'explain', chunks: [{ cue: name, at: MIDDLE }] })
export const teachCues = (first = '') => audio.play({ channel: 'explain', chunks: [...speech(`${first} ${tr(W.soundsHow)}`), ...CUE_NAMES.flatMap((name): Chunk[] => [...speech(stops(`${tr(W.cues[name])}.`)), { cue: name, at: MIDDLE }])] })

/** The model's words for this lesson. A sentence the teacher changed is read as the teacher wrote it. */
export function lessonWords(d: Diagram) {
  const own = new Map(d.parts.map((p) => [p.shape!, p]))
  const pick = (id: string, field: 'position' | 'short'): Text => {
    const [part, mine] = [partById(id)!, own.get(id)?.[field === 'short' ? 'job' : 'position']]
    return mine === undefined || mine === part[field].en.replace(/[.।]$/, '') ? part[field] : E(mine)
  }
  const name = (id: string) => { const mine = own.get(id)?.name; return tr(mine && mine.mr !== mine.en ? { ...partById(id)!.name, mr: mine.mr } : partById(id)!.name) }
  const oxygen = (p: HeartPart) => (p.oxygen ? ` ${tr(W[p.oxygen])}` : '')
  const position = (id: string) => tr(pick(id, 'position'))
  const short = (id: string) => tr(pick(id, 'short'))
  const place = (id: string, stage: Stage) => (stage === 1 || stage === 2 ? '' : ` ${tr(partById(id)!.touch)}`)
  const names = (ids: string[]) => ids.map((x) => (x === 'body' ? tr(BODY.name) : x === 'lungs' ? tr(LUNGS.name) : name(x))).join(', ')
  return {
    name, position, short, names,
    intro: d.intro === INTRO.en ? tr(INTRO) : d.intro,
    brief: (id: string) => `${name(id)}. ${short(id)}.`,
    full: (id: string, stage: Stage) => { const p = partById(id)!; return `${name(id)}. ${position(id)}. ${short(id)}. ${tr(p.long)}${place(id, stage)}${oxygen(p)}${settingsStore.get().language === 'en' ? '' : ` ${tr(W.term, { x: p.name.en })}`} ${tr(W.letter, { x: p.letter })}` },
    /** Where it lies among its neighbours. Only once the student has met them all. */
    place,
    connections: (id: string, stage: Stage) => {
      const [from, to] = [nearby(id, 'from', stage), nearby(id, 'to', stage)]
      return [from.length ? `${tr(W.from)}: ${names(from)}.` : '', to.length ? `${tr(W.to)}: ${names(to)}.` : '', ...around(id, stage).map(([r, ids]) => `${tr(RELATION_LABELS[r])}: ${names(ids)}.`)].filter(Boolean).join(' ')
    },
    /** How two neighbours lie, said on moving from one to the other, unless the part's own words already mention it. */
    transition: (from: string | null, to: string) => { const r = relationsOf(to).find((x) => x.to === from); return r && !partById(to)!.touch.en.toLowerCase().includes(partById(from!)!.name.en.toLowerCase()) ? `${tr(RELATION_LABELS[r.relation])}: ${name(from!)}.` : '' },
    whole: (stage: Stage) => openable(stage).map((id) => `${name(id)}: ${position(id)}.`).join(' '),
  }
}
/** One step of the blood's journey. */
export const journeyStep = (i: number) => { const { text, more } = JOURNEY[i]; return `${tr(text)}${more ? ` ${tr(more)}` : ''}` }
export type LessonWords = ReturnType<typeof lessonWords>

/** Where a part lies next to others. What it is joined to is told by the flow, or here if no blood passes. */
export function around(id: string, stage: Stage): [Relation, string[]][] {
  const flow = [...flowsInto(id), ...flowsOutOf(id)]
  const groups = new Map<Relation, string[]>()
  for (const { relation, to } of relationsOf(id)) if (known(stage, to) && (relation !== 'connected to' || !flow.includes(to))) groups.set(relation, [...(groups.get(relation) ?? []), to])
  return [...groups]
}

export function directions(from: Point, to: Point): string {
  const { v, h, slight } = wayTo(from, to)
  const [first, second] = slight === 'v' ? [h, v] : v ? [v, h] : [h, null]
  const a = tr(W.way[first!])
  const text = second ? tr(slight ? W.moveSlight : W.moveBoth, { a, b: tr(W.way[second]) }) : tr(W.move, { a })
  return text
}

/** Only with a screen reader. Otherwise Escape selects. The bar at the bottom also hears Escape, and stops all sound. What leaving says comes after that. */
export function useEscape(active: boolean, leave: () => void) {
  const go = useEffectEvent(leave)
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setTimeout(go, 30) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active])
}
