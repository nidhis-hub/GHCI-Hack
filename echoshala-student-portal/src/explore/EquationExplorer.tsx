import { Minus, Plus, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { audio, say, speech } from '../audio/index.ts'
import { Button } from '../components/ui/Button.tsx'
import { L, type ChemicalEquation, type EquationSymbol, type Formula } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { balance, countFormula } from '../learning/chemistry.ts'
import { learn } from '../learning/record.ts'
import { speakMath } from '../learning/spokenMath.ts'
import { vibrate } from '../services/haptics.ts'
import { useSettings } from '../state/settings.ts'
import { useGuideLayer } from '../voice/guide.ts'

const S = {
  read: L('Read the equation', 'समीकरण वाचा', 'समीकरण पढ़ो'), detail: L('Explain it in detail', 'सविस्तर समजावा', 'विस्तार से समझाओ'),
  symbols: L('Each symbol', 'प्रत्येक चिन्ह', 'हर चिह्न'), hearSymbol: L('Hear about {x}', '{x} बद्दल ऐका', '{x} के बारे में सुनो'), unit: L('Unit: {x}', 'एकक: {x}', 'इकाई: {x}'),
  steps: L('Step by step', 'पायरी पायरीने', 'कदम-दर-कदम'), hearStep: L('Hear step {n}', 'पायरी {n} ऐका', 'कदम {n} सुनो'), order: L('Order of operations', 'क्रियांचा क्रम', 'क्रियाओं का क्रम'), example: L('Example', 'उदाहरण', 'उदाहरण'),
  tryIt: L('Try your own numbers', 'स्वतःचे आकडे वापरून पाहा', 'अपनी संख्याएँ आज़माओ'), force: L('Force in newtons', 'बल, न्यूटनमध्ये', 'बल, न्यूटन में'), area: L('Area in square metres', 'क्षेत्रफळ, चौरस मीटरमध्ये', 'क्षेत्रफल, वर्ग मीटर में'),
  result: L('{f} divided by {a} is {p}. The pressure is {p} pascals.', '{f} भागिले {a} म्हणजे {p}. दाब {p} पास्कल आहे.', '{f} भाग {a} यानी {p}। दाब {p} पास्कल है।'),
  less: L('Less: {x}', 'कमी: {x}', 'घटाओ: {x}'), more: L('More: {x}', 'जास्त: {x}', 'बढ़ाओ: {x}'),
  others: L('Hear other equations', 'इतर समीकरणे ऐका', 'दूसरे समीकरण सुनो'), othersIntro: L('Fractions, powers, roots, units and scientific notation, read by fixed rules.', 'अपूर्णांक, घात, मुळे, एकके आणि वैज्ञानिक पद्धत, ठरलेल्या नियमांनी वाचलेली.', 'भिन्न, घात, मूल, इकाई और वैज्ञानिक संकेतन, तय नियमों से पढ़े गए।'),
  reactants: L('Reactants, what you start with', 'अभिकारके, म्हणजे सुरुवातीचे पदार्थ', 'अभिकारक, यानी शुरू के पदार्थ'), products: L('Products, what you get', 'उत्पादिते, म्हणजे तयार होणारे पदार्थ', 'उत्पाद, यानी बनने वाले पदार्थ'),
  coeff: L('The big number in front counts molecules. The small number counts atoms inside one molecule. The arrow means gives.', 'पुढचा मोठा आकडा रेणू मोजतो. छोटा आकडा एका रेणूतील अणू मोजतो. बाण म्हणजे पासून मिळते.', 'आगे की बड़ी संख्या अणु गिनती है। छोटी संख्या एक अणु के परमाणु गिनती है। तीर का अर्थ है से बनता है।'),
  conserve: L('Atoms are kept', 'अणू कायम राहतात', 'परमाणु बने रहते हैं'),
  practise: L('Balance it yourself', 'स्वतः संतुलित करा', 'खुद संतुलित करो'), practiseIntro: L('Change the number in front of each formula until both sides match.', 'दोन्ही बाजू सारख्या होईपर्यंत प्रत्येक सूत्रापुढचा आकडा बदला.', 'दोनों ओर बराबर होने तक हर सूत्र के आगे की संख्या बदलो।'),
  check: L('Check the atoms', 'अणू तपासा', 'परमाणु जाँचो'), row: L('{el}: {l} on the left, {r} on the right.', '{el}: डावीकडे {l}, उजवीकडे {r}.', '{el}: बाईं ओर {l}, दाईं ओर {r}।'),
  yes: L('Balanced! Every kind of atom matches.', 'संतुलित झाले! प्रत्येक प्रकारचे अणू जुळतात.', 'संतुलित हो गया! हर तरह के परमाणु बराबर हैं।'), no: L('Not balanced yet.', 'अजून संतुलित नाही.', 'अभी संतुलित नहीं।'), simplest: L('It matches, but all the numbers can be divided by {n}. Smaller numbers are the usual way to write it.', 'जुळते, पण सर्व आकड्यांना {n} ने भाग जातो. लहान आकडे लिहिण्याची पद्धत आहे.', 'बराबर है, पर सब संख्याओं को {n} से भाग दे सकते हैं। छोटी संख्याएँ लिखने का चलन है।'),
  element: L('Atom', 'अणू', 'परमाणु'), left: L('Left', 'डावीकडे', 'बाईं ओर'), right: L('Right', 'उजवीकडे', 'दाईं ओर'), table: L('Atom count', 'अणूंची मोजणी', 'परमाणुओं की गिनती'),
  af: [L('Hear the equation, then each symbol and step.', 'समीकरण ऐका, मग प्रत्येक चिन्ह आणि पायरी ऐका.', 'समीकरण सुनो, फिर हर चिह्न और कदम सुनो।'), L('Try your own numbers and hear the answer.', 'स्वतःचे आकडे वापरा आणि उत्तर ऐका.', 'अपनी संख्याएँ डालो और उत्तर सुनो।')],
  ac: [L('Hear the equation and what each formula means.', 'समीकरण आणि प्रत्येक सूत्राचा अर्थ ऐका.', 'समीकरण और हर सूत्र का अर्थ सुनो।'), L('Change the numbers to balance the equation, then check the atoms.', 'आकडे बदलून समीकरण संतुलित करा, मग अणू तपासा.', 'संख्याएँ बदलकर समीकरण संतुलित करो, फिर परमाणु जाँचो।')],
}
const others = ['v = d / t', 'a^2 + b^2 = c^2', 'sqrt(49) = 7', '1/2 + 3/4', '3 × 10^8 m/s']

function Pretty({ children: s }: { children: string }) {
  return <>{s.split(/(\^-?\d+|(?<=[A-Za-z)])\d+)/).map((x, i) => (i % 2 ? x[0] === '^' ? <sup key={i}>{x.slice(1)}</sup> : <sub key={i}>{x}</sub> : x))}</>
}
const Speaker = () => <Volume2 aria-hidden className="size-5" />

function Stepper({ label, value, text, canLess, canMore, onLess, onMore }: { label: string; value: number; text?: boolean; canLess: boolean; canMore: boolean; onLess: () => void; onMore: () => void }) {
  const t = useT()
  return (
    <div>
      {text && <p className="mb-1 font-medium">{label}</p>}
      <div className="flex items-center gap-2">
        <Button aria-label={t(S.less, { x: label })} disabled={!canLess} className="px-3" onClick={onLess}><Minus aria-hidden className="size-5" /></Button>
        <output aria-label={label} className="min-w-10 text-center text-xl font-semibold">{value}</output>
        <Button aria-label={t(S.more, { x: label })} disabled={!canMore} className="px-3" onClick={onMore}><Plus aria-hidden className="size-5" /></Button>
      </div>
    </div>
  )
}
function Symbols({ symbols }: { symbols: EquationSymbol[] }) {
  const t = useT()
  const about = (s: EquationSymbol) => `${t(s.name)}: ${t(s.meaning)}.${s.unit ? ` ${t(S.unit, { x: t(s.unit) })}.` : ''}`
  return (
    <div>
      <h4 className="mb-2 font-medium">{t(S.symbols)}</h4>
      <ul className="space-y-3">
        {symbols.map((s) => (
          <li key={s.symbol} className="flex items-start gap-3 rounded-xl bg-canvas p-4 max-sm:flex-wrap">
            <span aria-hidden className="min-w-14 text-2xl font-semibold text-heading"><Pretty>{s.symbol}</Pretty></span>
            <p className="min-w-0 flex-1">{about(s)}</p>
            <Button aria-label={t(S.hearSymbol, { x: t(s.name) })} className="px-3" onClick={() => say('explain', about(s))}><Speaker /></Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const FORCES = [10, 20, 50, 100, 200, 400]
const AREAS = [1, 2, 4, 5, 10]
export function FormulaExplorer({ formula: f, lessonId, onExplored }: { formula: Formula; lessonId: string; onExplored: () => void }) {
  const t = useT()
  const { language } = useSettings()
  const [force, setForce] = useState(3)
  const [area, setArea] = useState(1)
  const result = (i: number, j: number) => t(S.result, { f: FORCES[i], a: AREAS[j], p: FORCES[i] / AREAS[j] })
  const speak = (text: string) => { learn.used('audio', lessonId); say('explain', text) }
  const read = () => speak(t(f.short))
  const detail = () => {
    learn.used('audio', lessonId)
    say('explain', [t(f.short), ...f.symbols.map((s) => `${t(s.name)}: ${t(s.meaning)}.`), ...f.steps.map((s) => t(s)), t(f.order), t(f.example)].join(' '), { onDone: onExplored })
  }
  const tryNumbers = (i: number, j: number) => { setForce(i); setArea(j); onExplored(); speak(result(i, j)) }
  useGuideLayer({ actions: S.af.map((a) => t(a)), commands: { explain: detail, longer: detail, shorter: read, start: read, whole: detail } })
  return (
    <div className="space-y-6">
      <div className="panel space-y-6 p-5 sm:p-6">
        <h3 className="text-xl">{t(f.title)}</h3>
        <p aria-label={t(f.short)} role="img" className="rounded-xl bg-sky py-6 text-center text-4xl font-semibold text-heading">{f.expression}</p>
        <div className="flex flex-wrap gap-3"><Button variant="primary" onClick={read}><Speaker />{t(S.read)}</Button><Button onClick={detail}><Speaker />{t(S.detail)}</Button></div>
        <Symbols symbols={f.symbols} />
        <div><h4 className="mb-2 font-medium">{t(S.steps)}</h4><ol className="space-y-2">{f.steps.map((s, i) => <li key={s.en} className="flex items-center gap-3"><Button aria-label={t(S.hearStep, { n: i + 1 })} className="px-3" onClick={() => speak(t(s))}><Speaker /></Button><span>{t(s)}</span></li>)}</ol></div>
        <div><h4 className="font-medium">{t(S.order)}</h4><p>{t(f.order)}</p></div>
        <div className="flex items-start gap-3"><div className="flex-1"><h4 className="font-medium">{t(S.example)}</h4><p>{t(f.example)}</p></div><Button aria-label={`${t(S.example)}`} className="px-3" onClick={() => speak(t(f.example))}><Speaker /></Button></div>
      </div>
      <section aria-label={t(S.tryIt)} className="panel space-y-4 p-5 sm:p-6">
        <h3 className="text-xl">{t(S.tryIt)}</h3>
        <div className="flex flex-wrap gap-8">
          <Stepper text label={t(S.force)} value={FORCES[force]} canLess={force > 0} canMore={force < FORCES.length - 1} onLess={() => tryNumbers(force - 1, area)} onMore={() => tryNumbers(force + 1, area)} />
          <Stepper text label={t(S.area)} value={AREAS[area]} canLess={area > 0} canMore={area < AREAS.length - 1} onLess={() => tryNumbers(force, area - 1)} onMore={() => tryNumbers(force, area + 1)} />
        </div>
        <p className="text-lg">{result(force, area)}</p>
      </section>
      <section aria-label={t(S.others)} className="panel space-y-3 p-5 sm:p-6">
        <h3 className="text-xl">{t(S.others)}</h3><p className="text-muted">{t(S.othersIntro)}</p>
        <ul className="space-y-2">{others.map((x) => { const spoken = speakMath(x, language); return <li key={x} className="flex items-center gap-4"><Button aria-label={spoken} className="px-3" onClick={() => speak(spoken)}><Speaker /></Button><span aria-hidden className="text-xl font-medium text-heading"><Pretty>{x.replace(/sqrt\((\d+)\)/, '√$1')}</Pretty></span><span className="text-muted">{spoken}</span></li> })}</ul>
      </section>
    </div>
  )
}

const divisor = (ns: number[]) => ns.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a })
export function ChemicalExplorer({ equation: e, lessonId, onExplored }: { equation: ChemicalEquation; lessonId: string; onExplored: () => void }) {
  const t = useT()
  const formulas = [...e.left, ...e.right]
  const [mine, setMine] = useState(() => formulas.map(() => 1))
  const nameOf = (formula: string) => t(e.symbols.find((s) => s.symbol === formula)!.name)
  // The names of single elements, for reading atom counts aloud.
  const elementName = (el: string) => { const s = e.symbols.find((x) => Object.keys(countFormula(x.symbol)).join() === el); return s ? t(s.name) : el }
  const { rows, balanced } = balance(e.left, e.right, mine)
  const counts = (r = rows) => r.map((x) => t(S.row, { el: elementName(x.element), l: x.left, r: x.right })).join(' ')
  const read = () => { learn.used('audio', lessonId); say('explain', t(e.short)) }
  const side = (from: number, to: number) => formulas.slice(from, to).map((f) => nameOf(f)).join(', ')
  const detail = () => { learn.used('audio', lessonId); say('explain', `${t(e.short)} ${t(S.reactants)}: ${side(0, e.left.length)}. ${t(S.products)}: ${side(e.left.length, formulas.length)}. ${t(S.coeff)} ${t(e.conservation)} ${counts(balance(e.left, e.right, e.coefficients).rows)}`, { onDone: onExplored }) }
  const check = () => {
    const by = divisor(mine)
    onExplored()
    if (balanced) vibrate('done')
    say('feedback', `${counts()} ${t(!balanced ? S.no : by > 1 ? S.simplest : S.yes, { n: by })}`)
  }
  const change = (i: number, by: number) => {
    const next = mine.map((m, j) => (j === i ? m + by : m))
    setMine(next)
    audio.play({ channel: 'explain', chunks: speech(`${next[i]} ${nameOf(formulas[i])}. ${counts(balance(e.left, e.right, next).rows)}`) })
  }
  useGuideLayer({ actions: S.ac.map((a) => t(a)), commands: { explain: detail, longer: detail, shorter: read, start: read, whole: detail } })
  const line = (numbers: (i: number) => React.ReactNode) => formulas.map((f, i) => <span key={f} className="flex flex-wrap items-center gap-3">{i > 0 && <span aria-hidden>{i === e.left.length ? '→' : '+'}</span>}{numbers(i)}<span aria-hidden><Pretty>{f}</Pretty></span></span>)
  return (
    <div className="space-y-6">
      <div className="panel space-y-6 p-5 sm:p-6">
        <h3 className="text-xl">{t(e.title)}</h3>
        <p role="img" aria-label={t(e.short)} className="flex flex-wrap items-center justify-center gap-3 rounded-xl bg-sky px-3 py-6 text-3xl font-semibold text-heading">{line((i) => <span>{e.coefficients[i]}</span>)}</p>
        <p>{t(e.short)}</p>
        <div className="flex flex-wrap gap-3"><Button variant="primary" onClick={read}><Speaker />{t(S.read)}</Button><Button onClick={detail}><Speaker />{t(S.detail)}</Button></div>
        <dl className="space-y-2"><div><dt className="font-medium">{t(S.reactants)}</dt><dd>{side(0, e.left.length)}</dd></div><div><dt className="font-medium">{t(S.products)}</dt><dd>{side(e.left.length, formulas.length)}</dd></div></dl>
        <Symbols symbols={e.symbols} />
        <p>{t(S.coeff)}</p>
        <div><h4 className="font-medium">{t(S.conserve)}</h4><p>{t(e.conservation)}</p></div>
      </div>
      <section aria-label={t(S.practise)} className="panel space-y-5 p-5 sm:p-6">
        <div><h3 className="text-xl">{t(S.practise)}</h3><p className="text-muted">{t(S.practiseIntro)}</p></div>
        <div className="flex flex-wrap items-center gap-4 text-2xl font-semibold text-heading">{line((i) => <Stepper label={nameOf(formulas[i])} value={mine[i]} canLess={mine[i] > 1} canMore={mine[i] < 9} onLess={() => change(i, -1)} onMore={() => change(i, 1)} />)}</div>
        <table className="w-full max-w-md table-fixed text-left"><caption className="mb-1 text-left font-medium">{t(S.table)}</caption>
          <thead><tr>{[S.element, S.left, S.right].map((h) => <th key={h.en} scope="col" className="border-b border-control px-2 py-2 font-medium">{t(h)}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.element} className={r.left === r.right ? 'text-good' : ''}><th scope="row" className="border-b border-line px-2 py-2 font-medium">{elementName(r.element)}</th><td className="border-b border-line px-2 py-2">{r.left}</td><td className="border-b border-line px-2 py-2">{r.right}</td></tr>)}</tbody>
        </table>
        <p className="font-medium">{t(balanced ? S.yes : S.no)}</p>
        <Button variant="primary" onClick={check}><Speaker />{t(S.check)}</Button>
      </section>
    </div>
  )
}
