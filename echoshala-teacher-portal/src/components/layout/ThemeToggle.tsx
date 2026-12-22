import { Moon, Sun } from 'lucide-react'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { isDark, useSystemDark } from '../../hooks/theme.ts'
import { api } from '../../lib/api.ts'
import type { Teacher } from '../../../shared/portal.ts'

export function ThemeToggle() {
  const { teacher, setTeacher, notify } = useSession()
  const t = useWords()
  const dark = isDark(teacher.settings.theme, useSystemDark())
  const Icon = dark ? Sun : Moon
  async function toggle() {
    const theme = dark ? 'light' : 'dark'
    setTeacher({ ...teacher, settings: { ...teacher.settings, theme } })
    try {
      await api.patch<Teacher>('/me', { settings: { theme } })
    } catch {
      notify('theme.notSaved')
    }
  }
  return (
    <button type="button" onClick={() => void toggle()} aria-label={t(dark ? 'theme.toLight' : 'theme.toDark')} title={t(dark ? 'theme.toLight' : 'theme.toDark')} className="grid size-11 place-items-center rounded-lg text-heading hover:bg-sky">
      <Icon aria-hidden className="size-5" />
    </button>
  )
}
