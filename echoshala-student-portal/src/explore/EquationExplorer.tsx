import { Minus, Plus, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { audio, say, speech } from '../audio/index.ts'
import { Button } from '../components/ui/Button.tsx'
import { Words } from '../components/ui/bits.tsx'
import { L, type ChemicalEquation, type EquationSymbol, type Formula, type LessonRef } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { balance, countFormula } from '../learning/chemistry.ts'
import { learn } from '../learning/record.ts'
import { vibrate } from '../services/haptics.ts'
import { useGuideLayer } from '../voice/guide.ts'

const S = {
  read: L('Read the equation', 'समीकरण वाचा', 'समीकरण पढ़ो'), detail: L('Explain it in detail', 'सविस्तर समजावा', 'विस्तार से समझाओ'),
  symbols: L('Each symbol', 'प्रत्येक चिन्ह', 'हर चिह्न'), hearSymbol: L('Hear about {x}', '{x} बद्दल ऐका', '{x} के बारे में सुनो'), unit: L('Unit: {x}', 'एकक: {x}', 'इकाई: {x}'),
  order: L('Order of operations', 'क्रियांचा क्रम', 'क्रियाओं का क्रम'), example: L('Example', 'उदाहरण', 'उदाहरण'),
  tryIt: L('Try your own numbers', 'स्वतःचे आकडे वापरून पाहा', 'अपनी संख्याएँ आज़माओ'),
  result: { '/': L('{a} divided by {b} is {r}. {x}: {r} {u}.', '{a} भागिले {b} म्हणजे {r}. {x}: {r} {u}.', '{a} भाग {b} यानी {r}। {x}: {r} {u}।'), '×': L('{a} times {b} is {r}. {x}: {r} {u}.', '{a} गुणिले {b} म्हणजे {r}. {x}: {r} {u}.', '{a} गुणा {b} यानी {r}। {x}: {r} {u}।') },
  less: L('Less: {x}', 'कमी: {x}', 'घटाओ: {x}'), more: L('More: {x}', 'जास्त: {x}', 'बढ़ाओ: {x}'),
  reactants: L('Reactants, what you start with', 'अभिकारके, म्हणजे सुरुवातीचे पदार्थ', 'अभिकारक, यानी शुरू के पदार्थ'), products: L('Products, what you get', 'उत्पादिते, म्हणजे तयार होणारे पदार्थ', 'उत्पाद, यानी बनने वाले पदार्थ'),
  signs: L('What the signs mean', 'चिन्हांचा अर्थ', 'चिह्नों का अर्थ'), conserve: L('Atoms on each side', 'दोन्ही बाजूंचे अणू', 'दोनों ओर के परमाणु'),
  practise: L('Balance it yourself', 'स्वतः संतुलित करा', 'खुद संतुलित करो'), practiseIntro: L('Change the number in front of each formula until both sides match.', 'दोन्ही बाजू सारख्या होईपर्यंत प्रत्येक सूत्रापुढचा आकडा बदला.', 'दोनों ओर बराबर होने तक हर सूत्र के आगे की संख्या बदलो।'),
  check: L('Check the atoms', 'अणू तपासा', 'परमाणु जाँचो'), row: L('{el}: {l} on the left, {r} on the right.', '{el}: डावीकडे {l}, उजवीकडे {r}.', '{el}: बाईं ओर {l}, दाईं ओर {r}।'),
  yes: L('Balanced! Every kind of atom matches.', 'संतुलित झाले! प्रत्येक प्रकारचे अणू जुळतात.', 'संतुलित हो गया! हर तरह के परमाणु बराबर हैं।'), no: L('Not balanced yet.', 'अजून संतुलित नाही.', 'अभी संतुलित नहीं।'), simplest: L('It matches, but all the numbers can be divided by {n}. Smaller numbers are the usual way to write it.', 'जुळते, पण सर्व आकड्यांना {n} ने भाग जातो. लहान आकडे लिहिण्याची पद्धत आहे.', 'बराबर है, पर सब संख्याओं को {n} से भाग दे सकते हैं। छोटी संख्याएँ लिखने का चलन है।'),
  element: L('Atom', 'अणू', 'परमाणु'), left: L('Left', 'डावीकडे', 'बाईं ओर'), right: L('Right', 'उजवीकडे', 'दाईं ओर'), table: L('Atom count', 'अणूंची मोजणी', 'परमाणुओं की गिनती'),
  af: [L('Hear the equation, then each symbol.', 'समीकरण ऐका, मग प्रत्येक चिन्ह ऐका.', 'समीकरण सुनो, फिर हर चिह्न सुनो।'), L('Try your own numbers and hear the answer.', 'स्वतःचे आकडे वापरा आणि उत्तर ऐका.', 'अपनी संख्याएँ डालो और उत्तर सुनो।')],
  ac: [L('Hear the equation and what each formula means.', 'समीकरण आणि प्रत्येक सूत्राचा अर्थ ऐका.', 'समीकरण और हर सूत्र का अर्थ सुनो।'), L('Change the numbers to balance the equation, then check the atoms.', 'आकडे बदलून समीकरण संतुलित करा, मग अणू तपासा.', 'संख्याएँ बदलकर समीकरण संतुलित करो, फिर परमाणु जाँचो।')],
}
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
  const about = (s: EquationSymbol) => `${s.symbol}: ${s.meaning}.${s.unit ? ` ${t(S.unit, { x: s.unit })}.` : ''}`
  return (
    <div>
      <h4 className="mb-2 font-medium">{t(S.symbols)}</h4>
      <ul className="space-y-3">
        {symbols.map((s) => (
          <li key={s.symbol} className="flex items-start gap-3 rounded-xl bg-canvas p-4 max-sm:flex-wrap">
            <span aria-hidden className="min-w-14 text-2xl font-semibold text-heading"><Pretty>{s.symbol}</Pretty></span>
            <p className="min-w-0 flex-1"><Words>{about(s)}</Words></p>
            <Button aria-label={t(S.hearSymbol, { x: s.meaning })} className="px-3" onClick={() => say('explain', about(s))}><Speaker /></Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const NUMBERS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 20, 50, 100]
const label = (s: EquationSymbol) => (s.unit ? `${s.meaning} (${s.unit})` : s.meaning)
/** Lets students put their own numbers into a formula of the form X = A / B or X = A × B. */
function TryNumbers({ calc: { op, result, a, b }, speak }: { calc: NonNullable<Formula['calc']>; speak: (text: string) => void }) {
  const t = useT()
  const [i, setI] = useState(8)
  const [j, setJ] = useState(2)
  const text = (m: number, n: number) => {
    const [x, y] = [NUMBERS[m], NUMBERS[n]]
    return t(S.result[op], { a: x, b: y, r: Math.round((op === '/' ? x / y : x * y) * 100) / 100, x: result.meaning, u: result.unit })
  }
  const change = (m: number, n: number) => { setI(m); setJ(n); speak(text(m, n)) }
  const last = NUMBERS.length - 1
  return (
    <section aria-label={t(S.tryIt)} className="panel space-y-4 p-5 sm:p-6">
      <h3 className="text-xl">{t(S.tryIt)}</h3>
      <div className="flex flex-wrap gap-8">
        <Stepper text label={label(a)} value={NUMBERS[i]} canLess={i > 0} canMore={i < last} onLess={() => change(i - 1, j)} onMore={() => change(i + 1, j)} />
        <Stepper text label={label(b)} value={NUMBERS[j]} canLess={j > 0} canMore={j < last} onLess={() => change(i, j - 1)} onMore={() => change(i, j + 1)} />
      </div>
      <p className="text-lg">{text(i, j)}</p>
    </section>
  )
}
export function FormulaExplorer({ formula: f, lesson, onExplored }: { formula: Formula; lesson: LessonRef; onExplored: () => void }) {
  const t = useT()
  const speak = (text: string, onDone?: () => void) => { learn.equation(lesson, f.id); say('explain', text, { onDone }) }
  const read = () => speak(t(f.short))
  const detail = () => speak([t(f.short), ...f.symbols.map((s) => `${s.symbol}: ${s.meaning}.`), f.operators, f.example].join(' '), onExplored)
  useGuideLayer({ actions: S.af.slice(0, f.calc ? 2 : 1).map((a) => t(a)), commands: { explain: detail, longer: detail, shorter: read, start: read, whole: detail } })
  return (
    <div className="space-y-6">
      <div className="panel space-y-6 p-5 sm:p-6">
        <h3 className="text-xl"><Words>{f.title}</Words></h3>
        <p aria-label={t(f.short)} role="img" className="rounded-xl bg-sky py-6 text-center text-4xl font-semibold text-heading"><Pretty>{f.expression}</Pretty></p>
        <p><Words>{t(f.short)}</Words></p>
        <div className="flex flex-wrap gap-3"><Button variant="primary" onClick={read}><Speaker />{t(S.read)}</Button><Button onClick={detail}><Speaker />{t(S.detail)}</Button></div>
        <Symbols symbols={f.symbols} />
        {f.operators && <div><h4 className="font-medium">{t(S.order)}</h4><p><Words>{f.operators}</Words></p></div>}
        {f.example && <div className="flex items-start gap-3"><div className="flex-1"><h4 className="font-medium">{t(S.example)}</h4><p><Words>{f.example}</Words></p></div><Button aria-label={t(S.example)} className="px-3" onClick={() => speak(f.example)}><Speaker /></Button></div>}
      </div>
      {f.calc && <TryNumbers calc={f.calc} speak={(text) => { onExplored(); speak(text) }} />}
    </div>
  )
}

const divisor = (ns: number[]) => ns.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a })
export function ChemicalExplorer({ equation: e, lesson, onExplored }: { equation: ChemicalEquation; lesson: LessonRef; onExplored: () => void }) {
  const t = useT()
  const formulas = [...e.left, ...e.right]
  const [mine, setMine] = useState(() => formulas.map(() => 1))
  const nameOf = (formula: string) => e.symbols.find((s) => s.symbol === formula)?.meaning ?? formula
  // The names of single elements, for reading atom counts aloud.
  const elementName = (el: string) => { const s = e.symbols.find((x) => Object.keys(countFormula(x.symbol)).join() === el); return s?.meaning ?? el }
  const { rows, balanced } = balance(e.left, e.right, mine)
  const given = balance(e.left, e.right, e.coefficients).rows
  const counts = (r = rows) => r.map((x) => t(S.row, { el: elementName(x.element), l: x.left, r: x.right })).join(' ')
  const read = () => { learn.equation(lesson, e.id); say('explain', e.short) }
  const side = (from: number, to: number) => formulas.slice(from, to).map((f) => nameOf(f)).join(', ')
  const detail = () => { learn.equation(lesson, e.id); say('explain', `${e.short} ${t(S.reactants)}: ${side(0, e.left.length)}. ${t(S.products)}: ${side(e.left.length, formulas.length)}. ${e.operators} ${counts(given)} ${e.example}`, { onDone: onExplored }) }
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
        <h3 className="text-xl"><Words>{e.title}</Words></h3>
        <p role="img" aria-label={e.short} lang="en" className="flex flex-wrap items-center justify-center gap-3 rounded-xl bg-sky px-3 py-6 text-3xl font-semibold text-heading">{line((i) => e.coefficients[i] > 1 && <span>{e.coefficients[i]}</span>)}</p>
        <p><Words>{e.short}</Words></p>
        <div className="flex flex-wrap gap-3"><Button variant="primary" onClick={read}><Speaker />{t(S.read)}</Button><Button onClick={detail}><Speaker />{t(S.detail)}</Button></div>
        <dl className="space-y-2"><div><dt className="font-medium">{t(S.reactants)}</dt><dd>{side(0, e.left.length)}</dd></div><div><dt className="font-medium">{t(S.products)}</dt><dd>{side(e.left.length, formulas.length)}</dd></div></dl>
        <Symbols symbols={e.symbols} />
        {e.operators && <div><h4 className="font-medium">{t(S.signs)}</h4><p><Words>{e.operators}</Words></p></div>}
        <div><h4 className="font-medium">{t(S.conserve)}</h4><p>{counts(given)}</p></div>
        {e.example && <div><h4 className="font-medium">{t(S.example)}</h4><p><Words>{e.example}</Words></p></div>}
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
