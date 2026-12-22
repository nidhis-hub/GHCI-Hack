import { Eye, EyeOff, Hand, Headphones, Smartphone } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { audio, say, speech } from '../audio/index.ts'
import { AssistBar } from '../components/layout/AssistBar.tsx'
import { Button } from '../components/ui/Button.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { Logo } from '../components/ui/Logo.tsx'
import { L, type Language } from '../content/types.ts'
import { students } from '../content/students.ts'
import { C, useT } from '../i18n/index.ts'
import { changeSettings, sessionStore, useSettings, type Mode } from '../state/settings.ts'
import { greetNextPage, useGuideLayer, usePage } from '../voice/guide.ts'
import { PageHeader } from '../components/ui/PageHeader.tsx'

const S = {
  welcome: L('Welcome to EchoShala', 'इकोशालामध्ये स्वागत आहे', 'इकोशाला में स्वागत है'),
  welcomeIntro: L('Learn by hearing and touching. First, choose your language.', 'ऐकून आणि स्पर्शाने शिका. आधी तुमची भाषा निवडा.', 'सुनकर और छूकर सीखो। पहले अपनी भाषा चुनो।'),
  tap: L('Tap a choice once to hear it, and again to choose it.', 'पर्याय ऐकण्यासाठी एकदा टॅप करा, निवडण्यासाठी पुन्हा टॅप करा.', 'विकल्प सुनने के लिए एक बार टैप करो, चुनने के लिए फिर टैप करो।'),
  langAction: L('Press 1 for Marathi, 2 for Hindi or 3 for English.', 'मराठीसाठी 1, हिंदीसाठी 2 किंवा इंग्रजीसाठी 3 दाबा.', 'मराठी के लिए 1, हिन्दी के लिए 2 या अंग्रेज़ी के लिए 3 दबाओ।'),
  mode: L('How do you use your phone or computer?', 'तुम्ही फोन किंवा संगणक कसा वापरता?', 'फ़ोन या कंप्यूटर कैसे चलाना है?'),
  modeIntro: L('This decides who speaks, so that two voices never talk together. You can change it later in settings.', 'यावरून कोण बोलेल ते ठरते, म्हणजे दोन आवाज एकत्र येणार नाहीत. नंतर सेटिंग्जमध्ये बदलता येईल.', 'इससे तय होता है कि कौन बोलेगा, ताकि दो आवाज़ें साथ न आएँ। बाद में सेटिंग्स में बदल सकते हो।'),
  reader: L('I use TalkBack, VoiceOver or another screen reader', 'माझ्याकडे टॉकबॅक, व्हॉइसओव्हर किंवा दुसरा स्क्रीन रीडर आहे', 'मेरे पास टॉकबैक, वॉइसओवर या कोई और स्क्रीन रीडर है'), readerHint: L('Your screen reader speaks. EchoShala speaks only lessons and what you ask for.', 'तुमचा स्क्रीन रीडर बोलेल. इकोशाला फक्त धडे आणि तुम्ही मागितलेले बोलेल.', 'तुम्हारा स्क्रीन रीडर बोलेगा। इकोशाला केवल पाठ और जो तुम माँगो वही बोलेगा।'),
  voice: L('Please speak everything to me', 'मला सर्व काही बोलून सांगा', 'मुझे सब कुछ बोलकर बताओ'), voiceHint: L('Tap once to hear what something is. Tap it again to use it.', 'एकदा टॅप करून ते काय आहे ऐका. वापरण्यासाठी पुन्हा टॅप करा.', 'एक बार टैप करके सुनो कि वह क्या है। इस्तेमाल के लिए फिर टैप करो।'),
  visual: L('I can see the screen', 'मला स्क्रीन दिसते', 'मुझे स्क्रीन दिखती है'), visualHint: L('Normal taps, with spoken guidance that you can turn off.', 'नेहमीसारखे टॅप. बोलून मिळणारे मार्गदर्शन बंद करता येते.', 'सामान्य टैप। बोलने वाला मार्गदर्शन बंद कर सकते हो।'),
  modeAction: L('Press 1 for screen reader, 2 to have everything spoken, or 3 if you can see the screen.', 'स्क्रीन रीडरसाठी 1, सर्व बोलून हवे असल्यास 2, किंवा स्क्रीन दिसत असल्यास 3 दाबा.', 'स्क्रीन रीडर के लिए 1, सब बोलकर चाहिए तो 2, या स्क्रीन दिखती है तो 3 दबाओ।'),
  login: L('Sign in', 'साइन इन', 'साइन इन'),
  loginIntro: L('Enter your student ID, then your 4-digit PIN, then press Sign in.', 'तुमचा विद्यार्थी क्रमांक लिहा, मग 4 अंकी पिन लिहा, मग साइन इन दाबा.', 'अपना विद्यार्थी क्रमांक लिखो, फिर 4 अंकों का पिन लिखो, फिर साइन इन दबाओ।'),
  id: L('Student ID', 'विद्यार्थी क्रमांक', 'विद्यार्थी क्रमांक'), idHint: L('For example ES-01. You can type just the number, 01.', 'उदाहरणार्थ ES-01. फक्त 01 लिहिले तरी चालेल.', 'जैसे ES-01। केवल 01 लिखना भी चलेगा।'), pin: L('PIN', 'पिन', 'पिन'), pinHint: L('4 digits', '4 अंक', '4 अंक'),
  show: L('Show PIN', 'पिन दाखवा', 'पिन दिखाओ'), hide: L('Hide PIN', 'पिन लपवा', 'पिन छिपाओ'), count: L('{n} of 4 digits', '4 पैकी {n} अंक', '4 में से {n} अंक'),
  noId: L('I could not find that student ID. Check it with your teacher and type it again.', 'हा विद्यार्थी क्रमांक सापडला नाही. शिक्षकांकडून तपासा आणि पुन्हा लिहा.', 'यह विद्यार्थी क्रमांक नहीं मिला। शिक्षक से जाँचो और फिर लिखो।'), noPin: L('That PIN is not right. Type the 4 digits again.', 'हा पिन बरोबर नाही. 4 अंक पुन्हा लिहा.', 'यह पिन सही नहीं है। 4 अंक फिर लिखो।'),
  ok: L('You are signed in, {name}.', '{name}, तुम्ही साइन इन झालात.', '{name}, साइन इन हो गया।'),
  demo: L('Demonstration only', 'फक्त प्रात्यक्षिकासाठी', 'केवल प्रदर्शन के लिए'), demoText: L('These are made-up students, not real accounts. Nothing is sent anywhere.', 'हे काल्पनिक विद्यार्थी आहेत, खरी खाती नाहीत. माहिती कुठेही पाठवली जात नाही.', 'ये काल्पनिक विद्यार्थी हैं, असली खाते नहीं। जानकारी कहीं नहीं भेजी जाती।'), fill: L('Fill in {name}', '{name} ची माहिती भरा', '{name} की जानकारी भरो'), filled: L('Filled in. Now press Sign in.', 'माहिती भरली. आता साइन इन दाबा.', 'जानकारी भर दी। अब साइन इन दबाओ।'),
  need: L('Need help? Ask your teacher for your student ID and PIN. Press Help at the bottom to hear these steps again.', 'मदत हवी? विद्यार्थी क्रमांक आणि पिन शिक्षकांकडे मागा. या पायऱ्या पुन्हा ऐकण्यासाठी खाली मदत दाबा.', 'मदद चाहिए? शिक्षक से अपना क्रमांक और पिन माँगो। ये कदम फिर सुनने के लिए नीचे मदद दबाओ।'),
  change: L('Change language or voice', 'भाषा किंवा आवाज बदला', 'भाषा या आवाज़ बदलो'),
  a: [L('Type your student ID and PIN, then press Sign in.', 'विद्यार्थी क्रमांक आणि पिन लिहा, मग साइन इन दाबा.', 'विद्यार्थी क्रमांक और पिन लिखो, फिर साइन इन दबाओ।'), L('For this demonstration, press the button that fills in a made-up student.', 'या प्रात्यक्षिकासाठी काल्पनिक विद्यार्थ्याची माहिती भरणारे बटण दाबा.', 'इस प्रदर्शन के लिए काल्पनिक विद्यार्थी की जानकारी भरने वाला बटन दबाओ।')],
}
const languages: [Language, string][] = [['mr', 'मराठी'], ['hi', 'हिन्दी'], ['en', 'English']]
type Stage = 'language' | 'mode' | 'login'

function BigChoice({ n, title, hint, lang, icon, onClick }: { n: number; title: string; hint?: string; lang?: string; icon?: React.ReactNode; onClick: () => void }) {
  return (
    <li>
      <button type="button" lang={lang} onClick={onClick} className="flex min-h-20 w-full items-center gap-4 rounded-2xl border-2 border-control bg-surface px-5 py-4 text-left hover:border-link hover:bg-sky">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-lg font-semibold text-on-brand">{n}</span>
        <span className="flex-1"><span className="block text-lg font-medium text-heading">{title}</span>{hint && <span className="mt-0.5 block text-muted">{hint}</span>}</span>{icon}
      </button>
    </li>
  )
}
/** Number keys choose, so the whole first visit can be done without looking. */
function useNumberKeys(count: number, choose: (i: number) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= count && !(e.target as Element).closest('input, textarea, dialog')) choose(n - 1) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
}

function LanguageStage({ onDone }: { onDone: () => void }) {
  const t = useT()
  usePage({ view: 'language', title: t(S.welcome), intro: t(S.welcomeIntro), actions: [t(S.langAction)], commands: {} })
  // Before a language is known, the choice itself is offered in all three.
  useEffect(() => {
    audio.play({ channel: 'guidance', chunks: [...speech('इकोशालामध्ये स्वागत आहे. मराठीसाठी 1 दाबा.', 'mr'), ...speech('हिन्दी के लिए 2 दबाओ।', 'hi'), ...speech('Welcome to EchoShala. For English, press 3.', 'en')] })
  }, [])
  const choose = (i: number) => { changeSettings({ language: languages[i][0] }); onDone() }
  useNumberKeys(3, choose)
  useGuideLayer({ actions: [], commands: { one: () => choose(0), two: () => choose(1), three: () => choose(2) } })
  return <><PageHeader view="language" title={t(S.welcome)} intro={`${t(S.welcomeIntro)} ${t(S.tap)}`} /><ol className="space-y-4">{languages.map(([l, name], i) => <BigChoice key={l} n={i + 1} title={name} lang={l} onClick={() => choose(i)} />)}</ol></>
}
function ModeStage({ onDone }: { onDone: () => void }) {
  const t = useT()
  const spoken = `${t(S.modeIntro)} ${t(S.modeAction)} ${t(S.tap)}`
  usePage({ view: 'mode', title: t(S.mode), intro: spoken, actions: [t(S.modeAction)], commands: {} })
  const modes: [Mode, typeof S.reader, typeof S.reader, React.ReactNode][] = [
    ['reader', S.reader, S.readerHint, <Smartphone aria-hidden className="size-8 text-link" />], ['voice', S.voice, S.voiceHint, <Headphones aria-hidden className="size-8 text-link" />], ['visual', S.visual, S.visualHint, <Hand aria-hidden className="size-8 text-link" />],
  ]
  const choose = (i: number) => { changeSettings({ mode: modes[i][0] }); greetNextPage(`${t(modes[i][1])}.`); onDone() }
  useNumberKeys(3, choose)
  useGuideLayer({ actions: [], commands: { one: () => choose(0), two: () => choose(1), three: () => choose(2) } })
  return <><PageHeader view="mode" title={t(S.mode)} intro={`${t(S.modeIntro)} ${t(S.tap)}`} /><ol className="space-y-4">{modes.map(([m, title, hint, icon], i) => <BigChoice key={m} n={i + 1} title={t(title)} hint={t(hint)} icon={icon} onClick={() => choose(i)} />)}</ol></>
}

function SignIn({ onChange }: { onChange: () => void }) {
  const t = useT()
  const { mode } = useSettings()
  const [id, setId] = useState('')
  const [pin, setPin] = useState('')
  const [shown, setShown] = useState(false)
  const [error, setError] = useState<{ field: 'id' | 'pin'; text: string } | null>(null)
  usePage({ view: 'login', title: t(S.login), intro: t(S.loginIntro), actions: S.a.map((a) => t(a)), commands: {} })

  function submit(e: FormEvent) {
    e.preventDefault()
    const number = id.toUpperCase().replace(/[^0-9]/g, '').padStart(2, '0')
    const student = students.find((s) => s.id === `ES-${number}`)
    const wrong = !student ? { field: 'id' as const, text: t(S.noId) } : student.pin !== pin ? { field: 'pin' as const, text: t(S.noPin) } : null
    setError(wrong)
    if (wrong) {
      // Focus moves to the field, whose description now holds the error, so a screen reader reads it once.
      document.getElementById(`login-${wrong.field}`)?.focus()
      if (mode !== 'reader') say('feedback', wrong.text)
      return
    }
    greetNextPage(t(S.ok, { name: t(student!.name) }))
    sessionStore.set(student!.id)
  }
  const describedBy = (field: 'id' | 'pin') => `login-${field}-hint${error?.field === field ? ` login-${field}-error` : ''}`
  const errorLine = (field: 'id' | 'pin') => error?.field === field && <p id={`login-${field}-error`} className="mt-2 rounded-lg bg-bad-soft p-3 text-bad">{error.text}</p>
  return (
    <>
      <PageHeader view="login" title={t(S.login)} intro={t(S.loginIntro)} />
      <form noValidate onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="login-id" className="mb-1 block font-medium">{t(S.id)}</label><p id="login-id-hint" className="mb-1.5 text-sm text-muted">{t(S.idHint)}</p>
          <input id="login-id" className="field text-lg" autoComplete="username" autoCapitalize="characters" value={id} aria-invalid={error?.field === 'id'} aria-describedby={describedBy('id')} onChange={(e) => { setId(e.target.value); if (mode === 'voice') say('feedback', e.target.value.split('').join(' ')) }} />{errorLine('id')}
        </div>
        <div>
          <label htmlFor="login-pin" className="mb-1 block font-medium">{t(S.pin)}</label><p id="login-pin-hint" className="mb-1.5 text-sm text-muted">{t(S.pinHint)}</p>
          <div className="flex gap-2">
            <input id="login-pin" className="field text-lg" type={shown ? 'text' : 'password'} inputMode="numeric" maxLength={4} autoComplete="current-password" value={pin} aria-invalid={error?.field === 'pin'} aria-describedby={describedBy('pin')} onChange={(e) => { setPin(e.target.value); if (mode === 'voice') say('feedback', t(S.count, { n: e.target.value.length })) }} />
            <Button aria-label={t(shown ? S.hide : S.show)} onClick={() => setShown(!shown)}>{shown ? <EyeOff aria-hidden className="size-6" /> : <Eye aria-hidden className="size-6" />}</Button>
          </div>{errorLine('pin')}
        </div>
        <FlowButton type="submit" className="w-full">{t(S.login)}</FlowButton>
      </form>
      <section aria-label={t(S.demo)} className="mt-8 rounded-2xl bg-sky p-5">
        <h2 className="text-lg">{t(S.demo)}</h2><p className="mt-1 mb-3">{t(S.demoText)}</p>
        <div className="flex flex-wrap gap-3">{students.map((s) => <Button key={s.id} onClick={() => { setId(s.id); setPin(s.pin); setError(null); say('feedback', t(S.filled)) }}>{t(S.fill, { name: t(s.name) })}</Button>)}</div>
      </section>
      <p className="mt-6">{t(S.need)}</p>
      <Button variant="quiet" className="mt-3 px-0" onClick={onChange}>{t(S.change)}</Button>
    </>
  )
}

export function LoginPage() {
  const t = useT()
  const { mode } = useSettings()
  const [stage, setStage] = useState<Stage>(mode ? 'login' : 'language')
  const back = () => setStage(stage === 'login' ? 'mode' : 'language')
  useGuideLayer({ actions: [], commands: { back } })
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1fr_1.15fr]">
      <div aria-hidden className="relative hidden overflow-hidden bg-navy lg:block">
        <p className="absolute top-20 left-14 max-w-sm text-4xl leading-tight font-semibold text-white">{t(L('Science you can hear and touch', 'ऐकता आणि स्पर्श करता येणारे विज्ञान', 'विज्ञान, जिसे सुन और छू सको'))}</p>
        <svg viewBox="0 0 500 500" className="absolute -bottom-24 left-1/2 w-[130%] -translate-x-1/2">{[60, 110, 160, 210].map((r) => <circle key={r} cx="250" cy="400" r={r} fill="none" strokeWidth="22" className="stroke-cyan" opacity={0.75 - r / 340} />)}<circle cx="250" cy="400" r="22" className="fill-cyan" /></svg>
      </div>
      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-xl px-5 pt-8 pb-44 outline-none sm:pt-14">
        <div className="mb-8 flex items-center justify-between gap-4"><Logo width={150} />{stage !== 'language' && <Button variant="quiet" onClick={back}>{t(C.back)}</Button>}</div>
        {stage === 'language' ? <LanguageStage onDone={() => setStage('mode')} /> : stage === 'mode' ? <ModeStage onDone={() => setStage('login')} /> : <SignIn onChange={() => setStage('language')} />}
      </main>
      <AssistBar />
    </div>
  )
}
