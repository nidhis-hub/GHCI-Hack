// Matches a spoken or typed sentence to an action by its words. No AI is used.
export type Command =
  | 'science' | 'maths' | 'learn' | 'rescue' | 'offline' | 'twin' | 'settings' | 'home' | 'continue' | 'progress'
  | 'stop' | 'pause' | 'resume' | 'repeat' | 'help' | 'back'
  | 'next' | 'previous' | 'explain' | 'whole' | 'shorter' | 'longer' | 'start' | 'exit' | 'one' | 'two' | 'three' | 'four'

// Longer phrases are tried first, so "describe the complete diagram" wins over "diagram".
const phrases: Record<Command, string[]> = {
  science: ['science', 'विज्ञान'],
  maths: ['mathematics', 'maths', 'math', 'गणित'],
  learn: ['sensory learning', 'lessons', 'subjects', 'धडे', 'विषय', 'पाठ'],
  rescue: ['concept rescue', 'rescue', 'संकल्पना मदत', 'कॉन्सेप्ट रेस्क्यू', 'अवधारणा सहायता'],
  offline: ['offline lessons', 'offline', 'downloads', 'ऑफलाइन', 'ऑफ़लाइन'],
  twin: ['learning twin', 'my learning', 'लर्निंग ट्विन', 'माझी प्रगती पान', 'मेरी सीख'],
  settings: ['settings', 'profile', 'सेटिंग', 'सेटिंग्ज', 'सेटिंग्स', 'प्रोफाइल'],
  home: ['go to dashboard', 'dashboard', 'home', 'डॅशबोर्ड', 'डैशबोर्ड', 'मुख्य पान', 'मुख्य पृष्ठ', 'होम'],
  continue: ['continue my last lesson', 'continue learning', 'continue', 'last lesson', 'शेवटचा धडा', 'पुढे शिकू', 'पिछला पाठ जारी', 'आखिरी पाठ', 'आख़िरी पाठ'],
  progress: ['read my progress', 'my progress', 'progress', 'माझी प्रगती', 'प्रगती', 'मेरी प्रगति', 'प्रगति'],
  stop: ['stop', 'quiet', 'be quiet', 'थांब', 'थांबा', 'बंद कर', 'रुको', 'चुप'],
  pause: ['pause', 'wait', 'जरा थांब', 'विराम', 'ठहरो'],
  resume: ['resume', 'go on', 'पुढे चालू', 'चालू कर', 'जारी रखो'],
  repeat: ['repeat', 'say again', 'again', 'पुन्हा', 'परत सांग', 'फिर से', 'दोबारा', 'दोहराओ'],
  help: ['help', 'what can i do', 'available actions', 'मदत', 'काय करू शकतो', 'मदद', 'क्या कर सकता'],
  back: ['go back', 'back', 'मागे', 'मागे जा', 'पीछे', 'वापस'],
  next: ['next component', 'next topic', 'next', 'पुढचा', 'पुढचे', 'पुढे', 'अगला', 'आगे'],
  previous: ['previous component', 'previous topic', 'previous', 'मागचा', 'आधीचा', 'पिछला'],
  explain: ['explain this', 'explain', 'समजाव', 'स्पष्ट कर', 'समझाओ'],
  whole: ['describe the complete diagram', 'describe the diagram', 'complete diagram', 'describe everything', 'read the whole', 'संपूर्ण आकृती', 'पूर्ण वर्णन', 'पूरा चित्र', 'पूरा वर्णन'],
  shorter: ['shorter', 'short', 'थोडक्यात', 'संक्षेप'],
  longer: ['longer', 'more detail', 'detail', 'सविस्तर', 'विस्तार'],
  start: ['start diagram', 'start', 'play', 'सुरू', 'शुरू', 'चलाओ'],
  exit: ['exit diagram', 'exit', 'leave', 'बाहेर', 'बाहर'],
  one: ['option one', 'one', '1', 'एक', 'पहिला', 'पहला'],
  two: ['option two', 'two', '2', 'दोन', 'दुसरा', 'दो', 'दूसरा'],
  three: ['option three', 'three', '3', 'तीन', 'तिसरा', 'तीसरा'],
  four: ['option four', 'four', '4', 'चार', 'चौथा'],
}
const ordered = (Object.entries(phrases) as [Command, string[]][]).flatMap(([command, list]) => list.map((phrase) => ({ command, phrase }))).sort((a, b) => b.phrase.length - a.phrase.length)
const DIGITS = '०१२३४५६७८९'

export function parseCommand(spoken: string): Command | null {
  const text = ` ${spoken.toLowerCase().replace(/[०-९]/g, (d) => String(DIGITS.indexOf(d))).replace(/[.,!?।"“”']/g, ' ').replace(/\s+/g, ' ').trim()} `
  return ordered.find(({ phrase }) => text.includes(` ${phrase} `))?.command ?? ordered.find(({ phrase }) => phrase.length >= 5 && text.includes(` ${phrase}`))?.command ?? null
}
