import { LogOut, Volume2 } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { say, useAudio } from '../audio/index.ts'
import { findVoice, onVoicesChange, voicesFor } from '../audio/engine.ts'
import { Button } from '../components/ui/Button.tsx'
import { Dialog } from '../components/ui/Dialog.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Choices, Panel, Toggle } from '../components/ui/bits.tsx'
import { students } from '../content/students.ts'
import { L, type Text } from '../content/types.ts'
import { C, tr, useT } from '../i18n/index.ts'
import { clearHistory, useRecord } from '../learning/record.ts'
import { canVibrate, vibrate } from '../services/haptics.ts'
import { changeSettings, RATES, sessionStore, useSettings, type Mode, type Settings } from '../state/settings.ts'
import { usePage } from '../voice/guide.ts'

const S = {
  intro: L('Your profile, language, voice, display and privacy. Changes are saved at once on this device.', 'तुमची माहिती, भाषा, आवाज, स्क्रीन आणि गोपनीयता. बदल लगेच या उपकरणावर जतन होतात.', 'तुम्हारी जानकारी, भाषा, आवाज़, स्क्रीन और निजता। बदलाव तुरंत इसी उपकरण पर सहेजे जाते हैं।'), saved: L('Saved: {x}.', 'जतन केले: {x}.', 'सहेजा: {x}।'),
  profile: L('My profile', 'माझी माहिती', 'मेरी जानकारी'), name: L('Name', 'नाव', 'नाम'), id: L('Student ID', 'विद्यार्थी क्रमांक', 'विद्यार्थी क्रमांक'), grade: L('Class', 'इयत्ता', 'कक्षा'), school: L('School', 'शाळा', 'स्कूल'), none: L('Not given', 'दिलेले नाही', 'नहीं दिया'), access: L('Accessibility profile', 'सुलभता माहिती', 'सुगमता जानकारी'), blind: L('Blind', 'अंध', 'दृष्टिहीन'), sighted: L('Non-blind', 'अंध नाही', 'दृष्टिहीन नहीं'), unset: L('Not specified', 'नमूद नाही', 'नहीं बताया'), askTeacher: L('Your teacher sets these details. Ask them if something is wrong.', 'ही माहिती शिक्षक भरतात. काही चुकीचे असल्यास त्यांना सांगा.', 'यह जानकारी शिक्षक भरते हैं। कुछ गलत हो तो उन्हें बताओ।'),
  voice: L('Voice and accessibility', 'आवाज आणि सुलभता', 'आवाज़ और सुगमता'), language: L('Language', 'भाषा', 'भाषा'), mode: L('How I use EchoShala', 'इकोशाला वापरण्याची पद्धत', 'इकोशाला चलाने का तरीका'), modeHint: L('This does not change TalkBack or VoiceOver. It only decides when EchoShala itself speaks.', 'याने टॉकबॅक किंवा व्हॉइसओव्हर बदलत नाही. इकोशाला स्वतः केव्हा बोलेल एवढेच ठरते.', 'इससे टॉकबैक या वॉइसओवर नहीं बदलता। केवल यह तय होता है कि इकोशाला खुद कब बोलेगा।'),
  modes: { reader: L('With a screen reader', 'स्क्रीन रीडरसह', 'स्क्रीन रीडर के साथ'), voice: L('Speak everything: tap to hear, tap again to use', 'सर्व बोला: टॅप करून ऐका, पुन्हा टॅप करून वापरा', 'सब बोलो: टैप करके सुनो, फिर टैप करके चलाओ'), visual: L('I can see the screen', 'मला स्क्रीन दिसते', 'मुझे स्क्रीन दिखती है') } satisfies Record<Mode, Text>,
  guidance: L('EchoShala’s spoken guidance', 'इकोशालाचे बोलून मार्गदर्शन', 'इकोशाला का बोलकर मार्गदर्शन'), guidanceHint: L('Introduces pages and explains what to do. This is not your phone’s screen reader.', 'पानांची ओळख करून देते आणि काय करायचे ते सांगते. हा फोनचा स्क्रीन रीडर नाही.', 'पृष्ठों का परिचय देता है और बताता है कि क्या करना है। यह फ़ोन का स्क्रीन रीडर नहीं है।'), focus: L('Navigation help', 'फिरताना मदत', 'नेविगेशन में मदद'), focusHint: L('Says the name of each control as you move with a keyboard.', 'कीबोर्डने फिरताना प्रत्येक बटणाचे नाव सांगते.', 'कीबोर्ड से चलते समय हर बटन का नाम बताता है।'), readerOff: L('Your screen reader does this now.', 'हे काम आता तुमचा स्क्रीन रीडर करतो.', 'यह काम अभी तुम्हारा स्क्रीन रीडर करता है।'),
  gRate: L('Guidance speed', 'मार्गदर्शनाचा वेग', 'मार्गदर्शन की गति'), lRate: L('Lesson speed', 'धड्याचा वेग', 'पाठ की गति'), chooseVoice: L('Voice', 'आवाज', 'आवाज़'), test: L('Test the voice', 'आवाज तपासा', 'आवाज़ जाँचो'), testText: L('This is how EchoShala sounds.', 'इकोशालाचा आवाज असा आहे.', 'इकोशाला की आवाज़ ऐसी है।'),
  sub: L('This device has no Marathi voice, so a Hindi voice reads Marathi. For better speech, add Marathi in your phone’s text-to-speech settings.', 'या उपकरणावर मराठी आवाज नाही, म्हणून हिंदी आवाज मराठी वाचतो. चांगल्या उच्चारासाठी फोनच्या टेक्स्ट-टू-स्पीच सेटिंगमध्ये मराठी जोडा.', 'इस उपकरण पर मराठी आवाज़ नहीं है, इसलिए हिन्दी आवाज़ मराठी पढ़ती है। बेहतर उच्चारण के लिए फ़ोन की टेक्स्ट-टू-स्पीच सेटिंग में मराठी जोड़ो।'), noVoice: L('This device has no voice for this language. Add one in your phone’s text-to-speech settings.', 'या उपकरणावर या भाषेचा आवाज नाही. फोनच्या टेक्स्ट-टू-स्पीच सेटिंगमध्ये तो जोडा.', 'इस उपकरण पर इस भाषा की आवाज़ नहीं है। फ़ोन की टेक्स्ट-टू-स्पीच सेटिंग में उसे जोड़ो।'),
  haptics: L('Vibration', 'कंपन', 'कंपन'), hapticsHint: L('A small extra. Everything is also spoken.', 'फक्त जोड म्हणून. सर्व काही बोलूनही सांगितले जाते.', 'केवल एक सहारा। सब कुछ बोलकर भी बताया जाता है।'), noHaptics: L('This device or browser cannot vibrate.', 'हे उपकरण किंवा ब्राउझर कंपन करू शकत नाही.', 'यह उपकरण या ब्राउज़र कंपन नहीं कर सकता।'),
  display: L('Display', 'स्क्रीन', 'स्क्रीन'), theme: L('Theme', 'थीम', 'थीम'), themes: { system: L('Same as device', 'उपकरणाप्रमाणे', 'उपकरण जैसा'), light: L('Light', 'उजळ', 'उजला'), dark: L('Dark', 'गडद', 'गहरा') }, text: L('Text size', 'अक्षरांचा आकार', 'अक्षरों का आकार'), texts: { normal: L('Normal', 'सामान्य', 'सामान्य'), large: L('Large', 'मोठा', 'बड़ा'), largest: L('Largest', 'सर्वांत मोठा', 'सबसे बड़ा') }, motion: L('Reduce animation', 'हालचाल कमी करा', 'हलचल कम करो'),
  storage: L('Saved lessons', 'जतन केलेले धडे', 'सहेजे हुए पाठ'), manage: L('Manage offline lessons', 'ऑफलाइन धडे व्यवस्थापित करा', 'ऑफ़लाइन पाठ सँभालो'),
  privacy: L('Privacy', 'गोपनीयता', 'निजता'), hear: L('Hear this section', 'हा भाग ऐका', 'यह भाग सुनो'),
  p: [
    L('What is recorded: the lessons you open, your answers, the help you use, and your feedback. It stays in this browser on this device.', 'काय नोंदवले जाते: तुम्ही उघडलेले धडे, तुमची उत्तरे, घेतलेली मदत आणि तुमचा अभिप्राय. हे या उपकरणावरील ब्राउझरमध्येच राहते.', 'क्या दर्ज होता है: जो पाठ खोलते हो, तुम्हारे उत्तर, ली गई मदद और तुम्हारी राय। यह इसी उपकरण के ब्राउज़र में रहता है।'),
    L('What may be shared later: when EchoShala has a server, your teacher may see your progress, strengths, and ideas that need support. Nothing is shared now.', 'पुढे काय पाठवले जाऊ शकते: इकोशालाचा सर्व्हर तयार झाल्यावर तुमची प्रगती, बलस्थाने आणि मदत हवी असलेल्या कल्पना शिक्षकांना दिसू शकतात. आत्ता काहीही पाठवले जात नाही.', 'आगे क्या साझा हो सकता है: इकोशाला का सर्वर बनने पर शिक्षक तुम्हारी प्रगति, मज़बूत बातें और मदद वाली बातें देख सकते हैं। अभी कुछ भी साझा नहीं होता।'),
    L('Your voice: EchoShala listens only after you press Speak, and does not keep recordings. Your browser may send the sound to the company that makes it, to turn speech into text.', 'तुमचा आवाज: बोला दाबल्यावरच इकोशाला ऐकते, आणि रेकॉर्डिंग ठेवत नाही. बोलण्याचे अक्षरांत रूपांतर करण्यासाठी ब्राउझर आवाज त्याच्या कंपनीकडे पाठवू शकतो.', 'तुम्हारी आवाज़: बोलो दबाने पर ही इकोशाला सुनता है, और रिकॉर्डिंग नहीं रखता। बोली को अक्षरों में बदलने के लिए ब्राउज़र आवाज़ अपनी कंपनी को भेज सकता है।'),
    L('Reading aloud: some device voices send the text to the company that makes the voice.', 'वाचून दाखवणे: काही आवाज मजकूर तो आवाज बनवणाऱ्या कंपनीकडे पाठवतात.', 'पढ़कर सुनाना: कुछ आवाज़ें पाठ को आवाज़ बनाने वाली कंपनी को भेजती हैं।'),
    L('There are no advertisements and no tracking tools in EchoShala.', 'इकोशालामध्ये जाहिराती किंवा माग ठेवणारी साधने नाहीत.', 'इकोशाला में विज्ञापन या निगरानी के साधन नहीं हैं।'),
    L('Anyone who uses this browser can open this demonstration, so do not enter private details.', 'हा ब्राउझर वापरणारे कोणीही हे प्रात्यक्षिक उघडू शकते, म्हणून खासगी माहिती लिहू नका.', 'इस ब्राउज़र को चलाने वाला कोई भी यह प्रदर्शन खोल सकता है, इसलिए निजी जानकारी मत लिखो।'),
  ],
  micNow: L('Voice input is off now.', 'आवाज इनपुट आत्ता बंद आहे.', 'आवाज़ इनपुट अभी बंद है।'), micOn: L('Voice input is on now.', 'आवाज इनपुट आत्ता सुरू आहे.', 'आवाज़ इनपुट अभी चालू है।'),
  clear: L('Delete my learning record', 'माझ्या शिकण्याच्या नोंदी पुसून टाका', 'मेरा सीखने का रिकॉर्ड मिटाओ'), clearText: L('This deletes your progress, answers and bookmarks from this device. It cannot be undone. Saved lessons stay.', 'यामुळे तुमची प्रगती, उत्तरे आणि बुकमार्क या उपकरणावरून पुसले जातील. हे परत आणता येणार नाही. जतन केलेले धडे राहतील.', 'इससे तुम्हारी प्रगति, उत्तर और बुकमार्क इस उपकरण से मिट जाएँगे। यह वापस नहीं हो सकता। सहेजे हुए पाठ रहेंगे।'), yes: L('Delete', 'पुसून टाका', 'मिटाओ'), cleared: L('Your learning record was deleted.', 'तुमच्या नोंदी पुसल्या.', 'तुम्हारा रिकॉर्ड मिटा दिया।'),
  notCleared: L('The record could not be deleted. Clear this site’s data in your browser settings.', 'नोंदी पुसता आल्या नाहीत. ब्राउझरच्या सेटिंगमध्ये या साइटची माहिती पुसा.', 'रिकॉर्ड मिटाया नहीं जा सका। ब्राउज़र की सेटिंग में इस साइट का डेटा मिटाओ।'),
  out: L('Sign out', 'साइन आउट', 'साइन आउट'), a: [L('Change language, voice, speed, theme or text size.', 'भाषा, आवाज, वेग, थीम किंवा अक्षरांचा आकार बदला.', 'भाषा, आवाज़, गति, थीम या अक्षरों का आकार बदलो।'), L('Hear the privacy information.', 'गोपनीयतेची माहिती ऐका.', 'निजता की जानकारी सुनो।'), L('Sign out at the end of the page.', 'पानाच्या शेवटी साइन आउट करा.', 'पृष्ठ के अंत में साइन आउट करो।')],
}
export function SettingsPage() {
  const t = useT()
  const s = useSettings()
  const r = useRecord()
  const listening = useAudio().status === 'listening'
  const student = students.find((x) => x.id === r.studentId)!
  const [clearing, setClearing] = useState(false)
  usePage({ view: 'settings', title: t(C.settings), intro: t(S.intro), actions: S.a.map((a) => t(a)), commands: {} })
  const match = useSyncExternalStore(onVoicesChange, () => findVoice(s.language).match)
  const voices = voicesFor(s.language)
  /** Applies a change, then confirms it in the voice and language now in force. */
  const set = (changes: Partial<Settings>, name: Text) => { changeSettings(changes); say('feedback', tr(S.saved, { x: tr(name) })) }
  const rates = RATES.map((x): [number, string] => [x, `${x}×`])
  const names = <K extends string>(o: Record<K, Text>) => (Object.entries(o) as [K, Text][]).map(([k, v]): [K, string] => [k, t(v)])
  const rows: [Text, string][] = [[S.name, t(student.name)], [S.id, student.id], [S.grade, student.grade], [S.school, student.school || t(S.none)], [S.access, t(student.accessibility === 'Blind' ? S.blind : student.accessibility === 'Non-blind' ? S.sighted : S.unset)]]
  const reader = s.mode === 'reader'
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
          <Toggle label={t(S.haptics)} hint={t(canVibrate ? S.hapticsHint : S.noHaptics)} checked={s.haptics && canVibrate} disabled={!canVibrate} onChange={(haptics) => { set({ haptics }, S.haptics); vibrate('double') }} />
        </div></Panel>
        <Panel title={t(S.profile)}><dl className="divide-y divide-line">{rows.map(([k, v]) => <div key={k.en} className="flex flex-wrap justify-between gap-x-4 py-2.5"><dt className="text-muted">{t(k)}</dt><dd className="font-medium">{v}</dd></div>)}</dl><p className="mt-3 text-sm text-muted">{t(S.askTeacher)}</p></Panel>
        <Panel title={t(S.display)}><div className="space-y-6"><Choices legend={t(S.theme)} value={s.theme} options={names(S.themes)} onChange={(theme) => set({ theme }, S.theme)} /><Choices legend={t(S.text)} value={s.textSize} options={names(S.texts)} onChange={(textSize) => set({ textSize }, S.text)} /><Toggle label={t(S.motion)} checked={s.reduceMotion} onChange={(reduceMotion) => set({ reduceMotion }, S.motion)} /></div></Panel>
        <Panel title={t(S.privacy)} className="lg:col-span-2"><Button className="mb-4" onClick={() => say('explain', [t(S.micNow), ...S.p.map((x) => t(x))].join(' '))}><Volume2 aria-hidden className="size-5" />{t(S.hear)}</Button><ul className="list-disc space-y-3 pl-5"><li>{t(listening ? S.micOn : S.micNow)}</li>{S.p.map((x) => <li key={x.en}>{t(x)}</li>)}</ul><Button variant="danger" className="mt-6" onClick={() => { setClearing(true); say('explain', t(S.clearText)) }}>{t(S.clear)}</Button></Panel>
        <Panel title={t(S.storage)}><Link to="/offline" className="inline-flex min-h-12 items-center font-medium text-link underline">{t(S.manage)}</Link></Panel>
        <div className="self-center"><Button onClick={() => sessionStore.set(null)}><LogOut aria-hidden className="size-5" />{t(S.out)}</Button></div>
      </div>
      {clearing && <Dialog title={t(S.clear)} onClose={() => setClearing(false)}><p className="mb-6">{t(S.clearText)}</p><div className="flex flex-wrap justify-end gap-3"><Button onClick={() => setClearing(false)}>{t(C.cancel)}</Button><Button variant="danger" onClick={() => { setClearing(false); void clearHistory().then(() => say('feedback', t(S.cleared)), () => say('feedback', t(S.notCleared))) }}>{t(S.yes)}</Button></div></Dialog>}
    </>
  )
}
