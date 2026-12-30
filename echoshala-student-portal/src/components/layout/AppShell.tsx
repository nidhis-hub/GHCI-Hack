import { ArrowLeft, Menu, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { L } from '../../content/types.ts'
import { C, useT } from '../../i18n/index.ts'
import { useOnline } from '../../services/online.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { Logo } from '../ui/Logo.tsx'
import { AssistBar } from './AssistBar.tsx'
import { sections } from './sections.ts'

const S = { main: L('Main sections', 'मुख्य विभाग', 'मुख्य भाग'), skip: L('Skip to the page content', 'थेट मजकुराकडे जा', 'सीधे सामग्री पर जाएँ'), offline: L('No internet', 'इंटरनेट नाही', 'इंटरनेट नहीं') }

function Navigation({ onGo }: { onGo?: () => void }) {
  const t = useT()
  return (
    <nav aria-label={t(S.main)}>
      <ul className="space-y-1.5">
        {sections.map(({ to, name, icon: Icon }) => (
          <li key={to}><NavLink to={to} end={to === '/'} onClick={onGo} className={({ isActive }) => `flex min-h-13 items-center gap-3 rounded-xl px-4 py-2 font-medium ${isActive ? 'bg-brand text-on-brand' : 'text-ink hover:bg-sky'}`}><Icon aria-hidden className="size-6 shrink-0" />{t(name)}</NavLink></li>
        ))}
      </ul>
    </nav>
  )
}

export function AppShell() {
  const t = useT()
  const online = useOnline()
  const go = useNavigate()
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  return (
    <div className="lg:grid lg:grid-cols-[17.5rem_1fr]">
      <a href="#content" onClick={(e) => { e.preventDefault(); document.getElementById('content')?.focus() }} data-skip className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3">{t(S.skip)}</a>
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-line bg-surface px-4 py-6 pb-32 lg:block">
        <Link to="/" aria-label={`EchoShala, ${t(C.dashboard)}`} data-skip className="mb-8 ml-2 block w-fit"><Logo width={150} /></Link>
        <Navigation />
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex min-h-16 items-center gap-1 border-b border-line bg-surface px-3 lg:static lg:min-h-0 lg:border-0 lg:bg-transparent lg:px-10 lg:pt-5">
          {pathname !== '/' && <button type="button" onClick={() => void go(-1)} className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3 font-medium text-link hover:bg-sky"><ArrowLeft aria-hidden className="size-5" />{t(C.back)}</button>}
          {pathname === '/' && <span className="pl-1 lg:hidden"><Logo width={120} /></span>}
          <div className="ml-auto flex items-center gap-2">
            {!online && <span className="inline-flex items-center gap-2 rounded-full bg-warn-soft px-3 py-1 text-sm font-medium text-warn"><WifiOff aria-hidden className="size-4" />{t(S.offline)}</span>}
            <button type="button" onClick={() => setMenu(true)} className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3 font-medium text-heading hover:bg-sky lg:hidden"><Menu aria-hidden className="size-6" />{t(C.menu)}</button>
          </div>
        </header>
        <main id="content" tabIndex={-1} className="mx-auto max-w-6xl px-4 pt-6 pb-40 outline-none sm:px-6 lg:px-10"><Outlet /></main>
      </div>
      {menu && <Dialog title={t(S.main)} onClose={() => setMenu(false)}><Navigation onGo={() => setMenu(false)} /></Dialog>}
      <AssistBar />
    </div>
  )
}
