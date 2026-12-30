import { Mic, MicOff } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useAudio } from '../../audio/index.ts'
import { L } from '../../content/types.ts'
import { useT } from '../../i18n/index.ts'
import { dictate } from '../../voice/dictation.ts'
import { finishListening } from '../../voice/recognition.ts'
import { useEar } from '../../voice/useEar.ts'

const S = {
  speak: L('Speak it: {x}', 'बोलून भरा: {x}', 'बोलकर भरो: {x}'), finish: L('Finish speaking', 'बोलणे पूर्ण झाले', 'बोलना पूरा हुआ'),
  hint: L('Fills this box with your voice.', 'ही जागा तुमच्या आवाजाने भरते.', 'यह जगह तुम्हारी आवाज़ से भरता है।'),
}
/** Goes round every text box, and puts a button inside it that writes what the student says. The box needs `pr-16`, so its text stays clear of the button.
 * `name` is the box's label. */
export function SpeakIt({ name, hint, onHeard, className = '', children }: { name: string; hint?: string; onHeard: (sentence: string) => void; className?: string; children: ReactNode }) {
  const t = useT()
  const ear = useEar()
  const [asked, setAsked] = useState(false)
  const listening = useAudio().status === 'listening' && asked
  const press = () => { if (listening) finishListening(); else { setAsked(true); dictate((sentence) => { setAsked(false); onHeard(sentence) }) } }
  return (
    <div className={`relative ${className}`}>
      {children}
      {ear && <button type="button" aria-label={listening ? t(S.finish) : t(S.speak, { x: name })} data-hint={listening ? undefined : `${t(S.hint)}${hint ? ` ${hint}` : ''}`} onClick={press}
        className={`absolute top-px right-px grid size-12 place-items-center rounded-xl ${listening ? 'bg-bad text-surface' : 'text-link hover:bg-sky'}`}>{listening ? <MicOff aria-hidden className="size-6" /> : <Mic aria-hidden className="size-6" />}</button>}
    </div>
  )
}
