import { Headphones } from 'lucide-react'
import { audio, findVoice, type Chunk } from '../audio/index.ts'
import { DEMO, demoSteps } from '../content/accessDemo.ts'
import { L, type Language } from '../content/types.ts'
import { useSettings } from '../state/settings.ts'
import { onPhone } from '../voice/navigate.ts'
import { Button } from './ui/Button.tsx'

const S = {
  name: L('How to use EchoShala', 'इकोशाला कसे वापरायचे', 'इकोशाला कैसे चलाएँ'),
  hint: L('Plays a short demo about moving and choosing.', 'पुढे-मागे जाणे आणि निवडणे यांचा छोटा डेमो ऐकवते.', 'आगे-पीछे जाने और चुनने का छोटा डेमो सुनाता है।'),
}
const files = import.meta.glob<string>('../assets/demo/*.m4a', { eager: true, query: '?url&no-inline', import: 'default' })

/** A short recorded demo of the keys, or of the finger movements on a phone. `lang` is for the first page, where no language is chosen yet. */
export function AccessDemo({ lang }: { lang?: Language }) {
  const settings = useSettings()
  const { mode } = settings
  const language = lang ?? settings.language
  // With a screen reader these keys and movements belong to the screen reader.
  if (mode === 'reader') return null
  // The Marathi recordings are read by a Hindi voice, so a real Marathi voice on this device is better.
  const recorded = language !== 'mr' || findVoice('mr').match !== 'exact'
  const chunks: Chunk[] = demoSteps(onPhone, mode !== 'visual').map((step) => ({
    text: DEMO[step][language], lang: language, file: recorded ? files[`../assets/demo/${step}-${language}.m4a`] : undefined,
  }))
  return <Button lang={language} data-hint={S.hint[language]} onClick={() => audio.play({ channel: 'explain', key: 'demo', chunks })}><Headphones aria-hidden className="size-5" />{S.name[language]}</Button>
}
