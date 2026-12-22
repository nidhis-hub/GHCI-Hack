// Mock catalogue. The approvals are mock too: no teacher has checked these lessons.
// Chapter names are sample names and must be matched to the real textbook.
import { L, type Chapter, type MapVersion, type Subject, type Topic } from './types.ts'

export const subjects: Subject[] = [
  { id: 'science', title: L('Science', 'विज्ञान', 'विज्ञान') },
  { id: 'maths', title: L('Mathematics', 'गणित', 'गणित') },
]
const earlier = L('Foundation material from an earlier class. It is not a Class 9 topic.', 'आधीच्या इयत्तेतील पायाभूत भाग. हा नववीचा विषय नाही.', 'पिछली कक्षा की बुनियादी सामग्री। यह नौवीं का विषय नहीं है।')
export const chapters: Chapter[] = [
  { id: 'motion', subjectId: 'science', number: 1, title: L('Laws of Motion', 'गतीचे नियम', 'गति के नियम') },
  { id: 'force', subjectId: 'science', number: null, title: L('Force and Pressure', 'बल आणि दाब', 'बल और दाब'), note: earlier },
  { id: 'metals', subjectId: 'science', number: null, title: L('Metals and Rust', 'धातू आणि गंज', 'धातु और जंग'), note: earlier },
  { id: 'body', subjectId: 'science', number: null, title: L('The Human Body', 'मानवी शरीर', 'मानव शरीर'), note: earlier },
  { id: 'data', subjectId: 'maths', number: null, title: L('Reading Tables', 'तक्ते वाचणे', 'तालिका पढ़ना'), note: L('Practice with numbers from village life. It is not a textbook chapter.', 'गावातील आकड्यांचा सराव. हा पाठ्यपुस्तकातील धडा नाही.', 'गाँव के आँकड़ों का अभ्यास। यह पाठ्यपुस्तक का अध्याय नहीं है।') },
]
const approved = (updatedAt: string): MapVersion[] => [{ version: 1, status: 'Approved', updatedAt }]
const allTopics: Topic[] = [
  // Version 2 is waiting for approval, so students keep version 1.
  { id: 'bus', mapId: 'bus', chapterId: 'motion', activity: 'graph', title: L('Distance-time graph of a bus', 'बसचा अंतर-काल आलेख', 'बस का दूरी-समय आलेख'), versions: [...approved('2026-12-14'), { version: 2, status: 'Pending', updatedAt: '2026-12-20' }] },
  { id: 'pressure', mapId: 'pressure', chapterId: 'force', activity: 'equation', title: L('Pressure', 'दाब', 'दाब'), versions: approved('2026-12-15') },
  { id: 'pump', mapId: 'pump', chapterId: 'force', activity: 'diagram', title: L('How a hand pump works', 'हातपंप कसा चालतो', 'हैंडपंप कैसे काम करता है'), versions: approved('2026-12-15') },
  { id: 'rusting', mapId: 'rusting', chapterId: 'metals', activity: 'equation', title: L('Rusting of iron', 'लोखंडाचे गंजणे', 'लोहे में जंग लगना'), versions: approved('2026-12-16') },
  { id: 'heart', mapId: 'heart', chapterId: 'body', activity: 'diagram', title: L('Structure of the heart', 'हृदयाची रचना', 'हृदय की संरचना'), versions: approved('2026-12-16') },
  { id: 'well', mapId: 'well', chapterId: 'data', activity: 'table', title: L('Water level in a well', 'विहिरीतील पाण्याची पातळी', 'कुएँ का जल स्तर'), versions: approved('2026-12-17') },
  // Never approved, so it must not appear anywhere.
  { id: 'floating', mapId: 'floating', chapterId: 'force', activity: 'diagram', title: L('Floating and sinking', 'तरंगणे आणि बुडणे', 'तैरना और डूबना'), versions: [{ version: 1, status: 'Pending', updatedAt: '2026-12-20' }] },
]
/** The newest approved version, even when a later one is waiting. */
export const approvedVersion = (topic: Topic): MapVersion | null => topic.versions.filter((v) => v.status === 'Approved').sort((a, b) => b.version - a.version)[0] ?? null
export const visibleTopics = (all: Topic[]) => all.filter((t) => approvedVersion(t) !== null)
export const topics = visibleTopics(allTopics)

export const topicById = (id: string | undefined) => topics.find((t) => t.id === id)
export const chapterById = (id: string | undefined) => chapters.find((c) => c.id === id)
export const subjectById = (id: string | undefined) => subjects.find((s) => s.id === id)
export const topicsIn = (chapterId: string) => topics.filter((t) => t.chapterId === chapterId)
export const chaptersIn = (subjectId: string) => chapters.filter((c) => c.subjectId === subjectId)
export const topicsOfSubject = (subjectId: string) => chaptersIn(subjectId).flatMap((c) => topicsIn(c.id))
