import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { audio, say, speech } from '../audio/index.ts'
import type { Chunk } from '../audio/manager.ts'
import { Button } from '../components/ui/Button.tsx'
import { Words } from '../components/ui/bits.tsx'
import { L, type Graph, type LessonRef } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { learn } from '../learning/record.ts'
import { useGuideLayer } from '../voice/guide.ts'
import { vibrate } from '../services/haptics.ts'
import { compareGraphs, pitch, type Comparison } from '../shared.ts'

const S = {
  about: L('About this graph', 'या आलेखाबद्दल', 'इस आलेख के बारे में'),
  axes: L('The horizontal axis is {x}, in {xu}, from {x0} to {x1}. The vertical axis is {y}, in {yu}, from {y0} to {y1}.', 'आडवा अक्ष {x} दाखवतो, {xu} मध्ये, {x0} ते {x1}. उभा अक्ष {y} दाखवतो, {yu} मध्ये, {y0} ते {y1}.', 'आड़ी अक्ष {x} दिखाती है, {xu} में, {x0} से {x1} तक। खड़ी अक्ष {y} दिखाती है, {yu} में, {y0} से {y1} तक।'),
  key: L('A higher note means a greater {y}. A steady note means {y} is not changing. This is the lowest value.', 'उंच सूर म्हणजे {y} जास्त. एकसारखा सूर म्हणजे {y} बदलत नाही. ही सर्वांत कमी किंमत.', 'ऊँचा सुर यानी {y} ज़्यादा। एक जैसा सुर यानी {y} नहीं बदल रही। यह सबसे कम मान है।'),
  top: L('And this is the highest.', 'आणि ही सर्वांत जास्त.', 'और यह सबसे ज़्यादा।'),
  learnKey: L('Learn what the notes mean', 'सुरांचा अर्थ ऐका', 'सुरों का अर्थ सुनो'), whole: L('Hear the whole graph', 'संपूर्ण आलेख ऐका', 'पूरा आलेख सुनो'), guided: L('Guide me through it', 'मला टप्प्याटप्प्याने सांगा', 'मुझे एक-एक करके बताओ'),
  pattern: L('What the shape means', 'आकाराचा अर्थ', 'आकार का अर्थ'),
  points: L('Go point by point', 'बिंदू बिंदू जा', 'बिंदु-बिंदु चलो'), next: L('Next point', 'पुढचा बिंदू', 'अगला बिंदु'), prev: L('Previous point', 'मागचा बिंदू', 'पिछला बिंदु'),
  point: L('Point {n} of {all}. {x}: {xv} {xu}. {y}: {yv} {yu}.', 'बिंदू {n}, एकूण {all}. {x}: {xv} {xu}. {y}: {yv} {yu}.', 'बिंदु {n}, कुल {all}। {x}: {xv} {xu}। {y}: {yv} {yu}।'),
  up: L('It went up by {d} since the last point.', 'मागच्या बिंदूपेक्षा {d} ने वाढले.', 'पिछले बिंदु से {d} बढ़ा।'), down: L('It went down by {d} since the last point.', 'मागच्या बिंदूपेक्षा {d} ने कमी झाले.', 'पिछले बिंदु से {d} घटा।'), flat: L('It did not change since the last point.', 'मागच्या बिंदूपासून बदल नाही.', 'पिछले बिंदु से कोई बदलाव नहीं।'),
  draw: L('Draw it, hear it', 'काढा आणि ऐका', 'बनाओ और सुनो'), drawIntro: L('Build the lesson’s graph from memory, or make your own. Choose a value for each point and hear its note. No drawing is needed.', 'धड्यातील आलेख आठवून तयार करा, किंवा स्वतःचा करा. प्रत्येक बिंदूसाठी किंमत निवडा आणि तिचा सूर ऐका. चित्र काढण्याची गरज नाही.', 'पाठ का आलेख याद से बनाओ, या अपना बनाओ। हर बिंदु के लिए मान चुनो और उसका सुर सुनो। चित्र बनाने की ज़रूरत नहीं।'),
  less: L('Less {y} at {xv} {xu}', '{xv} {xu}: {y} कमी करा', '{xv} {xu}: {y} घटाओ'), more: L('More {y} at {xv} {xu}', '{xv} {xu}: {y} वाढवा', '{xv} {xu}: {y} बढ़ाओ'), value: L('{y} at {xv} {xu}', '{xv} {xu} वर {y}', '{xv} {xu} पर {y}'),
  hearMine: L('Hear my graph', 'माझा आलेख ऐका', 'मेरा आलेख सुनो'), reset: L('Start again', 'पुन्हा सुरू करा', 'फिर से शुरू करो'),
  seg: { up: L('From {a} to {b} it rises.', '{a} ते {b} चढतो.', '{a} से {b} तक चढ़ता है।'), down: L('From {a} to {b} it falls.', '{a} ते {b} उतरतो.', '{a} से {b} तक उतरता है।'), flat: L('From {a} to {b} it stays flat.', '{a} ते {b} सपाट राहतो.', '{a} से {b} तक सपाट रहता है।') },
  compare: L('Compare with the lesson’s graph', 'धड्यातील आलेखाशी तुलना करा', 'पाठ के आलेख से तुलना करो'), match: L('Your graph matches the lesson’s graph. Well done!', 'तुमचा आलेख धड्यातील आलेखाशी जुळतो. छान!', 'तुम्हारा आलेख पाठ के आलेख से मिलता है। शाबाश!'),
  close: L('{n} percent of the points are right. Here is what to look at.', '{n} टक्के बिंदू बरोबर आहेत. याकडे लक्ष द्या.', '{n} प्रतिशत बिंदु सही हैं। इन पर ध्यान दो।'),
  trend: L('From {a} to {b}, the lesson’s graph {w}. Yours {m}.', '{a} ते {b}: धड्यातील आलेख {w}. तुमचा {m}.', '{a} से {b} तक पाठ का आलेख {w}। तुम्हारा {m}।'), moves: { up: L('rises', 'चढतो', 'चढ़ता है'), down: L('falls', 'उतरतो', 'उतरता है'), flat: L('stays flat', 'सपाट राहतो', 'सपाट रहता है') },
  steeper: L('From {a} to {b}, your line is steeper than the lesson’s.', '{a} ते {b}: तुमची रेषा धड्यापेक्षा जास्त चढी आहे.', '{a} से {b} तक तुम्हारी रेखा पाठ से ज़्यादा खड़ी है।'), gentler: L('From {a} to {b}, your line is less steep than the lesson’s.', '{a} ते {b}: तुमची रेषा धड्यापेक्षा कमी चढी आहे.', '{a} से {b} तक तुम्हारी रेखा पाठ से कम खड़ी है।'),
  high: L('At {xv} {xu}, your value is too high.', '{xv} {xu}: तुमची किंमत जास्त आहे.', '{xv} {xu} पर तुम्हारा मान ज़्यादा है।'), low: L('At {xv} {xu}, your value is too low.', '{xv} {xu}: तुमची किंमत कमी आहे.', '{xv} {xu} पर तुम्हारा मान कम है।'),
  a: [
    L('Learn what the notes mean, then hear the whole graph.', 'आधी सुरांचा अर्थ ऐका, मग संपूर्ण आलेख ऐका.', 'पहले सुरों का अर्थ सुनो, फिर पूरा आलेख सुनो।'),
    L('Move point by point with Next point and Previous point.', 'पुढचा बिंदू आणि मागचा बिंदू यांनी एकेक बिंदू ऐका.', 'अगला बिंदु और पिछला बिंदु से एक-एक बिंदु सुनो।'),
    L('Make your own graph in “Draw it, hear it”, then compare it.', '“काढा आणि ऐका” मध्ये स्वतःचा आलेख तयार करा, मग तुलना करा.', '“बनाओ और सुनो” में अपना आलेख बनाओ, फिर तुलना करो।'),
  ],
}
const W = 480, H = 280, P = { l: 46, r: 16, t: 16, b: 44 }

const glide = (values: number[], g: Graph): Chunk => ({ hz: values.map((v) => pitch(v, g.y, g.minHz, g.maxHz)), ms: 900 })
const tidy = (n: number) => Number(n.toPrecision(12))

function Plot({ graph: g, values, current }: { graph: Graph; values: number[]; current: number }) {
  const [first, last] = [g.points[0].x, g.points.at(-1)!.x]
  const x = (v: number) => P.l + ((v - first) / (last - first || 1)) * (W - P.l - P.r)
  const y = (v: number) => H - P.b - ((v - g.y.min) / (g.y.max - g.y.min)) * (H - P.t - P.b)
  const ticks = Array.from({ length: Math.round((g.y.max - g.y.min) / g.y.step) + 1 }, (_, i) => tidy(g.y.min + i * g.y.step))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="w-full max-w-xl">
      {ticks.map((v) => <g key={v}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="stroke-line" /><text x={P.l - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-[13px]">{v}</text></g>)}
      {g.points.map((p) => <text key={p.x} x={x(p.x)} y={H - P.b + 18} textAnchor="middle" className="fill-muted text-[13px]">{p.x}</text>)}
      <text x={(W + P.l) / 2} y={H - 4} textAnchor="middle" className="fill-ink text-[14px]">{g.x.label}{g.x.unit && ` (${g.x.unit})`}</text>
      <text transform={`translate(12 ${(H - P.b) / 2}) rotate(-90)`} textAnchor="middle" className="fill-ink text-[14px]">{g.y.label}{g.y.unit && ` (${g.y.unit})`}</text>
      <polyline points={g.points.map((p, i) => `${x(p.x)},${y(values[i])}`).join(' ')} fill="none" strokeWidth="3" strokeLinejoin="round" className="stroke-link" />
      {g.points.map((p, i) => <circle key={p.x} cx={x(p.x)} cy={y(values[i])} r={current === i ? 10 : 5.5} strokeWidth="3" className={current === i ? 'fill-cyan stroke-heading' : 'fill-link stroke-surface'} />)}
    </svg>
  )
}

export function GraphExplorer({ graph: g, lesson, onExplored }: { graph: Graph; lesson: LessonRef; onExplored: () => void }) {
  const t = useT()
  const values = g.points.map((p) => p.y)
  const [at, setAt] = useState(-1)
  const start = Math.max(0, g.y.min)
  const [mine, setMine] = useState(() => g.points.map(() => start))
  const [report, setReport] = useState<Comparison | null>(null)
  const names = { x: g.x.label, xu: g.x.unit, y: g.y.label, yu: g.y.unit }
  const axes = t(S.axes, { ...names, x0: g.points[0].x, x1: g.points.at(-1)!.x, y0: g.y.min, y1: g.y.max })
  const note = (v: number): Chunk => ({ hz: [pitch(v, g.y, g.minHz, g.maxHz)], ms: 700 })
  const play = (chunks: Chunk[], onDone?: () => void) => audio.play({ channel: 'explain', chunks, onDone })
  const heard = (how: 'whole' | 'guided' | 'point') => learn.graph(lesson, g.id, how)

  const pointText = (i: number, vs = values) => {
    const d = i ? tidy(vs[i] - vs[i - 1]) : null
    return `${t(S.point, { ...names, n: i + 1, all: vs.length, xv: g.points[i].x, yv: vs[i] })} ${d === null ? '' : d > 0 ? t(S.up, { d }) : d < 0 ? t(S.down, { d: -d }) : t(S.flat)}`
  }
  const key = () => play([...speech(t(S.key, names)), note(g.y.min), ...speech(t(S.top)), note(g.y.max)])
  const whole = () => { heard('whole'); play([glide(values, g), ...speech(g.pattern)], onExplored) }
  const guide = () => { heard('guided'); play([...speech(`${g.title}. ${axes}`), ...g.points.flatMap((_, i) => [...speech(pointText(i)), note(values[i])]), glide(values, g), ...speech(g.pattern)], onExplored) }
  const go = (i: number) => { const n = Math.max(0, Math.min(i, values.length - 1)); setAt(n); heard('point'); play([...speech(pointText(n)), note(values[n])]); if (n === values.length - 1) onExplored() }
  const change = (i: number, by: number) => {
    const v = Math.max(g.y.min, Math.min(g.y.max, tidy(mine[i] + by)))
    setMine(mine.map((m, j) => (j === i ? v : m)))
    setReport(null)
    play([...speech(`${v} ${names.yu}.`), note(v)])
  }
  const trend = mine.slice(1).map((v, i) => t(S.seg[v > mine[i] ? 'up' : v < mine[i] ? 'down' : 'flat'], { a: g.points[i].x, b: g.points[i + 1].x })).join(' ')
  const hearMine = () => play([glide(mine, g), ...speech(trend)])
  /** Shape first, and at most three hints at a time. They say where to look, not the answer. */
  const reportText = (c: Comparison) => c.matches ? t(S.match) : [t(S.close, { n: c.score }), ...c.differences.slice(0, 3).map((d) =>
    d.kind === 'trend' ? t(S.trend, { a: d.from, b: d.to, w: t(S.moves[d.wanted]), m: t(S.moves[d.drawn]) }) : d.kind === 'steepness' ? t(S[d.drawn], { a: d.from, b: d.to }) : t(d.drawn > d.wanted ? S.high : S.low, { xv: d.x, xu: names.xu }))].join(' ')
  const compare = () => {
    const c = compareGraphs(g.points, mine)
    setReport(c)
    learn.drew(lesson, g.id, mine)
    vibrate(c.matches ? 'done' : 'long')
    say('feedback', reportText(c))
  }
  useGuideLayer({ actions: S.a.map((a) => t(a)), commands: { next: () => go(at + 1), previous: () => go(at - 1), whole, start: guide, explain: () => say('explain', g.pattern) } })

  return (
    <div className="space-y-6">
      <div className="panel space-y-5 p-5 sm:p-6">
        <h3 className="text-xl"><Words>{g.title}</Words></h3>
        <Plot graph={g} values={values} current={at} />
        <div><h4 className="font-medium">{t(S.about)}</h4><p>{axes}</p></div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={key}><Volume2 aria-hidden className="size-5" />{t(S.learnKey)}</Button>
          <Button variant="primary" onClick={whole}><Volume2 aria-hidden className="size-5" />{t(S.whole)}</Button>
          <Button onClick={guide}><Volume2 aria-hidden className="size-5" />{t(S.guided)}</Button>
        </div>
        <div><h4 className="font-medium">{t(S.pattern)}</h4><p><Words>{g.pattern}</Words></p></div>
        <div>
          <h4 className="mb-2 font-medium">{t(S.points)}</h4>
          <div className="grid max-w-md grid-cols-2 gap-3">
            <Button disabled={at < 1} onClick={() => go(at - 1)}><ChevronLeft aria-hidden className="size-5" />{t(S.prev)}</Button>
            <Button disabled={at === values.length - 1} onClick={() => go(at + 1)}>{t(S.next)}<ChevronRight aria-hidden className="size-5" /></Button>
          </div>
          {at >= 0 && <p className="mt-3">{pointText(at)}</p>}
        </div>
      </div>
      <section aria-label={t(S.draw)} className="panel space-y-5 p-5 sm:p-6">
        <div><h3 className="text-xl">{t(S.draw)}</h3><p className="text-muted">{t(S.drawIntro)}</p></div>
        <div className="grid gap-6 lg:grid-cols-2">
          <ul className="space-y-3">
            {g.points.map((p, i) => {
              const v = { y: names.y, xv: p.x, xu: names.xu }
              return (
                <li key={p.x} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="w-32 font-medium">{p.x} {names.xu}</span>
                  <Button aria-label={t(S.less, v)} disabled={mine[i] <= g.y.min} onClick={() => change(i, -g.y.step)}><Minus aria-hidden className="size-5" /></Button>
                  <output aria-label={t(S.value, v)} className="min-w-10 text-center text-lg font-semibold">{mine[i]}</output>
                  <Button aria-label={t(S.more, v)} disabled={mine[i] >= g.y.max} onClick={() => change(i, g.y.step)}><Plus aria-hidden className="size-5" /></Button>
                </li>
              )
            })}
          </ul>
          <Plot graph={g} values={mine} current={-1} />
        </div>
        <p>{trend}</p>
        {report && <p className={`rounded-xl p-4 ${report.matches ? 'bg-good-soft' : 'bg-warn-soft'}`}>{reportText(report)}</p>}
        <div className="flex flex-wrap gap-3"><Button variant="primary" onClick={hearMine}><Volume2 aria-hidden className="size-5" />{t(S.hearMine)}</Button><Button onClick={compare}>{t(S.compare)}</Button><Button onClick={() => { setMine(mine.map(() => start)); setReport(null); say('feedback', t(S.reset)) }}><RotateCcw aria-hidden className="size-5" />{t(S.reset)}</Button></div>
      </section>
    </div>
  )
}
