import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { say } from '../audio/index.ts'
import { Button } from '../components/ui/Button.tsx'
import { Choices } from '../components/ui/bits.tsx'
import { L, type DataTable } from '../content/types.ts'
import { useT } from '../i18n/index.ts'
import { learn } from '../learning/record.ts'
import { useGuideLayer } from '../voice/guide.ts'

const S = {
  summary: L('Hear the title and summary', 'शीर्षक आणि सारांश ऐका', 'शीर्षक और सारांश सुनो'), all: L('Read the whole table', 'संपूर्ण तक्ता वाचा', 'पूरी तालिका पढ़ो'), pattern: L('Hear the pattern', 'नमुना ऐका', 'पैटर्न सुनो'),
  move: L('Move through the table', 'तक्त्यात फिरा', 'तालिका में घूमो'), up: L('Row above', 'वरची ओळ', 'ऊपर की पंक्ति'), down: L('Row below', 'खालची ओळ', 'नीचे की पंक्ति'), left: L('First column', 'पहिला स्तंभ', 'पहला स्तंभ'), right: L('Second column', 'दुसरा स्तंभ', 'दूसरा स्तंभ'), row: L('Read this row', 'ही ओळ वाचा', 'यह पंक्ति पढ़ो'), column: L('Read this column', 'हा स्तंभ वाचा', 'यह स्तंभ पढ़ो'),
  cell: L('Row {n}, {h}: {v}.', 'ओळ {n}, {h}: {v}.', 'पंक्ति {n}, {h}: {v}।'),
  compare: L('Compare two rows', 'दोन ओळींची तुलना करा', 'दो पंक्तियों की तुलना करो'), first: L('First', 'पहिली', 'पहली'), second: L('Second', 'दुसरी', 'दूसरी'), hear: L('Hear the comparison', 'तुलना ऐका', 'तुलना सुनो'),
  same: L('{a} and {b} are the same.', '{a} आणि {b} सारखेच आहेत.', '{a} और {b} बराबर हैं।'), more: L('{a}: {x} {u}. {b}: {y} {u}. {c} is {d} {u} more.', '{a}: {x} {u}. {b}: {y} {u}. {c} मध्ये {d} {u} जास्त.', '{a}: {x} {u}। {b}: {y} {u}। {c} में {d} {u} ज़्यादा।'),
  ask: L('Ask about the table', 'तक्त्याबद्दल विचारा', 'तालिका के बारे में पूछो'), big: L('Which value is the largest?', 'सर्वांत मोठी किंमत कोणती?', 'सबसे बड़ा मान कौन सा है?'), small: L('Which value is the smallest?', 'सर्वांत लहान किंमत कोणती?', 'सबसे छोटा मान कौन सा है?'), range: L('How far apart are they?', 'त्यांच्यात किती फरक आहे?', 'उनमें कितना अंतर है?'),
  answer: L('{n}: {v} {u}.', '{n}: {v} {u}.', '{n}: {v} {u}।'), rangeAnswer: L('The difference is {v} {u}.', 'फरक {v} {u} आहे.', 'अंतर {v} {u} है।'),
  a: [L('Hear the summary first, then move row by row.', 'आधी सारांश ऐका, मग एकेक ओळ ऐका.', 'पहले सारांश सुनो, फिर एक-एक पंक्ति सुनो।'), L('Compare two rows, or ask about the largest and smallest values.', 'दोन ओळींची तुलना करा, किंवा सर्वांत मोठी आणि लहान किंमत विचारा.', 'दो पंक्तियों की तुलना करो, या सबसे बड़े और छोटे मान के बारे में पूछो।')],
}
export function TableExplorer({ table: d, lessonId, onExplored }: { table: DataTable; lessonId: string; onExplored: () => void }) {
  const t = useT()
  const [row, setRow] = useState(-1)
  const [col, setCol] = useState(0)
  const [a, setA] = useState(0)
  const [b, setB] = useState(2)
  const [answer, setAnswer] = useState('')
  const u = t(d.unit)
  const speak = (text: string, onDone?: () => void) => { learn.used('audio', lessonId); say('explain', text, { onDone }) }
  const rowText = (i: number) => `${t(d.rows[i].name)}: ${d.rows[i].value} ${u}.`
  const summary = () => speak(`${t(d.title)}. ${t(d.summary)}`)
  const all = () => speak(`${t(d.title)}. ${d.rows.map((_, i) => rowText(i)).join(' ')} ${t(d.pattern)}`, onExplored)
  function go(r: number, c: number) {
    const i = Math.max(0, Math.min(r, d.rows.length - 1))
    setRow(i); setCol(c)
    if (i === d.rows.length - 1) onExplored()
    speak(t(S.cell, { n: i + 1, h: t(c ? d.valueHeading : d.rowHeading), v: c ? `${d.rows[i].value} ${u}` : t(d.rows[i].name) }))
  }
  function compare() {
    const [x, y] = [d.rows[a], d.rows[b]]
    const text = x.value === y.value ? t(S.same, { a: t(x.name), b: t(y.name) }) : t(S.more, { a: t(x.name), b: t(y.name), x: x.value, y: y.value, u, c: t((x.value > y.value ? x : y).name), d: Math.abs(x.value - y.value) })
    setAnswer(text); speak(text)
  }
  const sorted = [...d.rows].sort((x, y) => y.value - x.value)
  const reply = (text: string) => { setAnswer(text); speak(text) }
  const one = (r: { name: DataTable['title']; value: number }) => t(S.answer, { n: t(r.name), v: r.value, u })
  useGuideLayer({ actions: S.a.map((x) => t(x)), commands: { next: () => go(row + 1, col), previous: () => go(row - 1, col), start: summary, whole: all, explain: () => speak(t(d.pattern)) } })
  const cell = (i: number, c: number) => `border-b border-line px-4 py-3 text-left ${row === i ? (col === c ? 'bg-mark font-semibold text-heading' : 'bg-sky') : ''}`
  const names = d.rows.map((r, i): [number, string] => [i, t(r.name)])
  return (
    <div className="space-y-6">
      <div className="panel grid gap-6 p-5 sm:p-6 lg:grid-cols-2">
        <table className="h-fit w-full">
          <caption className="mb-3 text-left text-xl font-semibold text-heading">{t(d.title)}</caption>
          <thead><tr>{[t(d.rowHeading), `${t(d.valueHeading)} (${u})`].map((h) => <th key={h} scope="col" className="border-b-2 border-control px-4 py-3 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>{d.rows.map((r, i) => <tr key={r.name.en}><th scope="row" className={`${cell(i, 0)} font-medium`}>{t(r.name)}</th><td className={cell(i, 1)}>{r.value}</td></tr>)}</tbody>
        </table>
        <div className="space-y-5">
          <p>{t(d.summary)}</p><p>{t(d.pattern)}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={summary}><Volume2 aria-hidden className="size-5" />{t(S.summary)}</Button><Button onClick={all}><Volume2 aria-hidden className="size-5" />{t(S.all)}</Button><Button onClick={() => speak(t(d.pattern))}><Volume2 aria-hidden className="size-5" />{t(S.pattern)}</Button>
          </div>
          <div>
            <h3 className="mb-2 font-medium">{t(S.move)}</h3>
            <div className="grid grid-cols-2 gap-3">
              <Button onClick={() => go(row - 1, col)} disabled={row < 1}><ArrowUp aria-hidden className="size-5" />{t(S.up)}</Button><Button onClick={() => go(row + 1, col)} disabled={row === d.rows.length - 1}><ArrowDown aria-hidden className="size-5" />{t(S.down)}</Button>
              <Button onClick={() => go(row, 0)}><ArrowLeft aria-hidden className="size-5" />{t(S.left)}</Button><Button onClick={() => go(row, 1)}><ArrowRight aria-hidden className="size-5" />{t(S.right)}</Button>
              <Button onClick={() => { const i = Math.max(0, row); setRow(i); speak(rowText(i)) }}>{t(S.row)}</Button><Button onClick={() => speak(`${t(col ? d.valueHeading : d.rowHeading)}: ${d.rows.map((r) => (col ? r.value : t(r.name))).join(', ')}.`)}>{t(S.column)}</Button>
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label={t(S.compare)} className="panel space-y-4 p-5 sm:p-6"><h3 className="text-xl">{t(S.compare)}</h3><Choices legend={t(S.first)} value={a} options={names} onChange={setA} /><Choices legend={t(S.second)} value={b} options={names} onChange={setB} /><Button variant="primary" onClick={compare}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button></section>
        <section aria-label={t(S.ask)} className="panel space-y-4 p-5 sm:p-6"><h3 className="text-xl">{t(S.ask)}</h3><div className="flex flex-col items-stretch gap-3"><Button onClick={() => reply(one(sorted[0]))}>{t(S.big)}</Button><Button onClick={() => reply(one(sorted.at(-1)!))}>{t(S.small)}</Button><Button onClick={() => reply(t(S.rangeAnswer, { v: sorted[0].value - sorted.at(-1)!.value, u }))}>{t(S.range)}</Button></div>{answer && <p className="rounded-xl bg-sky p-4">{answer}</p>}</section>
      </div>
    </div>
  )
}
