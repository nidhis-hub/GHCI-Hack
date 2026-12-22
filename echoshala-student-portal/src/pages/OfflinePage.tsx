import { CloudOff, Download, Pause, Play, Trash2 } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { say } from '../audio/index.ts'
import { findVoice, onVoicesChange } from '../audio/engine.ts'
import { Button } from '../components/ui/Button.tsx'
import { buttonStyles } from '../components/ui/buttonStyles.ts'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Panel } from '../components/ui/bits.tsx'
import { approvedVersion, topics } from '../content/catalogue.ts'
import { L, type Topic } from '../content/types.ts'
import { C, formatDate, useT } from '../i18n/index.ts'
import { waitingToSync } from '../learning/model.ts'
import { useRecord } from '../learning/record.ts'
import { download, pauseDownload, removeDownload, useDownloads } from '../services/downloads.ts'
import { PARTS } from '../services/lessons.ts'
import { useOnline } from '../services/online.ts'
import { useSettings } from '../state/settings.ts'
import { usePage } from '../voice/guide.ts'

const S = {
  intro: L('Save lessons on this device, so you can learn without the internet. {n} of {all} are saved.', 'इंटरनेटशिवाय शिकण्यासाठी धडे या उपकरणावर जतन करा. {all} पैकी {n} जतन आहेत.', 'बिना इंटरनेट सीखने के लिए पाठ इस उपकरण पर सहेजो। {all} में से {n} सहेजे हैं।'),
  lessons: L('Lessons', 'धडे', 'पाठ'), size: L('{n} kilobytes', '{n} किलोबाइट', '{n} किलोबाइट'), updated: L('Lesson updated {d}', 'धडा अद्ययावत {d}', 'पाठ अपडेट {d}'), storage: L('Storage', 'साठवण', 'स्टोरेज'), used: L('Saved lessons use {n} kilobytes.', 'जतन केलेले धडे {n} किलोबाइट जागा घेतात.', 'सहेजे हुए पाठ {n} किलोबाइट जगह लेते हैं।'), free: L('About {n} megabytes are free for EchoShala.', 'इकोशालासाठी सुमारे {n} मेगाबाइट जागा मोकळी आहे.', 'इकोशाला के लिए लगभग {n} मेगाबाइट जगह खाली है।'),
  st: { none: L('Not downloaded', 'डाउनलोड नाही', 'डाउनलोड नहीं'), online: L('Online only: needs the internet', 'फक्त ऑनलाइन: इंटरनेट हवे', 'केवल ऑनलाइन: इंटरनेट चाहिए'), downloading: L('Downloading, part {n} of {all}', 'डाउनलोड होत आहे, भाग {n}, एकूण {all}', 'डाउनलोड हो रहा है, भाग {n}, कुल {all}'), paused: L('Paused, {n} of {all} parts saved', 'थांबले, {all} पैकी {n} भाग जतन', 'रुका हुआ, {all} में से {n} भाग सहेजे'), downloaded: L('Downloaded', 'डाउनलोड झाले', 'डाउनलोड हो गया'), failed: L('Download stopped. Check the internet and try again.', 'डाउनलोड थांबले. इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.', 'डाउनलोड रुक गया। इंटरनेट जाँचो और फिर कोशिश करो।') },
  get: L('Download: {x}', 'डाउनलोड करा: {x}', 'डाउनलोड करो: {x}'), pause: L('Pause download: {x}', 'डाउनलोड थांबवा: {x}', 'डाउनलोड रोको: {x}'), resume: L('Resume download: {x}', 'डाउनलोड पुढे चालू: {x}', 'डाउनलोड जारी रखो: {x}'), remove: L('Remove: {x}', 'काढून टाका: {x}', 'हटाओ: {x}'), open: L('Open: {x}', 'उघडा: {x}', 'खोलो: {x}'),
  bGet: L('Download', 'डाउनलोड', 'डाउनलोड'), bRemove: L('Remove', 'काढून टाका', 'हटाओ'), bOpen: L('Open', 'उघडा', 'खोलो'),
  started: L('Downloading {x}.', '{x} डाउनलोड होत आहे.', '{x} डाउनलोड हो रहा है।'), ready: L('{x} is saved. You can open it without the internet.', '{x} जतन झाला. तो इंटरनेटशिवाय उघडता येईल.', '{x} सहेज लिया गया। इसे बिना इंटरनेट खोल सकते हो।'), removed: L('{x} was removed. Your progress is kept.', '{x} काढून टाकला. तुमची प्रगती कायम आहे.', '{x} हटा दिया। तुम्हारी प्रगति बनी हुई है।'), paused: L('Download paused.', 'डाउनलोड थांबले.', 'डाउनलोड रुका।'),
  voice: L('Reading aloud offline', 'ऑफलाइन वाचन', 'ऑफ़लाइन पढ़कर सुनाना'), vLocal: L('The voice for your language is on this device, so lessons can be read aloud offline.', 'तुमच्या भाषेचा आवाज या उपकरणावर आहे, म्हणून धडे ऑफलाइनही ऐकता येतात.', 'तुम्हारी भाषा की आवाज़ इस उपकरण पर है, इसलिए पाठ ऑफ़लाइन भी सुन सकते हो।'), vRemote: L('The voice for your language needs the internet. Offline, a screen reader can still read the lesson.', 'तुमच्या भाषेच्या आवाजाला इंटरनेट लागते. ऑफलाइन असताना स्क्रीन रीडर धडा वाचू शकतो.', 'तुम्हारी भाषा की आवाज़ को इंटरनेट चाहिए। ऑफ़लाइन में स्क्रीन रीडर पाठ पढ़ सकता है।'), vNone: L('No voice for your language was found. Add one in your phone’s text-to-speech settings.', 'तुमच्या भाषेचा आवाज सापडला नाही. फोनच्या टेक्स्ट-टू-स्पीच सेटिंगमध्ये तो जोडा.', 'तुम्हारी भाषा की आवाज़ नहीं मिली। फ़ोन की टेक्स्ट-टू-स्पीच सेटिंग में उसे जोड़ो।'),
  noAudio: L('Lessons are read by your device’s voice, so there are no audio files to save.', 'धडे तुमच्या उपकरणाच्या आवाजात वाचले जातात, म्हणून जतन करायला आवाजाच्या फाइल नाहीत.', 'पाठ तुम्हारे उपकरण की आवाज़ में पढ़े जाते हैं, इसलिए सहेजने के लिए ऑडियो फ़ाइलें नहीं हैं।'),
  sync: L('Sync', 'सिंक', 'सिंक'), pending: L('Sync pending: {n} progress records are saved only on this device. There is no server yet, so they are not sent anywhere and will not appear on another phone.', 'सिंक बाकी: प्रगतीच्या {n} नोंदी फक्त या उपकरणावर आहेत. अजून सर्व्हर नाही, म्हणून त्या कुठेही पाठवल्या जात नाहीत आणि दुसऱ्या फोनवर दिसणार नाहीत.', 'सिंक बाकी: प्रगति के {n} रिकॉर्ड केवल इस उपकरण पर हैं। अभी सर्वर नहीं है, इसलिए वे कहीं नहीं भेजे जाते और दूसरे फ़ोन पर नहीं दिखेंगे।'),
  slow: L('Saving is real. The short wait between parts is added for this demonstration.', 'जतन करणे खरे आहे. भागांमधला थोडा वेळ फक्त प्रात्यक्षिकासाठी आहे.', 'सहेजना असली है। भागों के बीच का थोड़ा समय केवल प्रदर्शन के लिए है।'),
  a: [L('Download, pause or remove a lesson.', 'धडा डाउनलोड करा, थांबवा किंवा काढून टाका.', 'पाठ डाउनलोड करो, रोको या हटाओ।'), L('Open a saved lesson.', 'जतन केलेला धडा उघडा.', 'सहेजा हुआ पाठ खोलो।'), L('Hear about storage and sync.', 'साठवण आणि सिंकची माहिती ऐका.', 'स्टोरेज और सिंक की जानकारी सुनो।')],
}
const kb = (bytes: number) => Math.max(1, Math.round(bytes / 1024))

export function OfflinePage() {
  const t = useT()
  const online = useOnline()
  const record = useRecord()
  const { language } = useSettings()
  const downloads = useDownloads()
  const [sizes, setSizes] = useState<Record<string, number>>({})
  const [free, setFree] = useState<number | null>(null)
  const saved = Object.values(downloads).filter((d) => d.state === 'downloaded')
  const intro = t(S.intro, { n: saved.length, all: topics.length })
  usePage({ view: 'offline', title: t(C.offline), intro, actions: S.a.map((a) => t(a)), commands: {} })
  useEffect(() => { fetch('/content/sizes.json').then((r) => r.json()).then(setSizes, () => { /* Offline: sizes of saved lessons are still known. */ }) }, [])
  useEffect(() => { void navigator.storage?.estimate?.().then((e) => { if (e.quota) setFree(Math.round((e.quota - (e.usage ?? 0)) / 1_048_576)) }) }, [saved.length])
  const voice = useSyncExternalStore(onVoicesChange, () => { const v = findVoice(language).voice; return v ? (v.localService ? 'vLocal' : 'vRemote') : 'vNone' })

  async function get(x: Topic) {
    say('feedback', t(S.started, { x: t(x.title) }))
    if (await download(x.id)) say('feedback', t(S.ready, { x: t(x.title) }))
    else if (Object.values(downloads).every((d) => d.id !== x.id || d.state !== 'paused') && !navigator.onLine) say('feedback', t(S.st.failed))
  }
  return (
    <>
      <PageHeader view="offline" title={t(C.offline)} intro={intro} />
      <section aria-labelledby="list"><h2 id="list" className="mb-4 text-2xl">{t(S.lessons)}</h2>
        <ul className="space-y-4">
          {topics.map((x) => {
            const d = downloads[x.id]
            const name = { x: t(x.title) }
            const n = { n: d?.done ?? 0, all: PARTS.length }
            const status = !d ? t(online ? S.st.none : S.st.online) : t(S.st[d.state], d.state === 'downloading' ? { ...n, n: Math.min(n.n + 1, n.all) } : n)
            const bytes = d?.state === 'downloaded' ? d.bytes : sizes[x.id]
            return (
              <li key={x.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="min-w-0 flex-1 basis-64"><h3 className="text-lg">{t(x.title)}</h3><p className={`font-medium ${d?.state === 'downloaded' ? 'text-good' : 'text-ink'}`}>{status}</p><p className="text-sm text-muted">{bytes ? `${t(S.size, { n: kb(bytes) })}. ` : ''}{t(S.updated, { d: formatDate(approvedVersion(x)!.updatedAt) })}</p></div>
                  <div className="flex flex-wrap gap-3">
                    {d?.state === 'downloaded' && <Link to={`/lesson/${x.id}`} aria-label={t(S.open, name)} className={buttonStyles.primary}>{t(S.bOpen)}</Link>}
                    {(!d || d.state === 'failed') && <Button variant="primary" disabled={!online} aria-label={t(S.get, name)} onClick={() => void get(x)}><Download aria-hidden className="size-5" />{t(S.bGet)}</Button>}
                    {d?.state === 'downloading' && <Button aria-label={t(S.pause, name)} onClick={() => { void pauseDownload(x.id); say('feedback', t(S.paused)) }}><Pause aria-hidden className="size-5" />{t(C.pause)}</Button>}
                    {d?.state === 'paused' && <Button variant="primary" disabled={!online} aria-label={t(S.resume, name)} onClick={() => void get(x)}><Play aria-hidden className="size-5" />{t(C.resume)}</Button>}
                    {d && d.state !== 'downloading' && <Button aria-label={t(S.remove, name)} onClick={() => { void removeDownload(x.id).then(() => say('feedback', t(S.removed, name))); document.getElementById('content')?.focus() }}><Trash2 aria-hidden className="size-5" />{t(S.bRemove)}</Button>}
                  </div>
                </div>
                {d && d.state !== 'downloaded' && <progress aria-label={status} value={d.done} max={PARTS.length} className="mt-4 h-2 w-full overflow-hidden rounded-full" />}
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-sm text-muted">{t(S.slow)}</p>
      </section>
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <Panel title={t(S.storage)}><p>{t(S.used, { n: saved.length ? kb(saved.reduce((a, d) => a + d.bytes, 0)) : 0 })}</p>{free !== null && <p className="mt-2">{t(S.free, { n: free })}</p>}</Panel>
        <Panel title={t(S.voice)}><p>{t(S[voice])}</p><p className="mt-2">{t(S.noAudio)}</p></Panel>
        <Panel title={t(S.sync)}><p className="flex gap-3"><CloudOff aria-hidden className="mt-0.5 size-6 shrink-0 text-warn" />{t(S.pending, { n: waitingToSync(record) })}</p></Panel>
      </div>
    </>
  )
}
