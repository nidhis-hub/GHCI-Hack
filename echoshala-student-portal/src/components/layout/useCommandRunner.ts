import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { audio, say } from '../../audio/index.ts'
import { L } from '../../content/types.ts'
import { useT } from '../../i18n/index.ts'
import { lastLesson } from '../../learning/insights.ts'
import { getRecord } from '../../learning/record.ts'
import { progressSummary } from '../../learning/summary.ts'
import { sessionStore } from '../../state/settings.ts'
import { parseCommand, type Command } from '../../voice/commands.ts'
import { getGuide, speakPage } from '../../voice/guide.ts'

const S = {
  unknown: L('I heard: {x}. I do not know that command here. Say help to hear what you can do.', 'मी ऐकले: {x}. ही सूचना इथे मला कळत नाही. काय करता येईल ते ऐकण्यासाठी मदत म्हणा.', 'मैंने सुना: {x}। यह आदेश मुझे यहाँ समझ नहीं आता। क्या कर सकते हो, यह सुनने के लिए मदद बोलो।'),
  none: L('You have no unfinished lesson. Opening Sensory Learning.', 'अपूर्ण धडा नाही. सेन्सरी लर्निंग उघडत आहे.', 'कोई अधूरा पाठ नहीं है। सेंसरी लर्निंग खुल रहा है।'),
  login: L('Please sign in first.', 'आधी साइन इन करा.', 'पहले साइन इन करो।'),
}
const places: Partial<Record<Command, string>> = { science: '/learn/science', maths: '/learn/maths', learn: '/learn', rescue: '/rescue', offline: '/offline', twin: '/twin', settings: '/settings', home: '/' }

/** Runs a spoken or typed sentence. The page's own meaning of a command comes first. */
export function useCommandRunner(openHelp: () => void) {
  const t = useT()
  const go = useNavigate()
  return useCallback((sentence: string): boolean => {
    const guide = getGuide()
    if (guide.hear(sentence)) return true
    const command = parseCommand(sentence)
    const own = command && guide.commands[command]
    if (own) { own(); return true }
    const signedIn = sessionStore.get() !== null
    switch (command) {
      case 'stop': audio.stop(); return true
      case 'pause': audio.pause(); return true
      case 'resume': audio.resume(); return true
      case 'repeat': if (audio.hasLast()) audio.repeat(); else speakPage(); return true
      case 'help': openHelp(); return true
      case 'back': void go(-1); return true
      default:
    }
    if (command && !signedIn && (command in places || command === 'continue' || command === 'progress')) { say('feedback', t(S.login)); return false }
    if (command && places[command]) { void go(places[command]); return true }
    if (command === 'progress') { say('explain', progressSummary(getRecord(), t)); return true }
    if (command === 'continue') {
      const last = lastLesson(getRecord())
      if (!last) say('feedback', t(S.none))
      void go(last ? `/lesson/${last.id}` : '/learn')
      return true
    }
    say('feedback', guide.unsure ?? t(S.unknown, { x: sentence }))
    return false
  }, [go, openHelp, t])
}
