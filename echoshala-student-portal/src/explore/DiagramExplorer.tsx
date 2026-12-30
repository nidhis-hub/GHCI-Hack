import { ChevronLeft, ChevronRight, Hand, LogOut, Volume2 } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import { audio, say, speech } from '../audio/index.ts'
import { Quiz } from '../components/Quiz.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Choices, Words } from '../components/ui/bits.tsx'
import { E, L, type Diagram, type DiagramPart, type LessonRef, type Question } from '../content/types.ts'
import { C, useT } from '../i18n/index.ts'
import { learn } from '../learning/record.ts'
import { vibrate } from '../services/haptics.ts'
import { useSettings } from '../state/settings.ts'
import { useGuideLayer } from '../voice/guide.ts'
import { claimed, onPhone, scrolling } from '../voice/navigate.ts'
import { Art } from './art.tsx'

const S = {
  how: L('How do you want to explore?', 'कसे शोधायचे आहे?', 'कैसे खोजना है?'), guided: L('Guide me', 'मला मार्गदर्शन करा', 'मुझे रास्ता दिखाओ'), free: L('On my own', 'मी स्वतः', 'मैं खुद'),
  intro: L('Hear the introduction', 'ओळख ऐका', 'परिचय सुनो'), whole: L('Describe the whole diagram', 'संपूर्ण आकृतीचे वर्णन करा', 'पूरे चित्र का वर्णन करो'),
  parts: L('Parts', 'भाग', 'भाग'), next: L('Next part', 'पुढचा भाग', 'अगला भाग'), prev: L('Previous part', 'मागचा भाग', 'पिछला भाग'),
  short: L('Short explanation', 'थोडक्यात', 'संक्षेप में'), long: L('Longer explanation', 'सविस्तर', 'विस्तार से'),
  part: L('Part {n} of {all}: {name}. Place: {pos}. What it does: {job}.', 'भाग {n}, एकूण {all}: {name}. जागा: {pos}. काम: {job}.', 'भाग {n}, कुल {all}: {name}। जगह: {pos}। काम: {job}।'),
  tip: L('Press Longer explanation, or Next part.', 'सविस्तर किंवा पुढचा भाग दाबा.', 'विस्तार से या अगला भाग दबाओ।'),
  links: L('How the parts work together', 'भाग एकत्र कसे काम करतात', 'भाग मिलकर कैसे काम करते हैं'),
  end: L('You have met every part. Now try the activity below.', 'सर्व भाग झाले. आता खालील कृती करून पाहा.', 'सब भाग हो गए। अब नीचे की गतिविधि करके देखो।'),
  touch: L('Explore with your finger', 'बोटाने शोधा', 'उँगली से खोजो'), leave: L('Leave finger exploring', 'बोटाने शोधणे बंद करा', 'उँगली से खोजना बंद करो'),
  touchHow: L('Finger exploring is on. Move one finger slowly over the picture to hear each part. Tap twice quickly to hear more.', 'बोटाने शोधणे सुरू आहे. चित्रावर एक बोट हळू फिरवा आणि प्रत्येक भाग ऐका. अधिक ऐकण्यासाठी पटकन दोनदा टॅप करा.', 'उँगली से खोजना चालू है। चित्र पर एक उँगली धीरे घुमाओ और हर भाग सुनो। ज़्यादा सुनने के लिए जल्दी से दो बार टैप करो।'),
  touchAlways: L('Move one finger slowly over the picture to hear each part. Tap twice quickly to hear more.', 'चित्रावर एक बोट हळू फिरवा आणि प्रत्येक भाग ऐका. अधिक ऐकण्यासाठी पटकन दोनदा टॅप करा.', 'चित्र पर एक उँगली धीरे घुमाओ और हर भाग सुनो। ज़्यादा सुनने के लिए जल्दी से दो बार टैप करो।'),
  touchReader: L('TalkBack and VoiceOver use your touches themselves, so finger exploring may not work while they are on. EchoShala never turns them off. The Next part and Previous part buttons give you everything.', 'टॉकबॅक आणि व्हॉइसओव्हर तुमचे स्पर्श स्वतः वापरतात, म्हणून ते सुरू असताना बोटाने शोधणे चालणार नाही. इकोशाला ते कधीही बंद करत नाही. पुढचा भाग आणि मागचा भाग या बटणांनी सर्व काही मिळते.', 'टॉकबैक और वॉइसओवर तुम्हारे स्पर्श खुद इस्तेमाल करते हैं, इसलिए उनके चालू रहते उँगली से खोजना शायद न चले। इकोशाला उन्हें कभी बंद नहीं करता। अगला भाग और पिछला भाग बटनों से सब कुछ मिलता है।'),
  activity: L('Activity: which part is it?', 'कृती: हा कोणता भाग?', 'गतिविधि: यह कौन सा भाग है?'), begin: L('Start the activity', 'कृती सुरू करा', 'गतिविधि शुरू करो'),
  ask: L('Which part does this? {job}.', 'हे कोणता भाग करतो? {job}.', 'यह कौन सा भाग करता है? {job}।'),
  ended: L('Activity complete. Well explored!', 'कृती पूर्ण झाली. छान शोधलेत!', 'गतिविधि पूरी हुई। बहुत अच्छा खोजा!'),
  a: [
    L('Press Next part to meet the parts one by one.', 'एकेक भाग ऐकण्यासाठी पुढचा भाग दाबा.', 'एक-एक भाग सुनने के लिए अगला भाग दबाओ।'),
    L('Say or press: Explain, Shorter, Longer, or Describe the whole diagram.', 'बोला किंवा दाबा: समजावून सांग, थोडक्यात, सविस्तर किंवा संपूर्ण आकृतीचे वर्णन.', 'बोलो या दबाओ: समझाओ, संक्षेप, विस्तार या पूरा वर्णन।'),
    L('Start the activity to check what you found.', 'काय सापडले ते तपासण्यासाठी कृती सुरू करा.', 'क्या मिला, यह जाँचने के लिए गतिविधि शुरू करो।'),
  ],
}

/** Questions made from the diagram's own data, so they always match it. */
const questionsFrom = (d: Diagram, lesson: LessonRef): (Question & { choices: string[] })[] => {
 const parts = d.parts.filter((p) => p.main)
 return parts.filter((p) => p.job && parts.every((x) => x === p || x.job !== p.job)).map((p) => {
  const i = parts.indexOf(p)
  const options = [p, ...[1, 2].map((n) => parts[(i + n) % parts.length])].slice(0, parts.length)
  const answer = i % options.length
  const [first] = options.splice(0, 1)
  options.splice(answer, 0, first)
  const ask = (l: 'en' | 'mr' | 'hi') => S.ask[l].replace('{job}', p.job)
  return { id: p.id, conceptId: '', ...lesson, question: L(ask('en'), ask('mr'), ask('hi')), options: options.map((o) => o.name), choices: options.map((o) => o.id), answer, explain: E(`${p.name.en}: ${p.job}.`) }
 })
}
const metAll = (d: Diagram, met: string[]) => d.parts.every((p) => !p.main || met.includes(p.id))

export function DiagramExplorer({ diagram: d, lesson, onExplored }: { diagram: Diagram; lesson: LessonRef; onExplored: () => void }) {
  const t = useT()
  const { mode } = useSettings()
  const [guided, setGuided] = useState(true)
  const [at, setAt] = useState(-1)
  const [met, setMet] = useState<string[]>([])
  const [finger, setFinger] = useState(false)
  const [quiz, setQuiz] = useState<number | null>(null)
  // In "Speak everything" a finger always explores, so there is nothing to turn on.
  const always = mode === 'voice'
  const takes = (e: PointerEvent) => (finger || (always && e.pointerType !== 'mouse')) && (e.pointerType === 'mouse' || (e.isPrimary && !scrolling() && !claimed()))
  const under = useRef<string | null>(null)
  const lastTap = useRef(0)
  const part: DiagramPart | undefined = d.parts[at]

  const questions = questionsFrom(d, { topicId: lesson.topicId, version: lesson.version })
  const whole = () => say('explain', `${d.intro} ${d.parts.map((p) => `${t(p.name)}, ${p.position}.`).join(' ')} ${d.links.join(' ')}`)
  const again = (p: DiagramPart) => learn.part(lesson, d.id, p.id, 'replayed')
  const longer = (p = part) => { if (p) again(p); say('explain', p ? `${t(p.name)}. ${p.job}. ${p.links.join(' ')}` : d.intro) }
  const shorter = (p = part) => { if (p) again(p); say('explain', p ? `${t(p.name)}. ${p.job}.` : d.intro) }
  function meet(i: number) {
    const p = d.parts[i]
    setAt(i)
    vibrate(p.vibration)
    learn.part(lesson, d.id, p.id, met.includes(p.id) ? 'revisited' : 'selected')
    const all = [...new Set([...met, p.id])]
    setMet(all)
    if (metAll(d, all)) onExplored()
    const basic = t(S.part, { n: i + 1, all: d.parts.length, name: t(p.name), pos: p.position, job: p.job })
    say('explain', guided ? `${basic} ${p.links.join(' ')} ${t(S.tip)}` : basic)
  }
  function next() {
    if (at + 1 < d.parts.length) return meet(at + 1)
    say('explain', `${d.links.join(' ')} ${questions.length ? t(S.end) : ''}`)
  }
  const previous = () => meet(Math.max(0, at - 1))
  const setFingerMode = (on: boolean) => {
    setFinger(on)
    under.current = null
    if (on) say('feedback', `${t(S.touchHow)}${mode === 'reader' ? ` ${t(S.touchReader)}` : ''}`)
    else audio.stop()
  }
  function move(e: PointerEvent) {
    if (!takes(e)) return
    const id = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-part]')?.getAttribute('data-part') ?? null
    if (id === under.current) return
    under.current = id
    const i = d.parts.findIndex((p) => p.id === id)
    if (i < 0) return
    setAt(i)
    vibrate(d.parts[i].vibration)
    audio.play({ channel: 'explain', chunks: speech(`${t(d.parts[i].name)}.`) })
  }
  function down(e: PointerEvent) {
    if (!takes(e)) return
    move(e)
    const now = Date.now()
    const p = d.parts.find((x) => x.id === under.current)
    if (now - lastTap.current < 400 && p) { longer(p); const all = [...new Set([...met, p.id])]; setMet(all); if (metAll(d, all)) onExplored() }
    lastTap.current = now
  }
  useGuideLayer({ actions: S.a.map((a) => t(a)), commands: quiz !== null ? {} : { start: () => (at < 0 ? say('explain', d.intro) : meet(0)), next, previous, explain: longer, longer, shorter, whole, exit: () => { setAt(-1); setFingerMode(false) } } })

  return (
    <div className="space-y-6">
      <div className="panel grid gap-6 p-5 sm:p-6 lg:grid-cols-2">
        <div>
          {/* Taps on the picture are a shortcut. The buttons do the same and more. */}
          <div data-direct data-pad-on={finger || always ? '' : undefined} onPointerDown={down} onPointerMove={move} onPointerLeave={() => { under.current = null }}
            onClick={finger ? undefined : (e) => { const id = (e.target as Element).closest('[data-part]')?.getAttribute('data-part'); const i = d.parts.findIndex((p) => p.id === id); if (i >= 0) meet(i) }}
            className={`rounded-2xl bg-canvas p-3 ${finger ? 'touch-none outline-4 outline-cyan' : ''}`}>
            <Art art={d.art} parts={d.parts} current={part?.id ?? null} />
          </div>
          {!(always && onPhone) && <Button className="mt-3 w-full" aria-pressed={finger} onClick={() => setFingerMode(!finger)}><Hand aria-hidden className="size-5" />{t(finger ? S.leave : S.touch)}</Button>}
          {always && onPhone && <p className="mt-2 text-sm text-muted">{t(S.touchAlways)}</p>}
          {(finger || mode === 'reader') && <p className="mt-2 text-sm text-muted">{finger ? t(S.touchHow) : ''} {mode === 'reader' ? t(S.touchReader) : ''}</p>}
        </div>
        <div className="space-y-5">
          <h3 className="text-xl"><Words>{d.title}</Words></h3>
          <Choices legend={t(S.how)} value={guided ? 'guided' : 'free'} options={[['guided', t(S.guided)], ['free', t(S.free)]]} onChange={(v) => setGuided(v === 'guided')} />
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => say('explain', d.intro)}><Volume2 aria-hidden className="size-5" />{t(S.intro)}</Button>
            <Button onClick={whole}><Volume2 aria-hidden className="size-5" />{t(S.whole)}</Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button disabled={at < 1} onClick={previous}><ChevronLeft aria-hidden className="size-5" />{t(S.prev)}</Button>
            <Button variant="primary" onClick={next}>{t(S.next)}<ChevronRight aria-hidden className="size-5" /></Button>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            {part ? (
              <>
                <h4 className="text-lg font-semibold text-heading">{t(part.name)}</h4>
                <p className="text-muted"><Words>{part.position}</Words></p>
                <p className="mt-2"><Words>{`${part.job}. ${part.links.join(' ')}`}</Words></p>
                <div className="mt-3 flex flex-wrap gap-3"><Button onClick={() => shorter()}>{t(S.short)}</Button><Button onClick={() => longer()}>{t(S.long)}</Button></div>
              </>
            ) : <p><Words>{d.intro}</Words></p>}
          </div>
          <div>
            <h4 className="mb-2 font-medium">{t(S.parts)}</h4>
            <ul className="flex flex-wrap gap-2">{d.parts.map((p, i) => <li key={p.id}><Button aria-pressed={at === i} className={at === i ? 'border-link bg-sky' : ''} onClick={() => meet(i)}>{t(p.name)}</Button></li>)}</ul>
          </div>
          {d.links.length > 0 && <div><h4 className="mb-1 font-medium">{t(S.links)}</h4><ul className="list-disc space-y-1 pl-5">{d.links.map((l) => <li key={l}><Words>{l}</Words></li>)}</ul></div>}
          {at >= 0 && <Button variant="quiet" onClick={() => { setAt(-1); audio.stop() }}><LogOut aria-hidden className="size-5" />{t(C.stop)}</Button>}
        </div>
      </div>
      {questions.length > 0 && d.parts.length > 1 && <section>
        <h3 className="mb-3 text-xl">{t(S.activity)}</h3>
        {quiz === null ? <Button variant="primary" onClick={() => setQuiz(0)}>{t(S.begin)}</Button>
          : <Quiz questions={questions} context="activity" onAnswer={(q, _, choice) => learn.partAnswer(lesson, d.id, q.id, questions.find((x) => x.id === q.id)!.choices[choice])} index={quiz} onIndex={setQuiz} onFinish={() => { setQuiz(null); vibrate('done'); say('feedback', t(S.ended)) }} />}
      </section>}
    </div>
  )
}
