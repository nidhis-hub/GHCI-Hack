import { useEffect, useState, type FormEvent } from 'react'
import { audio, say, useAudio } from '../../audio/index.ts'
import { L } from '../../content/types.ts'
import { C, useT } from '../../i18n/index.ts'
import { useSettings } from '../../state/settings.ts'
import { getGuide } from '../../voice/guide.ts'
import { onPhone } from '../../voice/navigate.ts'
import { Button } from '../ui/Button.tsx'
import { Dialog } from '../ui/Dialog.tsx'
import { SpeakIt } from '../ui/SpeakIt.tsx'

const S = {
  title: L('Help for this page', 'या पानासाठी मदत', 'इस पृष्ठ के लिए मदद'),
  here: L('You are on: {x}.', 'तुम्ही इथे आहात: {x}.', 'तुम यहाँ हो: {x}।'),
  can: L('What you can do here', 'इथे काय करता येईल', 'यहाँ क्या कर सकते हो'),
  always: L('Always at the bottom of the screen: Repeat, Pause, Stop, Help and Speak a command.', 'पडद्याच्या तळाशी नेहमी: पुन्हा, विराम, थांबवा, मदत आणि बोलून सांगा.', 'स्क्रीन के नीचे हमेशा: दोहराएँ, रोकें, बंद करें, मदद और बोलकर बताओ।'),
  reader: L('Press Escape on a keyboard to stop all sound.', 'कीबोर्डवर सर्व आवाज थांबवण्यासाठी एस्केप दाबा.', 'कीबोर्ड पर सारी आवाज़ रोकने के लिए एस्केप दबाओ।'),
  keys: L('The left and right arrow keys move from option to option. Escape selects the one you heard. Space takes you to the buttons at the bottom, and back.', 'डावा आणि उजवा बाण एका पर्यायावरून दुसऱ्यावर नेतात. ऐकलेला पर्याय एस्केपने निवडता येतो. स्पेस दाबल्यावर तळाच्या बटणांकडे जाता येते, आणि पुन्हा दाबल्यावर परत येता येते.', 'बाएँ और दाएँ तीर एक विकल्प से दूसरे पर ले जाते हैं। सुना हुआ विकल्प एस्केप से चुनो। स्पेस नीचे के बटनों पर ले जाता है, और फिर दबाने पर वापस लाता है।'),
  fingers: L('Move one finger over the screen to hear what is there. Double tap to select the last thing you heard. Slide two fingers to scroll.', 'काय आहे ते ऐकण्यासाठी स्क्रीनवर एक बोट फिरवा. शेवटचे ऐकलेले निवडण्यासाठी पटकन दोनदा टॅप करा. पान सरकवण्यासाठी दोन बोटे सरकवा.', 'क्या है, यह सुनने के लिए स्क्रीन पर एक उँगली घुमाओ। आखिरी सुनी चीज़ चुनने के लिए जल्दी से दो बार टैप करो। पृष्ठ सरकाने के लिए दो उँगलियाँ सरकाओ।'),
  examples: L('Commands you can say or type: “Open Science”, “Continue my last lesson”, “Read my progress”, “Go back”, “Go to dashboard”.', 'या सूचना बोलता किंवा लिहिता येतात: “विज्ञान उघडा”, “शेवटचा धडा”, “माझी प्रगती”, “मागे जा”, “डॅशबोर्ड”.', 'ये आदेश बोल या लिख सकते हो: “विज्ञान खोलो”, “आख़िरी पाठ”, “मेरी प्रगति”, “वापस”, “डैशबोर्ड”।'),
  took: L('I wrote: {x}. Press Run if that is right.', 'मी लिहिले: {x}. बरोबर असेल तर चालवा दाबा.', 'मैंने लिखा: {x}। सही हो तो चलाओ दबाओ।'),
  type: L('Type a command', 'सूचना लिहा', 'आदेश लिखो'), run: L('Run', 'चालवा', 'चलाओ'), read: L('Read this help aloud', 'ही मदत वाचून दाखवा', 'यह मदद पढ़कर सुनाओ'),
}
export function HelpDialog({ onClose, onCommand }: { onClose: () => void; onCommand: (s: string) => void }) {
  const t = useT()
  const { mode } = useSettings()
  // Moving to this button by key or finger already silences the help, so there it only reads again.
  const reading = useAudio().status === 'speaking' && mode === 'reader'
  const [guide] = useState(getGuide)
  const [text, setText] = useState('')
  const how = mode === 'reader' ? t(S.reader) : !onPhone ? t(S.keys) : mode === 'visual' ? '' : t(S.fingers)
  const spoken = `${t(S.here, { x: guide.title })} ${t(S.can)}: ${guide.actions.join(' ')} ${t(S.always)} ${how}`
  // Asked for by the student, so it may replace a lesson. A screen reader reads the dialog itself.
  useEffect(() => { if (mode !== 'reader') say('explain', spoken) }, [mode, spoken])
  function run(e: FormEvent) { e.preventDefault(); onClose(); if (text.trim()) onCommand(text) }
  return (
    <Dialog title={t(S.title)} onClose={() => { audio.stop(); onClose() }}>
      <div className="space-y-4">
        <p>{t(S.here, { x: guide.title })}</p>
        <h3 className="text-lg">{t(S.can)}</h3>
        <ul className="list-disc space-y-1.5 pl-5">{guide.actions.map((a) => <li key={a}>{a}</li>)}</ul>
        <p>{t(S.always)} {how}</p>
        <Button data-direct onClick={() => (reading ? audio.stop() : say('explain', spoken))}>{reading ? t(C.stop) : t(S.read)}</Button>
        <p>{t(S.examples)}</p>
        <form onSubmit={run} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><label htmlFor="help-command" className="mb-1 block font-medium">{t(S.type)}</label><SpeakIt name={t(S.type)} onHeard={(x) => { setText(x); say('feedback', t(S.took, { x })) }}><input id="help-command" className="field pr-16" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /></SpeakIt></div>
          <Button type="submit" variant="primary">{t(S.run)}</Button>
        </form>
      </div>
    </Dialog>
  )
}
