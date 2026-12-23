import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { say } from '../audio/index.ts'
import { Button } from '../components/ui/Button.tsx'
import { Choices, Words } from '../components/ui/bits.tsx'
import { L, type DataTable, type LessonRef } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { learn } from '../learning/record.ts'
import { useGuideLayer } from '../voice/guide.ts'

const S = {
  summary: L('Hear the title and columns', 'शीर्षक आणि स्तंभ ऐका', 'शीर्षक और स्तंभ सुनो'), about: L('{r} rows and {c} columns: {x}.', '{r} ओळी आणि {c} स्तंभ: {x}.', '{r} पंक्तियाँ और {c} स्तंभ: {x}।'), all: L('Read the whole table', 'संपूर्ण तक्ता वाचा', 'पूरी तालिका पढ़ो'), pattern: L('Hear the pattern', 'नमुना ऐका', 'पैटर्न सुनो'),
  move: L('Move through the table', 'तक्त्यात फिरा', 'तालिका में घूमो'), up: L('Row above', 'वरची ओळ', 'ऊपर की पंक्ति'), down: L('Row below', 'खालची ओळ', 'नीचे की पंक्ति'), left: L('Column to the left', 'डावीकडचा स्तंभ', 'बाईं ओर का स्तंभ'), right: L('Column to the right', 'उजवीकडचा स्तंभ', 'दाईं ओर का स्तंभ'), row: L('Read this row', 'ही ओळ वाचा', 'यह पंक्ति पढ़ो'), column: L('Read this column', 'हा स्तंभ वाचा', 'यह स्तंभ पढ़ो'),
  cell: L('Row {n}, {h}: {v}.', 'ओळ {n}, {h}: {v}.', 'पंक्ति {n}, {h}: {v}।'),
  compare: L('Compare two rows', 'दोन ओळींची तुलना करा', 'दो पंक्तियों की तुलना करो'), first: L('First', 'पहिली', 'पहली'), second: L('Second', 'दुसरी', 'दूसरी'), which: L('Column to use', 'कोणता स्तंभ वापरायचा', 'कौन सा स्तंभ'), hear: L('Hear the comparison', 'तुलना ऐका', 'तुलना सुनो'),
  same: L('{a} and {b} are the same.', '{a} आणि {b} सारखेच आहेत.', '{a} और {b} बराबर हैं।'), more: L('{h}. {a}: {x}. {b}: {y}. {c} is {d} more.', '{h}. {a}: {x}. {b}: {y}. {c} मध्ये {d} जास्त.', '{h}। {a}: {x}। {b}: {y}। {c} में {d} ज़्यादा।'),
  ask: L('Ask about the table', 'तक्त्याबद्दल विचारा', 'तालिका के बारे में पूछो'), big: L('Which value is the largest?', 'सर्वांत मोठी किंमत कोणती?', 'सबसे बड़ा मान कौन सा है?'), small: L('Which value is the smallest?', 'सर्वांत लहान किंमत कोणती?', 'सबसे छोटा मान कौन सा है?'), range: L('How far apart are they?', 'त्यांच्यात किती फरक आहे?', 'उनमें कितना अंतर है?'),
  answer: L('{h}. {n}: {v}.', '{h}. {n}: {v}.', '{h}। {n}: {v}।'), rangeAnswer: L('{h}. The difference is {v}.', '{h}. फरक {v} आहे.', '{h}। अंतर {v} है।'),
  a: [L('Hear the title first, then move row by row.', 'आधी शीर्षक ऐका, मग एकेक ओळ ऐका.', 'पहले शीर्षक सुनो, फिर एक-एक पंक्ति सुनो।'), L('Compare two rows, or ask about the largest and smallest values.', 'दोन ओळींची तुलना करा, किंवा सर्वांत मोठी आणि लहान किंमत विचारा.', 'दो पंक्तियों की तुलना करो, या सबसे बड़े और छोटे मान के बारे में पूछो।')],
}
const tidy = (n: number) => Number(n.toPrecision(12))
export function TableExplorer({ table: d, lesson, onExplored }: { table: DataTable; lesson: LessonRef; onExplored: () => void }) {
  const t = useT()
  const [row, setRow] = useState(-1)
  const [col, setCol] = useState(0)
  const [a, setA] = useState(0)
  const [b, setB] = useState(Math.min(2, d.rows.length - 1))
  const [by, setBy] = useState(d.numeric[0] ?? -1)
  const [answer, setAnswer] = useState('')
  const speak = (text: string, onDone?: () => void) => { learn.table(lesson, d.id); say('explain', text, { onDone }) }
  const rowText = (i: number) => `${d.rows[i].map((v, c) => (c ? `${d.headings[c]}: ${v}` : v)).join(', ')}.`
  const about = t(S.about, { r: d.rows.length, c: d.headings.length, x: d.headings.join(', ') })
  const summary = () => speak(`${d.title}. ${about}`)
  const all = () => speak(`${d.title}. ${d.rows.map((_, i) => rowText(i)).join(' ')} ${d.pattern}`, onExplored)
  function go(r: number, c: number) {
    const i = Math.max(0, Math.min(r, d.rows.length - 1))
    const j = Math.max(0, Math.min(c, d.headings.length - 1))
    setRow(i); setCol(j)
    if (i === d.rows.length - 1) onExplored()
    speak(t(S.cell, { n: i + 1, h: d.headings[j], v: d.rows[i][j] }))
  }
  // The first column names each row. Numbers are compared by plain arithmetic.
  const values = by < 0 ? [] : d.rows.map((r) => ({ name: r[0], value: Number(r[by]) }))
  const h = d.headings[by]
  const sorted = [...values].sort((x, y) => y.value - x.value)
  const reply = (text: string) => { setAnswer(text); speak(text) }
  const one = (r: { name: string; value: number }) => t(S.answer, { h, n: r.name, v: r.value })
  const compare = () => {
    const [x, y] = [values[a], values[b]]
    reply(x.value === y.value ? t(S.same, { a: x.name, b: y.name }) : t(S.more, { h, a: x.name, b: y.name, x: x.value, y: y.value, c: (x.value > y.value ? x : y).name, d: tidy(Math.abs(x.value - y.value)) }))
  }
  useGuideLayer({ actions: S.a.slice(0, by < 0 ? 1 : 2).map((x) => t(x)), commands: { next: () => go(row + 1, col), previous: () => go(row - 1, col), start: summary, whole: all, explain: () => speak(d.pattern) } })
  const cell = (i: number, c: number) => `border-b border-line px-4 py-3 text-left ${row === i ? (col === c ? 'bg-mark font-semibold text-heading' : 'bg-sky') : ''}`
  const names = values.map((r, i): [number, string] => [i, r.name])
  return (
    <div className="space-y-6">
      <div className="panel grid gap-6 p-5 sm:p-6 lg:grid-cols-2">
        <div className="overflow-x-auto">
          <table className="h-fit w-full">
            <caption className="mb-3 text-left text-xl font-semibold text-heading"><Words>{d.title}</Words></caption>
            <thead><tr>{d.headings.map((x, c) => <th key={c} scope="col" className="border-b-2 border-control px-4 py-3 text-left font-medium"><Words>{x}</Words></th>)}</tr></thead>
            <tbody>{d.rows.map((r, i) => <tr key={i}>{r.map((v, c) => (c ? <td key={c} className={cell(i, c)}><Words>{v}</Words></td> : <th key={c} scope="row" className={`${cell(i, c)} font-medium`}><Words>{v}</Words></th>))}</tr>)}</tbody>
          </table>
        </div>
        <div className="space-y-5">
          <p>{about}</p>{d.pattern && <p><Words>{d.pattern}</Words></p>}
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={summary}><Volume2 aria-hidden className="size-5" />{t(S.summary)}</Button><Button onClick={all}><Volume2 aria-hidden className="size-5" />{t(S.all)}</Button>{d.pattern && <Button onClick={() => speak(d.pattern)}><Volume2 aria-hidden className="size-5" />{t(S.pattern)}</Button>}
          </div>
          <div>
            <h3 className="mb-2 font-medium">{t(S.move)}</h3>
            <div className="grid grid-cols-2 gap-3">
              <Button onClick={() => go(row - 1, col)} disabled={row < 1}><ArrowUp aria-hidden className="size-5" />{t(S.up)}</Button><Button onClick={() => go(row + 1, col)} disabled={row === d.rows.length - 1}><ArrowDown aria-hidden className="size-5" />{t(S.down)}</Button>
              <Button onClick={() => go(row, col - 1)} disabled={col < 1}><ArrowLeft aria-hidden className="size-5" />{t(S.left)}</Button><Button onClick={() => go(row, col + 1)} disabled={col === d.headings.length - 1}><ArrowRight aria-hidden className="size-5" />{t(S.right)}</Button>
              <Button onClick={() => { const i = Math.max(0, row); setRow(i); speak(rowText(i)) }}>{t(S.row)}</Button><Button onClick={() => speak(`${d.headings[col]}: ${d.rows.map((r) => r[col]).join(', ')}.`)}>{t(S.column)}</Button>
            </div>
          </div>
        </div>
      </div>
      {by >= 0 && d.rows.length > 1 && <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label={t(S.compare)} className="panel space-y-4 p-5 sm:p-6"><h3 className="text-xl">{t(S.compare)}</h3>{d.numeric.length > 1 && <Choices legend={t(S.which)} value={by} options={d.numeric.map((c) => [c, d.headings[c]])} onChange={setBy} />}<Choices legend={t(S.first)} value={a} options={names} onChange={setA} /><Choices legend={t(S.second)} value={b} options={names} onChange={setB} /><Button variant="primary" onClick={compare}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button></section>
        <section aria-label={t(S.ask)} className="panel space-y-4 p-5 sm:p-6"><h3 className="text-xl">{t(S.ask)}</h3><div className="flex flex-col items-stretch gap-3"><Button onClick={() => reply(one(sorted[0]))}>{t(S.big)}</Button><Button onClick={() => reply(one(sorted.at(-1)!))}>{t(S.small)}</Button><Button onClick={() => reply(t(S.rangeAnswer, { h, v: tidy(sorted[0].value - sorted.at(-1)!.value) }))}>{t(S.range)}</Button></div>{answer && <p className="rounded-xl bg-sky p-4">{answer}</p>}</section>
      </div>}
    </div>
  )
}
