import { useEffect, useState, type FormEvent } from 'react'
import { audio, say, useAudio } from '../../audio/index.ts'
import { L } from '../../content/types.ts'
import { C, useT } from '../../i18n/index.ts'
import { useSettings } from '../../state/settings.ts'
import { getGuide } from '../../voice/guide.ts'
import { Button } from '../ui/Button.tsx'
import { Dialog } from '../ui/Dialog.tsx'

const S = {
  title: L('Help for this page', 'या पानासाठी मदत', 'इस पृष्ठ के लिए मदद'),
  here: L('You are on: {x}.', 'तुम्ही इथे आहात: {x}.', 'तुम यहाँ हो: {x}।'),
  can: L('What you can do here', 'इथे काय करता येईल', 'यहाँ क्या कर सकते हो'),
  always: L('Always at the bottom of the screen: Repeat, Pause, Stop, Help and Speak a command. Press Escape on a keyboard to stop all sound.', 'पडद्याच्या तळाशी नेहमी: पुन्हा, विराम, थांबवा, मदत आणि बोलून सांगा. कीबोर्डवर सर्व आवाज थांबवण्यासाठी एस्केप दाबा.', 'स्क्रीन के नीचे हमेशा: दोहराएँ, रोकें, बंद करें, मदद और बोलकर बताओ। कीबोर्ड पर सारी आवाज़ रोकने के लिए एस्केप दबाओ।'),
  examples: L('Commands you can say or type: “Open Science”, “Continue my last lesson”, “Read my progress”, “Go back”, “Go to dashboard”.', 'या सूचना बोलता किंवा लिहिता येतात: “विज्ञान उघडा”, “शेवटचा धडा”, “माझी प्रगती”, “मागे जा”, “डॅशबोर्ड”.', 'ये आदेश बोल या लिख सकते हो: “विज्ञान खोलो”, “आख़िरी पाठ”, “मेरी प्रगति”, “वापस”, “डैशबोर्ड”।'),
  type: L('Type a command', 'सूचना लिहा', 'आदेश लिखो'), run: L('Run', 'चालवा', 'चलाओ'), read: L('Read this help aloud', 'ही मदत वाचून दाखवा', 'यह मदद पढ़कर सुनाओ'),
}
export function HelpDialog({ onClose, onCommand }: { onClose: () => void; onCommand: (s: string) => void }) {
  const t = useT()
  const { mode } = useSettings()
  const { status } = useAudio()
  const [guide] = useState(getGuide)
  const [text, setText] = useState('')
  const spoken = `${t(S.here, { x: guide.title })} ${t(S.can)}: ${guide.actions.join(' ')} ${t(S.always)}`
  // Asked for by the student, so it may replace a lesson. A screen reader reads the dialog itself.
  useEffect(() => { if (mode !== 'reader') say('explain', spoken) }, [mode, spoken])
  function run(e: FormEvent) { e.preventDefault(); onClose(); if (text.trim()) onCommand(text) }
  return (
    <Dialog title={t(S.title)} onClose={() => { audio.stop(); onClose() }}>
      <div className="space-y-4">
        <p>{t(S.here, { x: guide.title })}</p>
        <h3 className="text-lg">{t(S.can)}</h3>
        <ul className="list-disc space-y-1.5 pl-5">{guide.actions.map((a) => <li key={a}>{a}</li>)}</ul>
        <p>{t(S.always)}</p>
        <Button data-direct onClick={() => (status === 'speaking' ? audio.stop() : say('explain', spoken))}>{status === 'speaking' ? t(C.stop) : t(S.read)}</Button>
        <p>{t(S.examples)}</p>
        <form onSubmit={run} className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 font-medium">{t(S.type)}<input className="field mt-1 font-normal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /></label>
          <Button type="submit" variant="primary">{t(S.run)}</Button>
        </form>
      </div>
    </Dialog>
  )
}
