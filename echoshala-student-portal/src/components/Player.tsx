import { BookOpen, Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2 } from 'lucide-react'
import { audio, say, speech, useAudio } from '../audio/index.ts'
import type { Chunk } from '../audio/manager.ts'
import { sentences } from '../audio/sentences.ts'
import { L, type LessonRef, type Section } from '../content/types.ts'
import { C, useT } from '../i18n/index.ts'
import { learn } from '../learning/record.ts'
import { changeSettings, RATES, useSettings } from '../state/settings.ts'
import { useGuideLayer } from '../voice/guide.ts'
import { Button } from './ui/Button.tsx'
import { Choices, Words } from './ui/bits.tsx'

const S = {
  part: L('Part {n} of {all}', 'भाग {n}, एकूण {all}', 'भाग {n}, कुल {all}'), play: L('Play the lesson', 'धडा सुरू करा', 'पाठ चलाओ'), replay: L('Repeat this part', 'हा भाग पुन्हा', 'यह भाग फिर से'), prev: L('Previous part', 'मागचा भाग', 'पिछला भाग'), next: L('Next part', 'पुढचा भाग', 'अगला भाग'),
  parts: L('Parts of this lesson', 'या धड्याचे भाग', 'इस पाठ के भाग'), level: L('How much detail?', 'किती सविस्तर?', 'कितना विस्तार?'), short: L('Short', 'थोडक्यात', 'संक्षेप'), detailed: L('Detailed', 'सविस्तर', 'विस्तार'),
  speed: L('Speed', 'वेग', 'गति'), story: L('Tell me with an example', 'उदाहरण देऊन सांगा', 'उदाहरण देकर बताओ'), term: L('The English word is:', 'इंग्रजी शब्द:', 'अंग्रेज़ी शब्द:'),
  end: L('That was the last part. You can explore next, or repeat any part.', 'हा शेवटचा भाग होता. आता शोधा किंवा कोणताही भाग पुन्हा ऐका.', 'यह आख़िरी भाग था। अब खोजो या कोई भी भाग फिर सुनो।'),
  a: [L('Play, pause and repeat the lesson.', 'धडा सुरू करा, थांबवा किंवा पुन्हा ऐका.', 'पाठ चलाओ, रोको या दोहराओ।'), L('Move to the next or previous part, or change the speed.', 'पुढचा किंवा मागचा भाग ऐका, किंवा वेग बदला.', 'अगले या पिछले भाग पर जाओ, या गति बदलो।'), L('Hear a village example.', 'गावाकडचे उदाहरण ऐका.', 'गाँव का उदाहरण सुनो।')],
}

/** Audio lesson: the recordings if there are any, else the device's voice, one sentence at a time. */
export function Player({ sections, lesson, index, onIndex }: { sections: Section[]; lesson: LessonRef; index: number; onIndex: (i: number) => void }) {
  const t = useT()
  const { lessonRate, detail, language } = useSettings()
  const state = useAudio()
  const at = Math.min(index, sections.length - 1)
  const s = sections[at]
  const keyOf = (i: number) => `lesson:${sections[i].id}`
  const mine = state.channel === 'lesson' && state.key === keyOf(at)
  const playing = mine && state.status === 'speaking'
  // Set aside while a control's name is spoken, or paused by the student.
  const paused = audio.heldKey() === keyOf(at) || (mine && state.status === 'paused')
  const body = t(s[detail])
  /** One piece of a section: its recording, or its sentences for the device's voice. */
  const piece = (x: Section, part: 'title' | 'short' | 'detailed' | 'example', text: string): Chunk[] => {
    const id = x.recordings[language]?.[part]
    return id ? [{ text, lang: language, recording: { topicId: lesson.topicId, id } }] : speech(text)
  }
  const chunks = (x: Section): Chunk[] => [...piece(x, 'title', `${t(x.title)}.`), ...piece(x, detail, t(x[detail])), ...(x.term ? [...speech(t(S.term)), { text: x.term, lang: 'en' as const }] : [])]

  /** Plays from one part to the end. The student has asked for this by pressing Play. */
  function play(i: number) {
    onIndex(i)
    learn.audio(lesson, sections[i].id)
    learn.used(lesson, 'audio')
    audio.play({ channel: 'lesson', key: keyOf(i), chunks: chunks(sections[i]), onDone: () => {
      learn.heard(lesson, sections[i].id)
      if (i + 1 < sections.length) play(i + 1)
      else say('feedback', t(S.end))
    } })
  }
  const move = (i: number) => { if (i >= 0 && i < sections.length) play(i) }
  const story = () => { learn.used(lesson, 'story'); audio.play({ channel: 'explain', chunks: piece(s, 'example', t(s.example)) }) }
  const toggle = () => (playing ? audio.pause() : paused ? audio.resume() : play(at))
  const rate = (r: number) => changeSettings({ lessonRate: r })
  useGuideLayer({ actions: S.a.map((a) => t(a)), commands: { start: () => play(at), next: () => move(at + 1), previous: () => move(at - 1), repeat: () => play(at), explain: story, shorter: () => changeSettings({ detail: 'short' }), longer: () => changeSettings({ detail: 'detailed' }) } })

  return (
    <div className="panel p-5 sm:p-7">
      <p className="font-medium text-muted">{t(S.part, { n: at + 1, all: sections.length })}</p>
      <h3 className="mt-1 text-2xl"><Words>{t(s.title)}</Words></h3>
      <p className="mt-3 text-lg">
        {sentences(body).map((x) => <span key={x} className={mine && state.caption.includes(x) ? 'rounded bg-mark text-heading' : ''}>{x} </span>)}
        {s.term && <span className="text-muted">{t(S.term)} <span lang="en" className="font-medium text-heading">{s.term}</span></span>}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <Button variant="primary" data-pause={playing || undefined} className="col-span-2 sm:min-w-48" onClick={toggle}>{playing ? <Pause aria-hidden className="size-5" /> : <Play aria-hidden className="size-5" />}{playing ? t(C.pause) : paused ? t(C.resume) : t(S.play)}</Button>
        <Button disabled={at === 0} onClick={() => move(at - 1)}><SkipBack aria-hidden className="size-5" />{t(S.prev)}</Button>
        <Button disabled={at === sections.length - 1} onClick={() => move(at + 1)}>{t(S.next)}<SkipForward aria-hidden className="size-5" /></Button>
        <Button onClick={() => play(at)}><RotateCcw aria-hidden className="size-5" />{t(S.replay)}</Button>
        <Button onClick={story}><BookOpen aria-hidden className="size-5" />{t(S.story)}</Button>
      </div>
      <p className="mt-4 rounded-xl bg-canvas p-4">{t(s.example)}</p>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Choices legend={t(S.level)} value={detail} options={[['short', t(S.short)], ['detailed', t(S.detailed)]]} onChange={(d) => changeSettings({ detail: d })} />
        <Choices legend={t(S.speed)} value={lessonRate} options={RATES.map((r) => [r, `${r}×`])} onChange={rate} />
      </div>
      <h4 className="mt-6 mb-2 font-medium">{t(S.parts)}</h4>
      <ol className="space-y-2">{sections.map((x, i) => <li key={x.id}><button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => play(i)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 text-left ${i === at ? 'border-link bg-sky font-medium text-heading' : 'border-line hover:bg-sky'}`}><Volume2 aria-hidden className="size-5 shrink-0" />{i + 1}. {t(x.title)}</button></li>)}</ol>
    </div>
  )
}
