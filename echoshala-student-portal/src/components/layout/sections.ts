import { Download, Ear, LayoutDashboard, LifeBuoy, SlidersHorizontal, Sprout, type LucideIcon } from 'lucide-react'
import { C } from '../../i18n/index.ts'
import type { Text } from '../../content/types.ts'
export const sections: { to: string; name: Text; icon: LucideIcon }[] = [
  { to: '/', name: C.dashboard, icon: LayoutDashboard }, { to: '/learn', name: C.learn, icon: Ear }, { to: '/rescue', name: C.rescue, icon: LifeBuoy },
  { to: '/twin', name: C.twin, icon: Sprout }, { to: '/offline', name: C.offline, icon: Download }, { to: '/settings', name: C.settings, icon: SlidersHorizontal },
]
