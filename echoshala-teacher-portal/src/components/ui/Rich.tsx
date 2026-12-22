import type { ReactNode } from 'react'

/** Shows a translated sentence whose <a>…</a> part is a link, wherever that part falls in the language. */
export function Rich({ text, link }: { text: string; link: (words: string) => ReactNode }) {
  const [before, words, after] = text.split(/<a>(.*?)<\/a>/s)
  return <>{before}{words !== undefined && link(words)}{after}</>
}
