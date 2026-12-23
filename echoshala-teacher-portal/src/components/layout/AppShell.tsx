import { ClipboardList, LayoutDashboard, LogOut, Map, Menu, MessageCircleQuestion, ShieldCheck, SlidersHorizontal, UserRound, Users, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useWords } from '../../hooks/language.ts'
import { useSession } from '../../hooks/session.ts'
import { api } from '../../lib/api.ts'
import type { Key } from '../../i18n/en.ts'
import { Logo } from '../ui/Logo.tsx'
import { LanguageSelect } from './LanguageSelect.tsx'
import { Notifications } from './Notifications.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

type NavItem = [to: string, key: Key, icon: LucideIcon]
const links: NavItem[] = [
  ['/', 'nav.dashboard', LayoutDashboard],
  ['/echomaps', 'nav.echomaps', Map],
  ['/students', 'nav.students', Users],
  ['/assignments', 'nav.assignments', ClipboardList],
  ['/questions', 'nav.questions', MessageCircleQuestion],
  ['/profile', 'nav.profile', UserRound],
]
const settingsLinks: NavItem[] = [
  ['/settings/general', 'nav.general', SlidersHorizontal],
  ['/settings/privacy', 'nav.privacy', ShieldCheck],
]

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const t = useWords()
  const headingId = useId()
  const { setTeacher } = useSession()
  const item = ([to, key, Icon]: NavItem) => (
    <li key={to}>
      <NavLink to={to} end={to === '/'} onClick={onNavigate} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 font-medium ${isActive ? 'bg-brand text-on-brand' : 'text-ink hover:bg-sky'}`}>
        <Icon aria-hidden className="size-5 shrink-0" />
        {t(key)}
      </NavLink>
    </li>
  )
  return (
    <div className="flex flex-1 flex-col justify-between gap-8">
      <nav aria-label={t('nav.main')}>
        <ul className="space-y-1">{links.map(item)}</ul>
        <p id={headingId} className="mt-6 mb-1 px-3 text-sm font-medium text-muted">{t('nav.settings')}</p>
        <ul aria-labelledby={headingId} className="space-y-1">{settingsLinks.map(item)}</ul>
      </nav>
      <button type="button" onClick={() => api.post('/auth/logout').finally(() => setTeacher(null))} className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 font-medium text-muted hover:bg-sky">
        <LogOut aria-hidden className="size-5" />
        {t('nav.signOut')}
      </button>
    </div>
  )
}

export function AppShell() {
  const { teacher } = useSession()
  const t = useWords()
  const drawer = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="lg:grid lg:grid-cols-[17rem_1fr]">
      <a href="#main" className="sr-only z-50 rounded-lg bg-brand px-4 py-2 text-on-brand focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{t('nav.skip')}</a>
      <aside className="sticky top-0 hidden h-screen flex-col gap-8 overflow-y-auto border-r border-line bg-surface px-4 py-6 lg:flex">
        <div className="px-2"><Logo width={180} /></div>
        <Navigation />
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-16 items-center justify-between gap-1 border-b border-line bg-surface px-2 sm:gap-4 sm:px-8">
          <div className="flex items-center gap-1 sm:gap-3 lg:hidden">
            <button type="button" aria-label={t('nav.menu')} onClick={() => drawer.current?.showModal()} className="grid size-11 place-items-center rounded-lg hover:bg-sky"><Menu aria-hidden className="size-6" /></button>
            <Logo width={128} />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <div className="mr-2 max-sm:hidden"><LanguageSelect /></div>
            <ThemeToggle />
            <Notifications key={pathname} />
            <NavLink to="/profile" className="rounded-lg px-2 py-1 text-right leading-tight hover:bg-sky max-sm:hidden">
              <span className="block font-medium">{teacher.name}</span>
              <span className="block text-sm text-muted">{teacher.role}</span>
            </NavLink>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 outline-none sm:px-8 sm:py-10">
          <Outlet />
        </main>
      </div>
      <dialog ref={drawer} aria-label={t('nav.menu')} className="m-0 h-dvh overflow-y-auto max-h-none w-72 bg-surface p-4 lg:hidden">
        <div className="flex min-h-full flex-col gap-6">
          <button type="button" aria-label={t('common.close')} onClick={() => drawer.current?.close()} className="grid size-11 place-items-center self-end rounded-lg hover:bg-sky"><X aria-hidden className="size-6" /></button>
          <Navigation onNavigate={() => drawer.current?.close()} />
        </div>
      </dialog>
    </div>
  )
}
