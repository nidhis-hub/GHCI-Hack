import { CircleHelp, Mic, MicOff, Pause, Play, RotateCcw, Square, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { audio, say, useAudio } from '../../audio/index.ts'
import { L } from '../../content/types.ts'
import { C, useT } from '../../i18n/index.ts'
import { changeSettings, useSettings } from '../../state/settings.ts'
import { dictation, takeReceiver } from '../../voice/dictation.ts'
import { speakPage } from '../../voice/guide.ts'
import { finishListening, listen, stopListening } from '../../voice/recognition.ts'
import { useEar } from '../../voice/useEar.ts'
import { Button } from '../ui/Button.tsx'
import { Dialog } from '../ui/Dialog.tsx'
import { HelpDialog } from './HelpDialog.tsx'
import { useCommandRunner } from './useCommandRunner.ts'

const S = {
  bar: L('Voice assistance', 'आवाज सहाय्य', 'आवाज़ सहायता'),
  speak: L('Speak', 'बोला', 'बोलो'), speakLong: L('Speak a command', 'बोलून सूचना द्या', 'बोलकर आदेश दो'), endLong: L('Finish speaking', 'बोलणे पूर्ण झाले', 'बोलना पूरा हुआ'),
  listening: L('Listening. Speak now, then press the button again.', 'ऐकत आहे. आता बोला, मग बटण पुन्हा दाबा.', 'सुनना चालू है। अब बोलो, फिर बटन दोबारा दबाओ।'),
  ready: L('Voice help is ready. Press Help to hear what you can do.', 'आवाज सहाय्य तयार आहे. काय करता येईल ते ऐकण्यासाठी मदत दाबा.', 'आवाज़ सहायता तैयार है। क्या कर सकते हो, सुनने के लिए मदद दबाओ।'),
  nothing: L('I did not hear anything. Press Speak to try again, or use the buttons.', 'मला काही ऐकू आले नाही. पुन्हा बोला दाबा किंवा बटणे वापरा.', 'मुझे कुछ सुनाई नहीं दिया। फिर बोलो दबाओ या बटन इस्तेमाल करो।'),
  denied: L('The microphone is not allowed. You can do everything with the buttons.', 'मायक्रोफोनला परवानगी नाही. सर्व काही बटणांनी करता येते.', 'माइक्रोफ़ोन की अनुमति नहीं है। सब कुछ बटनों से हो सकता है।'),
  network: L('Voice commands need the internet. You can use the buttons.', 'बोलून सूचना देण्यासाठी इंटरनेट लागते. बटणे वापरा.', 'बोलकर आदेश देने के लिए इंटरनेट चाहिए। बटन इस्तेमाल करो।'),
  service: L('Speech cannot be read right now. You can use the buttons.', 'बोलणे आत्ता ओळखता येत नाही. बटणे वापरा.', 'बोली अभी पहचानी नहीं जा सकती। बटन इस्तेमाल करो।'),
  micTitle: L('Before you use your voice', 'आवाज वापरण्यापूर्वी', 'आवाज़ इस्तेमाल करने से पहले'),
  mic: L('EchoShala listens only after you press Speak, and it does not keep your voice. Your browser turns speech into text, and it may send the sound to the company that makes the browser. You never have to use your voice.', 'तुम्ही बोला दाबल्यावरच इकोशाला ऐकते, आणि तुमचा आवाज साठवत नाही. ब्राउझर बोलण्याचे अक्षरांत रूपांतर करतो आणि आवाज ब्राउझर बनवणाऱ्या कंपनीकडे पाठवू शकतो. आवाज वापरणे बंधनकारक नाही.', 'इकोशाला तभी सुनता है जब तुम बोलो दबाते हो, और तुम्हारी आवाज़ नहीं रखता। ब्राउज़र बोली को अक्षरों में बदलता है और आवाज़ ब्राउज़र बनाने वाली कंपनी को भेज सकता है। आवाज़ का इस्तेमाल ज़रूरी नहीं है।'),
  micService: L('EchoShala listens only after you press Speak, and it does not keep your voice. The sound goes through EchoShala’s server to a speech service that turns it into text. Your name is not sent with it. You never have to use your voice.', 'तुम्ही बोला दाबल्यावरच इकोशाला ऐकते, आणि तुमचा आवाज साठवत नाही. आवाज इकोशालाच्या सर्व्हरमार्फत बोलण्याचे अक्षरांत रूपांतर करणाऱ्या सेवेकडे जातो. त्यासोबत तुमचे नाव पाठवले जात नाही. आवाज वापरणे बंधनकारक नाही.', 'इकोशाला तभी सुनता है जब तुम बोलो दबाते हो, और तुम्हारी आवाज़ नहीं रखता। आवाज़ इकोशाला के सर्वर से होकर बोली को अक्षरों में बदलने वाली सेवा को जाती है। उसके साथ तुम्हारा नाम नहीं भेजा जाता। आवाज़ का इस्तेमाल ज़रूरी नहीं है।'),
  hints: {
    repeat: L('Says the last thing again.', 'शेवटचे बोललेले पुन्हा सांगते.', 'आखिरी बात फिर कहता है।'), pause: L('Pauses the lesson.', 'धडा थोडा वेळ थांबवते.', 'पाठ को थोड़ी देर रोकता है।'), resume: L('Goes on from where it stopped.', 'जिथे थांबले तिथून पुढे सुरू करते.', 'जहाँ रुका था वहाँ से आगे सुनाता है।'),
    stop: L('Stops all sound.', 'सर्व आवाज थांबवते.', 'सारी आवाज़ बंद करता है।'), help: L('Tells you what you can do here.', 'इथे काय करता येईल ते सांगते.', 'यहाँ क्या कर सकते हो, यह बताता है।'), speak: L('Say a command or an answer.', 'सूचना किंवा उत्तर बोला.', 'आदेश या उत्तर बोलो।'),
  },
  stopped: L('Stopped.', 'थांबवले.', 'बंद किया।'),
  agree: L('Allow and speak', 'परवानगी द्या आणि बोला', 'अनुमति दो और बोलो'),
}

function BarButton({ icon: Icon, label, name, ...props }: { icon: LucideIcon; label: string; name?: string; 'data-hint': string; onClick: () => void; disabled?: boolean; pressed?: boolean }) {
  const { pressed, ...rest } = props
  return (
    <button type="button" aria-label={name} aria-pressed={pressed} {...rest} className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-sm font-medium disabled:opacity-50 sm:flex-row sm:gap-2 sm:px-4 sm:text-base ${pressed ? 'bg-bad text-surface' : 'text-heading not-disabled:hover:bg-sky'}`}>
      <Icon aria-hidden className="size-6 shrink-0" /><span className="max-w-full text-center leading-tight">{label}</span>
    </button>
  )
}

/** The same five controls on every screen. */
export function AssistBar() {
  const t = useT()
  const { language, micNoticeSeen } = useSettings()
  const { status, caption } = useAudio()
  const [help, setHelp] = useState(false)
  const [notice, setNotice] = useState(false)
  const openHelp = useCallback(() => setHelp(true), [])
  const run = useCommandRunner(openHelp)
  const listening = status === 'listening'
  // A lesson that was interrupted by a control's name can go on, even while the name is spoken.
  const canResume = status === 'paused' || audio.held()
  const ear = useEar()
  const micText = t(ear === 'service' ? S.micService : S.mic)

  const startListening = () => {
    // A short tone marks the start, so nothing spoken gets into the microphone.
    audio.play({ channel: 'explain', chunks: [{ hz: [660, 990], ms: 160 }], onDone: () => {
      audio.setListening(true)
      try {
        listen(ear!, language, (result) => {
          audio.setListening(false)
          // Words meant for a text box go there. Everything else is an answer or a command.
          const receiver = takeReceiver()
          if ('failed' in result) say('feedback', t(S[result.failed]))
          else if (receiver) receiver(result.heard)
          else run(result.heard)
        })
      } catch { audio.setListening(false); say('feedback', t(S.denied)) }
    } })
  }
  const speak = () => {
    if (listening) finishListening()
    else if (micNoticeSeen) startListening()
    else { setNotice(true); say('explain', `${t(S.micTitle)}. ${micText}`) }
  }
  const dictate = useEffectEvent(() => { if (!listening) speak() })
  useEffect(() => dictation.subscribe(() => dictate()), [])
  // Only with a screen reader. Otherwise Escape selects, and Stop is one of these buttons.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { takeReceiver(); stopListening(); audio.stop() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <section aria-label={t(S.bar)} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgb(16_23_71/0.08)]">
      <div data-bar className="mx-auto max-w-3xl px-2 py-1.5">
        <div aria-hidden className="flex h-7 items-center gap-2 px-2 text-sm text-muted">
          {status === 'speaking' && <span className="sound-bars flex h-4 items-center gap-0.5"><span className="h-4 w-1 rounded bg-link" /><span className="h-4 w-1 rounded bg-link" /><span className="h-4 w-1 rounded bg-link" /></span>}
          {listening && <Mic className="size-4 text-bad" />}
          <span className="truncate">{listening ? t(S.listening) : caption || t(S.ready)}</span>
        </div>
        <div data-direct className="flex gap-1">
          <BarButton icon={RotateCcw} label={t(C.repeat)} data-hint={t(S.hints.repeat)} onClick={() => (audio.hasLast() ? audio.repeat() : speakPage())} />
          <BarButton data-wakes data-pause data-idle={!canResume && !audio.lesson()} icon={canResume ? Play : Pause} label={t(canResume ? C.resume : C.pause)} data-hint={t(canResume ? S.hints.resume : S.hints.pause)} disabled={!canResume && status !== 'speaking'} onClick={canResume ? audio.resume : audio.pause} />
          <BarButton icon={Square} label={t(C.stop)} data-hint={t(S.hints.stop)} data-done={t(S.stopped)} onClick={() => { takeReceiver(); stopListening(); audio.stop() }} />
          <BarButton icon={CircleHelp} label={t(C.help)} data-hint={t(S.hints.help)} onClick={openHelp} />
          {ear && <BarButton icon={listening ? MicOff : Mic} label={t(S.speak)} data-hint={t(S.hints.speak)} name={listening ? t(S.endLong) : t(S.speakLong)} pressed={listening} onClick={speak} />}
        </div>
      </div>
      {help && <HelpDialog onClose={() => setHelp(false)} onCommand={run} />}
      {notice && (
        <Dialog title={t(S.micTitle)} onClose={() => { takeReceiver(); audio.stop(); setNotice(false) }}>
          <p className="mb-6">{micText}</p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button onClick={() => { takeReceiver(); audio.stop(); setNotice(false) }}>{t(C.cancel)}</Button>
            <Button variant="primary" onClick={() => { changeSettings({ micNoticeSeen: true }); setNotice(false); startListening() }}>{t(S.agree)}</Button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
