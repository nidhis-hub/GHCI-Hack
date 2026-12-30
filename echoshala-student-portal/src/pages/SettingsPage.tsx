import { LogOut, Volume2 } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { say, useAudio } from '../audio/index.ts'
import { findVoice, onVoicesChange, voicesFor } from '../audio/engine.ts'
import { Button } from '../components/ui/Button.tsx'
import { Dialog } from '../components/ui/Dialog.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Choices, Panel, Toggle } from '../components/ui/bits.tsx'
import { L, type Text } from '../content/types.ts'
import { C, tr, useT } from '../i18n/index.ts'
import { forgetRecord, getPending, usePending } from '../learning/record.ts'
import { canVibrate, vibrate } from '../services/haptics.ts'
import { signOut, sync } from '../services/sync.ts'
import { useStore } from '../state/createStore.ts'
import { changeSettings, RATES, sessionStore, useSettings, type Mode, type Settings } from '../state/settings.ts'
import { usePage } from '../voice/guide.ts'

const S = {
  intro: L('Your profile, language, voice, display and privacy. Changes are saved at once, and follow you to other devices.', 'तुमची माहिती, भाषा, आवाज, स्क्रीन आणि गोपनीयता. बदल लगेच जतन होतात आणि दुसऱ्या उपकरणावरही मिळतात.', 'तुम्हारी जानकारी, भाषा, आवाज़, स्क्रीन और निजता। बदलाव तुरंत सहेजे जाते हैं और दूसरे उपकरण पर भी मिलते हैं।'), saved: L('Saved: {x}.', 'जतन केले: {x}.', 'सहेजा: {x}।'),
  profile: L('My profile', 'माझी माहिती', 'मेरी जानकारी'), name: L('Name', 'नाव', 'नाम'), id: L('Student ID', 'विद्यार्थी क्रमांक', 'विद्यार्थी क्रमांक'), grade: L('Class', 'इयत्ता', 'कक्षा'), none: L('Not given', 'दिलेले नाही', 'नहीं दिया'), access: L('Accessibility profile', 'सुलभता माहिती', 'सुगमता जानकारी'), blind: L('Blind', 'अंध', 'दृष्टिहीन'), sighted: L('Non-blind', 'अंध नाही', 'दृष्टिहीन नहीं'), unset: L('Not specified', 'नमूद नाही', 'नहीं बताया'), askTeacher: L('Your teacher sets these details. Ask them if something is wrong.', 'ही माहिती शिक्षक भरतात. काही चुकीचे असल्यास त्यांना सांगा.', 'यह जानकारी शिक्षक भरते हैं। कुछ गलत हो तो उन्हें बताओ।'),
  voice: L('Voice and accessibility', 'आवाज आणि सुलभता', 'आवाज़ और सुगमता'), language: L('Language', 'भाषा', 'भाषा'), mode: L('How I use EchoShala', 'इकोशाला वापरण्याची पद्धत', 'इकोशाला चलाने का तरीका'), modeHint: L('This does not change TalkBack or VoiceOver. It only decides when EchoShala itself speaks.', 'याने टॉकबॅक किंवा व्हॉइसओव्हर बदलत नाही. इकोशाला स्वतः केव्हा बोलेल एवढेच ठरते.', 'इससे टॉकबैक या वॉइसओवर नहीं बदलता। केवल यह तय होता है कि इकोशाला खुद कब बोलेगा।'),
  modes: { reader: L('With a screen reader', 'स्क्रीन रीडरसह', 'स्क्रीन रीडर के साथ'), voice: L('Speak everything: tap to hear, tap again to use', 'सर्व बोला: टॅप करून ऐका, पुन्हा टॅप करून वापरा', 'सब बोलो: टैप करके सुनो, फिर टैप करके चलाओ'), visual: L('I can see the screen', 'मला स्क्रीन दिसते', 'मुझे स्क्रीन दिखती है') } satisfies Record<Mode, Text>,
  guidance: L('EchoShala’s spoken guidance', 'इकोशालाचे बोलून मार्गदर्शन', 'इकोशाला का बोलकर मार्गदर्शन'), guidanceHint: L('Introduces pages and explains what to do. This is not your phone’s screen reader.', 'पानांची ओळख करून देते आणि काय करायचे ते सांगते. हा फोनचा स्क्रीन रीडर नाही.', 'पृष्ठों का परिचय देता है और बताता है कि क्या करना है। यह फ़ोन का स्क्रीन रीडर नहीं है।'), focus: L('Navigation help', 'फिरताना मदत', 'नेविगेशन में मदद'), focusHint: L('Says the name of each control as you move with a keyboard.', 'कीबोर्डने फिरताना प्रत्येक बटणाचे नाव सांगते.', 'कीबोर्ड से चलते समय हर बटन का नाम बताता है।'), readerOff: L('Your screen reader does this now.', 'हे काम आता तुमचा स्क्रीन रीडर करतो.', 'यह काम अभी तुम्हारा स्क्रीन रीडर करता है।'),
  gRate: L('Guidance speed', 'मार्गदर्शनाचा वेग', 'मार्गदर्शन की गति'), lRate: L('Lesson speed', 'धड्याचा वेग', 'पाठ की गति'), chooseVoice: L('Voice', 'आवाज', 'आवाज़'), test: L('Test the voice', 'आवाज तपासा', 'आवाज़ जाँचो'), testText: L('This is how EchoShala sounds.', 'इकोशालाचा आवाज असा आहे.', 'इकोशाला की आवाज़ ऐसी है।'),
  sub: L('This device has no Marathi voice, so a Hindi voice reads Marathi. For better speech, add Marathi in your phone’s text-to-speech settings.', 'या उपकरणावर मराठी आवाज नाही, म्हणून हिंदी आवाज मराठी वाचतो. चांगल्या उच्चारासाठी फोनच्या टेक्स्ट-टू-स्पीच सेटिंगमध्ये मराठी जोडा.', 'इस उपकरण पर मराठी आवाज़ नहीं है, इसलिए हिन्दी आवाज़ मराठी पढ़ती है। बेहतर उच्चारण के लिए फ़ोन की टेक्स्ट-टू-स्पीच सेटिंग में मराठी जोड़ो।'), noVoice: L('This device has no voice for this language. Add one in your phone’s text-to-speech settings.', 'या उपकरणावर या भाषेचा आवाज नाही. फोनच्या टेक्स्ट-टू-स्पीच सेटिंगमध्ये तो जोडा.', 'इस उपकरण पर इस भाषा की आवाज़ नहीं है। फ़ोन की टेक्स्ट-टू-स्पीच सेटिंग में उसे जोड़ो।'),
  sounds: L('Exploring sounds', 'शोधण्याचे आवाज', 'खोजने की आवाज़ें'), soundsHint: L('Short sounds that say what is under your finger. Part names are still spoken.', 'बोटाखाली काय आहे ते सांगणारे छोटे आवाज. भागांची नावे तरीही बोलली जातात.', 'उँगली के नीचे क्या है, यह बताने वाली छोटी आवाज़ें। भागों के नाम फिर भी बोले जाते हैं।'),
  haptics: L('Vibration', 'कंपन', 'कंपन'), hapticsHint: L('A small extra. Everything is also spoken.', 'फक्त जोड म्हणून. सर्व काही बोलूनही सांगितले जाते.', 'केवल एक सहारा। सब कुछ बोलकर भी बताया जाता है।'), noHaptics: L('This device or browser cannot vibrate.', 'हे उपकरण किंवा ब्राउझर कंपन करू शकत नाही.', 'यह उपकरण या ब्राउज़र कंपन नहीं कर सकता।'),
  display: L('Display', 'स्क्रीन', 'स्क्रीन'), theme: L('Theme', 'थीम', 'थीम'), themes: { system: L('Same as device', 'उपकरणाप्रमाणे', 'उपकरण जैसा'), light: L('Light', 'उजळ', 'उजला'), dark: L('Dark', 'गडद', 'गहरा') }, text: L('Text size', 'अक्षरांचा आकार', 'अक्षरों का आकार'), texts: { normal: L('Normal', 'सामान्य', 'सामान्य'), large: L('Large', 'मोठा', 'बड़ा'), largest: L('Largest', 'सर्वांत मोठा', 'सबसे बड़ा') }, motion: L('Reduce animation', 'हालचाल कमी करा', 'हलचल कम करो'),
  storage: L('Saved lessons', 'जतन केलेले धडे', 'सहेजे हुए पाठ'), manage: L('Manage offline lessons', 'ऑफलाइन धडे व्यवस्थापित करा', 'ऑफ़लाइन पाठ सँभालो'),
  privacy: L('Privacy', 'गोपनीयता', 'निजता'), hear: L('Hear this section', 'हा भाग ऐका', 'यह भाग सुनो'),
  p: [
    L('What is recorded: the lessons you open, your answers, the help you use, your questions, and your feedback. It is kept on this device and on EchoShala’s server.', 'काय नोंदवले जाते: तुम्ही उघडलेले धडे, तुमची उत्तरे, घेतलेली मदत, तुमचे प्रश्न आणि तुमचा अभिप्राय. हे या उपकरणावर आणि इकोशालाच्या सर्व्हरवर ठेवले जाते.', 'क्या दर्ज होता है: जो पाठ खोलते हो, तुम्हारे उत्तर, ली गई मदद, तुम्हारे प्रश्न और तुम्हारी राय। यह इस उपकरण पर और इकोशाला के सर्वर पर रखा जाता है।'),
    L('Who sees it: your own teachers see your progress, the ideas that need support, and your questions. Other students see nothing.', 'हे कोण पाहते: तुमची प्रगती, मदत हवी असलेल्या कल्पना आणि तुमचे प्रश्न तुमच्या शिक्षकांना दिसतात. इतर विद्यार्थ्यांना काहीही दिसत नाही.', 'इसे कौन देखता है: तुम्हारी प्रगति, मदद वाली बातें और तुम्हारे प्रश्न तुम्हारे शिक्षक देखते हैं। दूसरे विद्यार्थियों को कुछ नहीं दिखता।'),
    L('Your questions: a computer program may look for the answer in your approved lesson. It gets your question, but not your name or student ID.', 'तुमचे प्रश्न: मंजूर धड्यात उत्तर शोधण्यासाठी संगणक प्रणाली वापरली जाऊ शकते. तिला तुमचा प्रश्न मिळतो, पण नाव किंवा विद्यार्थी क्रमांक मिळत नाही.', 'तुम्हारे प्रश्न: मंज़ूर पाठ में उत्तर ढूँढने के लिए कंप्यूटर प्रोग्राम इस्तेमाल हो सकता है। उसे तुम्हारा प्रश्न मिलता है, पर नाम या विद्यार्थी क्रमांक नहीं।'),
    L('Your voice: EchoShala listens only after you press Speak, and does not keep recordings. To turn speech into text, the sound goes to a speech service, or to the company that makes your browser.', 'तुमचा आवाज: बोला दाबल्यावरच इकोशाला ऐकते, आणि रेकॉर्डिंग ठेवत नाही. बोलण्याचे अक्षरांत रूपांतर करण्यासाठी आवाज त्या सेवेकडे किंवा ब्राउझर बनवणाऱ्या कंपनीकडे जातो.', 'तुम्हारी आवाज़: बोलो दबाने पर ही इकोशाला सुनता है, और रिकॉर्डिंग नहीं रखता। बोली को अक्षरों में बदलने के लिए आवाज़ उस सेवा को या ब्राउज़र बनाने वाली कंपनी को जाती है।'),
    L('Reading aloud: some device voices send the text to the company that makes the voice.', 'वाचून दाखवणे: काही आवाज मजकूर तो आवाज बनवणाऱ्या कंपनीकडे पाठवतात.', 'पढ़कर सुनाना: कुछ आवाज़ें पाठ को आवाज़ बनाने वाली कंपनी को भेजती हैं।'),
    L('There are no advertisements and no tracking tools in EchoShala.', 'इकोशालामध्ये जाहिराती किंवा माग ठेवणारी साधने नाहीत.', 'इकोशाला में विज्ञापन या निगरानी के साधन नहीं हैं।'),
    L('If you share this device, sign out when you finish. That also removes your record from the device, once it has been sent.', 'हे उपकरण इतर कोणी वापरत असेल तर काम झाल्यावर साइन आउट करा. नोंदी पाठवून झाल्या की त्या उपकरणावरूनही काढल्या जातात.', 'यह उपकरण कोई और भी चलाता हो तो काम के बाद साइन आउट करो। रिकॉर्ड भेजे जाने के बाद उपकरण से भी हटा दिया जाता है।'),
  ],
  micNow: L('Voice input is off now.', 'आवाज इनपुट आत्ता बंद आहे.', 'आवाज़ इनपुट अभी बंद है।'), micOn: L('Voice input is on now.', 'आवाज इनपुट आत्ता सुरू आहे.', 'आवाज़ इनपुट अभी चालू है।'),
  clear: L('Remove my record from this device', 'माझ्या नोंदी या उपकरणावरून काढा', 'मेरा रिकॉर्ड इस उपकरण से हटाओ'), clearText: L('This removes your progress, answers and questions from this device and signs you out. What the server has already received stays there, and comes back when you sign in again. To have it deleted there too, ask your teacher.', 'यामुळे तुमची प्रगती, उत्तरे आणि प्रश्न या उपकरणावरून काढले जातील आणि तुम्ही साइन आउट व्हाल. सर्व्हरवर पोहोचलेली माहिती तिथेच राहते आणि पुन्हा साइन इन केल्यावर दिसते. ती तिथूनही काढायची असल्यास शिक्षकांना सांगा.', 'इससे तुम्हारी प्रगति, उत्तर और प्रश्न इस उपकरण से हट जाएँगे और तुम साइन आउट हो जाओगे। सर्वर तक पहुँची जानकारी वहीं रहती है और फिर साइन इन करने पर दिखती है। उसे वहाँ से भी हटाना हो तो शिक्षक से कहो।'), unsent: L('{n} things have not been sent yet. They would be lost.', '{n} नोंदी अजून पाठवलेल्या नाहीत. त्या नष्ट होतील.', '{n} रिकॉर्ड अभी भेजे नहीं गए हैं। वे मिट जाएँगे।'), yes: L('Remove and sign out', 'काढा आणि साइन आउट करा', 'हटाओ और साइन आउट करो'),
  notCleared: L('The record could not be removed. Clear this site’s data in your browser settings.', 'नोंदी काढता आल्या नाहीत. ब्राउझरच्या सेटिंगमध्ये या साइटची माहिती पुसा.', 'रिकॉर्ड हटाया नहीं जा सका। ब्राउज़र की सेटिंग में इस साइट का डेटा मिटाओ।'),
  outWait: L('Some of your work is not sent yet', 'तुमचे काही काम अजून पाठवलेले नाही', 'तुम्हारा कुछ काम अभी भेजा नहीं गया'), outText: L('{n} things are waiting. They stay on this device and are sent when you sign in here again.', '{n} नोंदी बाकी आहेत. त्या या उपकरणावर राहतील आणि तुम्ही इथे पुन्हा साइन इन केल्यावर पाठवल्या जातील.', '{n} रिकॉर्ड बाकी हैं। वे इस उपकरण पर रहेंगे और यहाँ फिर साइन इन करने पर भेजे जाएँगे।'),
  out: L('Sign out', 'साइन आउट', 'साइन आउट'), a: [L('Change language, voice, speed, theme or text size.', 'भाषा, आवाज, वेग, थीम किंवा अक्षरांचा आकार बदला.', 'भाषा, आवाज़, गति, थीम या अक्षरों का आकार बदलो।'), L('Hear the privacy information.', 'गोपनीयतेची माहिती ऐका.', 'निजता की जानकारी सुनो।'), L('Sign out at the end of the page.', 'पानाच्या शेवटी साइन आउट करा.', 'पृष्ठ के अंत में साइन आउट करो।')],
}
export function SettingsPage() {
  const t = useT()
  const s = useSettings()
  const pending = usePending()
  const listening = useAudio().status === 'listening'
  const student = useStore(sessionStore)
  const [clearing, setClearing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  /** What has been sent is removed from the device. What has not is kept for the next sign-in here. */
  async function leave(anyway: boolean) {
    // A second round sends what was done while the first was running.
    for (let i = 0; i < 2 && !anyway && (i === 0 || getPending()); i++) await sync()
    if (getPending() && !anyway) { setLeaving(true); say('explain', `${t(S.outWait)}. ${t(S.outText, { n: getPending() })}`); return }
    const sent = !getPending()
    // Signing out closes the record first, so nothing can write it back.
    await signOut()
    if (sent && student) await forgetRecord(student.id).catch(() => { /* Storage is blocked, so nothing was kept. */ })
  }
  async function clear() {
    setClearing(false)
    await signOut()
    await forgetRecord(student!.id).catch(() => say('feedback', t(S.notCleared)))
  }
  usePage({ view: 'settings', title: t(C.settings), intro: t(S.intro), actions: S.a.map((a) => t(a)), commands: {} })
  const match = useSyncExternalStore(onVoicesChange, () => findVoice(s.language).match)
  const voices = voicesFor(s.language)
  /** Applies a change, then confirms it in the voice and language now in force. */
  const set = (changes: Partial<Settings>, name: Text) => { changeSettings(changes); say('feedback', tr(S.saved, { x: tr(name) })) }
  const rates = RATES.map((x): [number, string] => [x, `${x}×`])
  const names = <K extends string>(o: Record<K, Text>) => (Object.entries(o) as [K, Text][]).map(([k, v]): [K, string] => [k, t(v)])
  const reader = s.mode === 'reader'
  if (!student) return null
  const rows: [Text, string][] = [[S.name, student.name], [S.id, student.code], [S.grade, student.grade?.replace(/\D/g, '') ?? t(S.none)], [S.access, t(student.accessibility === 'Blind' ? S.blind : student.accessibility === 'Non-blind' ? S.sighted : S.unset)]]
  return (
    <>
      <PageHeader view="settings" title={t(C.settings)} intro={t(S.intro)} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title={t(S.voice)} className="lg:row-span-2"><div className="space-y-6">
          <Choices legend={t(S.language)} value={s.language} options={[['mr', 'मराठी'], ['hi', 'हिन्दी'], ['en', 'English']]} onChange={(language) => set({ language }, S.language)} />
          <Choices legend={t(S.mode)} hint={t(S.modeHint)} value={s.mode ?? 'visual'} options={names(S.modes)} onChange={(mode) => set({ mode }, S.modes[mode])} />
          <div><Toggle label={t(S.guidance)} hint={t(reader ? S.readerOff : S.guidanceHint)} checked={s.guidance} disabled={reader} onChange={(guidance) => set({ guidance }, S.guidance)} /><Toggle label={t(S.focus)} hint={t(reader ? S.readerOff : S.focusHint)} checked={s.speakFocus} disabled={reader} onChange={(speakFocus) => set({ speakFocus }, S.focus)} /></div>
          <Choices legend={t(S.gRate)} value={s.guidanceRate} options={rates} onChange={(guidanceRate) => set({ guidanceRate }, S.gRate)} />
          <Choices legend={t(S.lRate)} value={s.lessonRate} options={rates} onChange={(lessonRate) => set({ lessonRate }, S.lRate)} />
          {voices.length > 1 && <Choices legend={t(S.chooseVoice)} value={findVoice(s.language).voice!.name} options={[...new Set(voices.map((v) => v.name))].slice(0, 6).map((v) => [v, v])} onChange={(v) => set({ voices: { ...s.voices, [s.language]: v } }, S.chooseVoice)} />}
          {match !== 'exact' && <p className="rounded-xl bg-warn-soft p-4">{t(match === 'substitute' ? S.sub : S.noVoice)}</p>}
          <Button onClick={() => say('explain', t(S.testText))}><Volume2 aria-hidden className="size-5" />{t(S.test)}</Button>
          <Toggle label={t(S.sounds)} hint={t(S.soundsHint)} checked={s.exploreSounds} onChange={(exploreSounds) => set({ exploreSounds }, S.sounds)} />
          <Toggle label={t(S.haptics)} hint={t(canVibrate ? S.hapticsHint : S.noHaptics)} checked={s.haptics && canVibrate} disabled={!canVibrate} onChange={(haptics) => { set({ haptics }, S.haptics); vibrate('double') }} />
        </div></Panel>
        <Panel title={t(S.profile)}><dl className="divide-y divide-line">{rows.map(([k, v]) => <div key={k.en} className="flex flex-wrap justify-between gap-x-4 py-2.5"><dt className="text-muted">{t(k)}</dt><dd className="font-medium">{v}</dd></div>)}</dl><p className="mt-3 text-sm text-muted">{t(S.askTeacher)}</p></Panel>
        <Panel title={t(S.display)}><div className="space-y-6"><Choices legend={t(S.theme)} value={s.theme} options={names(S.themes)} onChange={(theme) => set({ theme }, S.theme)} /><Choices legend={t(S.text)} value={s.textSize} options={names(S.texts)} onChange={(textSize) => set({ textSize }, S.text)} /><Toggle label={t(S.motion)} checked={s.reduceMotion} onChange={(reduceMotion) => set({ reduceMotion }, S.motion)} /></div></Panel>
        <Panel title={t(S.privacy)} className="lg:col-span-2"><Button className="mb-4" onClick={() => say('explain', [t(S.micNow), ...S.p.map((x) => t(x))].join(' '))}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button><ul className="list-disc space-y-3 pl-5"><li>{t(listening ? S.micOn : S.micNow)}</li>{S.p.map((x) => <li key={x.en}>{t(x)}</li>)}</ul><Button variant="danger" className="mt-6" onClick={() => { setClearing(true); say('explain', t(S.clearText)) }}>{t(S.clear)}</Button></Panel>
        <Panel title={t(S.storage)}><Link to="/offline" className="inline-flex min-h-12 items-center font-medium text-link underline">{t(S.manage)}</Link></Panel>
        <div className="self-center"><Button onClick={() => void leave(false)}><LogOut aria-hidden className="size-5" />{t(S.out)}</Button></div>
      </div>
      {clearing && <Dialog title={t(S.clear)} onClose={() => setClearing(false)}><p className="mb-6">{t(S.clearText)}{pending > 0 && <strong className="mt-3 block font-medium">{t(S.unsent, { n: pending })}</strong>}</p><div className="flex flex-wrap justify-end gap-3"><Button onClick={() => setClearing(false)}>{t(C.cancel)}</Button><Button variant="danger" onClick={() => void clear()}>{t(S.yes)}</Button></div></Dialog>}
      {leaving && <Dialog title={t(S.outWait)} onClose={() => setLeaving(false)}><p className="mb-6">{t(S.outText, { n: pending })}</p><div className="flex flex-wrap justify-end gap-3"><Button onClick={() => setLeaving(false)}>{t(C.cancel)}</Button><Button variant="primary" onClick={() => void leave(true)}>{t(S.out)}</Button></div></Dialog>}
    </>
  )
}
