import { Bell, Briefcase, Eye, GraduationCap, History, UserRound } from 'lucide-react'
import { GRADES, LANGUAGE_NAMES, type Grade, type NotificationCategory, type Settings, type Teacher } from '../../shared/portal.ts'
import { LanguageSelect } from '../components/layout/LanguageSelect.tsx'
import { ActivityList } from '../components/settings/ActivityList.tsx'
import { Card, Check, EditCard, Facts } from '../components/settings/Cards.tsx'
import { Choice } from '../components/settings/Choice.tsx'
import { SettingsTabs } from '../components/settings/SettingsTabs.tsx'
import { Field } from '../components/ui/Field.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useDates, useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'
import type { Key } from '../i18n/en.ts'

const pick = <T extends object, K extends keyof T>(from: T, ...keys: K[]) => Object.fromEntries(keys.map((k) => [k, from[k]])) as Pick<T, K>
const asSettings = (settings: Partial<Settings>) => ({ settings })
const asProfile = (profile: Partial<Teacher>) => profile

const categories: Record<NotificationCategory, [Key, Key]> = {
  students: ['notify.students', 'notify.studentsHint'],
  questions: ['notify.questions', 'notify.questionsHint'],
  echomaps: ['notify.echomaps', 'notify.echomapsHint'],
  ai: ['notify.ai', 'notify.aiHint'],
}

export function GeneralSettingsPage() {
  const { teacher } = useSession()
  const t = useWords()
  const { date } = useDates()
  const { settings } = teacher

  return (
    <>
      <PageHeader title={t('nav.general')} intro={t('general.intro')} />
      <SettingsTabs label={t('nav.general')} sections={[
        { key: 'account', label: t('account.tab'), icon: UserRound, content: (
          <>
            <Card title={t('language.title')} intro={t('language.intro')}>
              <Field label={t('common.language')}>{({ id }) => <LanguageSelect id={id} />}</Field>
            </Card>
            <EditCard title={t('account.title')} intro={t('account.intro')} value={pick(teacher, 'name')} toBody={asProfile}>
              {(v, set) => (
                <>
                  <div className="flex items-center gap-4">
                    <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full bg-avatar text-2xl font-semibold text-white">{v.name.replace(/^(mr|mrs|ms|dr)\.?\s+/i, '').charAt(0).toUpperCase()}</span>
                    <p className="text-sm text-muted">{t('account.avatar')}</p>
                  </div>
                  <Field label={t('account.name')}>{(p) => <input {...p} required maxLength={80} autoComplete="name" className="field" value={v.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
                </>
              )}
            </EditCard>
            <Card title={t('account.record')} intro={t('account.recordIntro')}>
              <Facts rows={[
                [t('profile.email'), teacher.email], [t('profile.id'), teacher.id], [t('profile.school'), teacher.school || t('common.notProvided')], [t('profile.status'), t(`term.${teacher.status}`)],
                [t('account.access'), t(teacher.access === 'admin' ? 'account.admin' : 'account.teacher')], [t('account.created'), teacher.createdAt ? date(teacher.createdAt) : t('account.notRecorded')],
              ]} />
            </Card>
          </>
        ) },
        { key: 'professional', label: t('work.tab'), icon: Briefcase, content: (
          <EditCard title={t('work.title')} intro={t('work.intro')} value={pick(teacher, 'role', 'subjects', 'grades', 'experienceYears', 'school')} toBody={asProfile}>
            {(v, set) => (
              <>
                <Field label={t('work.role')}>{(p) => <input {...p} required maxLength={80} className="field" value={v.role} onChange={(e) => set({ role: e.target.value })} />}</Field>
                <Field label={t('profile.subjects')}>{(p) => <input {...p} required maxLength={120} className="field" value={v.subjects} onChange={(e) => set({ subjects: e.target.value })} />}</Field>
                <fieldset>
                  <legend className="mb-1 font-medium">{t('work.classes')}</legend>
                  <div className="flex flex-wrap gap-x-6">{GRADES.map((g) => <Check key={g} label={t(`term.${g}`)} checked={v.grades.includes(g)} onChange={(on) => set({ grades: GRADES.filter((x) => (x === g ? on : v.grades.includes(x))) })} />)}</div>
                </fieldset>
                <Field label={t('work.years')}>{(p) => <input {...p} type="number" min={0} max={60} className="field" value={v.experienceYears ?? ''} onChange={(e) => set({ experienceYears: e.target.value === '' ? null : Number(e.target.value) })} />}</Field>
                <Field label={t('work.school')}>{(p) => <input {...p} maxLength={120} className="field" value={v.school} onChange={(e) => set({ school: e.target.value })} />}</Field>
              </>
            )}
          </EditCard>
        ) },
        { key: 'teaching', label: t('teach.tab'), icon: GraduationCap, content: (
          <EditCard title={t('teach.title')} intro={t('teach.intro')} value={pick(settings, 'explanationLanguage', 'defaultSubject', 'defaultGrade', 'dashboardFirst', 'density')} toBody={asSettings}>
            {(v, set) => (
              <>
                <Choice label={t('teach.preview')} hint={t('teach.previewHint')} value={v.explanationLanguage} options={LANGUAGE_NAMES} onChange={(explanationLanguage) => set({ explanationLanguage })} />
                <Field label={t('teach.subject')} hint={t('teach.subjectHint')}>{(p) => <input {...p} maxLength={80} className="field" value={v.defaultSubject} onChange={(e) => set({ defaultSubject: e.target.value })} />}</Field>
                <Choice<Grade | ''> label={t('teach.class')} hint={t('teach.classHint')} value={v.defaultGrade} options={{ '': t('teach.allClasses'), 'Class 8': t('term.Class 8'), 'Class 9': t('term.Class 9'), 'Class 10': t('term.Class 10') }} onChange={(defaultGrade) => set({ defaultGrade })} />
                <Choice label={t('teach.first')} value={v.dashboardFirst} options={{ echomaps: t('nav.echomaps'), students: t('teach.students') }} onChange={(dashboardFirst) => set({ dashboardFirst })} />
                <Choice label={t('teach.spacing')} value={v.density} options={{ comfortable: t('teach.comfortable'), compact: t('teach.compact') }} onChange={(density) => set({ density })} />
              </>
            )}
          </EditCard>
        ) },
        { key: 'display', label: t('display.title'), icon: Eye, content: (
          <EditCard title={t('display.title')} intro={t('display.intro')} value={pick(settings, 'theme', 'textSize', 'readable', 'reduceMotion', 'describeVisuals', 'keepMessages')} toBody={asSettings}>
            {(v, set) => (
              <>
                <Choice label={t('display.theme')} value={v.theme} options={{ system: t('display.system'), light: t('display.light'), dark: t('display.dark') }} onChange={(theme) => set({ theme })} />
                <Choice label={t('display.size')} value={v.textSize} options={{ normal: t('display.normal'), large: t('display.large'), largest: t('display.largest') }} onChange={(textSize) => set({ textSize })} />
                <div className="space-y-2">
                  <Check label={t('display.readable')} hint={t('display.readableHint')} checked={v.readable} onChange={(readable) => set({ readable })} />
                  <Check label={t('display.motion')} hint={t('display.motionHint')} checked={v.reduceMotion} onChange={(reduceMotion) => set({ reduceMotion })} />
                  <Check label={t('display.visuals')} hint={t('display.visualsHint')} checked={v.describeVisuals} onChange={(describeVisuals) => set({ describeVisuals })} />
                  <Check label={t('display.keep')} hint={t('display.keepHint')} checked={v.keepMessages} onChange={(keepMessages) => set({ keepMessages })} />
                </div>
              </>
            )}
          </EditCard>
        ) },
        { key: 'notifications', label: t('bell.title'), icon: Bell, content: (
          <EditCard title={t('bell.title')} intro={t('notify.intro')} value={settings.notifications} toBody={(changes) => ({ settings: { notifications: { ...settings.notifications, ...changes } } })}>
            {(v, set) => (
              <div className="space-y-2">
                {(Object.keys(categories) as NotificationCategory[]).map((k) => <Check key={k} label={t(categories[k][0])} hint={t(categories[k][1])} checked={v[k]} onChange={(on) => set({ [k]: on })} />)}
                <Check label={t('notify.security')} hint={t('notify.securityHint')} checked disabled />
              </div>
            )}
          </EditCard>
        ) },
        { key: 'activity', label: t('activity.title'), icon: History, content: <Card title={t('activity.title')} intro={t('activity.intro')}><ActivityList /></Card> },
      ]} />
    </>
  )
}
