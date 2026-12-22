import { useCallback } from 'react'
import { L, type Text } from '../content/types.ts'
import { settingsStore, useSettings } from '../state/settings.ts'

export type Vars = Record<string, string | number>
const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')) : s)
/** For code outside components. Components use useT, so they redraw when the language changes. */
export const tr = (text: Text, vars?: Vars) => fill(text[settingsStore.get().language], vars)
export type T = (text: Text, vars?: Vars) => string
export function useT(): T {
  const { language } = useSettings()
  return useCallback((text, vars) => fill(text[language], vars), [language])
}
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString(`${settingsStore.get().language}-IN-u-nu-latn`, { day: 'numeric', month: 'short' })

export const C = {
  dashboard: L('Dashboard', 'डॅशबोर्ड', 'डैशबोर्ड'),
  learn: L('Sensory Learning', 'सेन्सरी लर्निंग', 'सेंसरी लर्निंग'),
  rescue: L('Concept Rescue', 'कॉन्सेप्ट रेस्क्यू', 'कॉन्सेप्ट रेस्क्यू'),
  twin: L('My Learning Twin', 'माझा लर्निंग ट्विन', 'मेरा लर्निंग ट्विन'),
  offline: L('Offline Lessons', 'ऑफलाइन धडे', 'ऑफ़लाइन पाठ'),
  settings: L('Profile and Settings', 'प्रोफाइल आणि सेटिंग्ज', 'प्रोफ़ाइल और सेटिंग्स'),
  menu: L('Menu', 'मेनू', 'मेनू'),
  close: L('Close', 'बंद करा', 'बंद करें'),
  back: L('Go back', 'मागे जा', 'पीछे जाएँ'),
  next: L('Next', 'पुढे', 'आगे'),
  previous: L('Previous', 'मागे', 'पिछला'),
  repeat: L('Repeat', 'पुन्हा', 'दोहराएँ'),
  pause: L('Pause', 'विराम', 'रोकें'),
  resume: L('Resume', 'पुढे चालू', 'जारी रखें'),
  stop: L('Stop', 'थांबवा', 'बंद करें'),
  help: L('Help', 'मदत', 'मदद'),
  cancel: L('Cancel', 'रद्द करा', 'रद्द करें'),
  completed: L('Completed', 'पूर्ण', 'पूरा'),
  ongoing: L('In progress', 'चालू', 'जारी'),
  new: L('Not started', 'सुरू नाही', 'शुरू नहीं'),
  percent: L('{n} percent', '{n} टक्के', '{n} प्रतिशत'),
  chapter: L('Chapter {n}', 'धडा {n}', 'अध्याय {n}'),
  foundation: L('Foundation', 'पायाभूत', 'बुनियाद'),
  sampleLesson: L('Sample lesson for demonstration. Its approval is simulated, and no teacher has checked it yet.', 'प्रात्यक्षिकासाठी नमुना धडा. मंजुरी नमुनादाखल आहे. शिक्षकांनी तो अजून तपासलेला नाही.', 'प्रदर्शन के लिए नमूना पाठ। स्वीकृति नकली है और किसी शिक्षक ने इसे अभी जाँचा नहीं है।'),
  loading: L('Loading', 'लोड होत आहे', 'लोड हो रहा है'),
  listen: L('Listen', 'ऐका', 'सुनो'),
  explore: L('Explore', 'शोधा', 'खोजो'),
  check: L('Check yourself', 'स्वतःला तपासा', 'खुद को जाँचो'),
}
