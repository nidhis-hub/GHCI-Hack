import { Facts } from '../components/settings/Cards.tsx'
import { FlowButton } from '../components/ui/FlowButton.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { useWords } from '../hooks/language.ts'
import { useSession } from '../hooks/session.ts'

/** A summary. Editing lives in General Settings, so each field has one home. */
export function ProfilePage() {
  const { teacher } = useSession()
  const t = useWords()
  const missing = t('common.notProvided')
  return (
    <>
      <PageHeader title={t('nav.profile')} intro={`${teacher.name}, ${teacher.role}`} actions={<FlowButton to="/settings/general?section=professional">{t('profile.edit')}</FlowButton>} />
      <div className="panel max-w-2xl p-6">
        <Facts rows={[
          [t('profile.email'), teacher.email], [t('profile.id'), teacher.id], [t('profile.status'), t(`term.${teacher.status}`)], [t('profile.subjects'), teacher.subjects],
          [t('profile.classes'), teacher.grades.map((g) => t(`term.${g}`)).join(', ') || missing], [t('profile.years'), teacher.experienceYears ?? missing], [t('profile.school'), teacher.school || missing],
        ]} />
      </div>
    </>
  )
}
