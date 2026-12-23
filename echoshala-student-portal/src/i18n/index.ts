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
  sampleLesson: L('Demonstration lesson written for this project. It is not taken from a textbook.', 'या प्रकल्पासाठी लिहिलेला प्रात्यक्षिक धडा. तो पाठ्यपुस्तकातील नाही.', 'इस परियोजना के लिए लिखा गया प्रदर्शन पाठ। यह पाठ्यपुस्तक से नहीं है।'),
  retry: L('Try again', 'पुन्हा प्रयत्न करा', 'फिर कोशिश करो'),
  preparing: L('{n} more being prepared', 'आणखी {n} तयार होत आहेत', '{n} और तैयार हो रहे हैं'),
  replied: L('Your teacher replied to a question.', 'शिक्षकांनी तुमच्या प्रश्नाचे उत्तर दिले आहे.', 'शिक्षक ने तुम्हारे प्रश्न का उत्तर दिया है।'),
  loading: L('Loading', 'लोड होत आहे', 'लोड हो रहा है'),
  listen: L('Listen', 'ऐका', 'सुनो'),
  explore: L('Explore', 'शोधा', 'खोजो'),
  check: L('Check yourself', 'स्वतःला तपासा', 'खुद को जाँचो'),
}
