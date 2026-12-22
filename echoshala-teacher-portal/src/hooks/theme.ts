import { useSyncExternalStore } from 'react'
import type { Settings } from '../../shared/portal.ts'

const query = window.matchMedia('(prefers-color-scheme: dark)')
const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
export const useSystemDark = () => useSyncExternalStore(subscribe, () => query.matches)
export const isDark = (theme: Settings['theme'], systemDark: boolean) => theme === 'dark' || (theme === 'system' && systemDark)

/** Applies a theme and remembers it, so index.html can set it before the next page draws. */
export function showTheme(theme: Settings['theme'], systemDark: boolean) {
  const root = document.documentElement
  const next = isDark(theme, systemDark) ? 'dark' : 'light'
  if (root.dataset.theme !== next) {
    root.classList.add('theme-change')
    window.setTimeout(() => root.classList.remove('theme-change'), 300)
    root.dataset.theme = next
  }
  try {
    localStorage.setItem('echoshala-theme', theme)
  } catch {
    // Private browsing can block storage. The account still keeps the choice.
  }
}
