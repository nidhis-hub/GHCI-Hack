// Shared shapes. They follow the Teacher Portal's EchoMap format, with every
// student-facing sentence held in three languages. See README, "Connecting later".
export const LANGUAGES = ['mr', 'hi', 'en'] as const
export type Language = (typeof LANGUAGES)[number]
export type Text = Record<Language, string>
export const L = (en: string, mr: string, hi: string): Text => ({ en, mr, hi })

export type MapStatus = 'Pending' | 'In Review' | 'Needs Revision' | 'Approved' | 'Rejected'
export interface MapVersion { version: number; status: MapStatus; updatedAt: string }

/** One topic in the catalogue. The lesson itself is loaded separately. */
export interface Topic {
  id: string
  /** The EchoMap this lesson comes from. */
  mapId: string
  chapterId: string
  title: Text
  activity: 'diagram' | 'graph' | 'equation' | 'table'
  versions: MapVersion[]
}
/** `number` is null for foundation material from earlier classes. */
export interface Chapter { id: string; subjectId: string; number: number | null; title: Text; note?: Text }
export interface Subject { id: 'science' | 'maths'; title: Text }

export interface Section { id: string; title: Text; term: string; short: Text; detailed: Text; example: Text }

export interface DiagramPart {
  id: string
  name: Text
  position: Text
  job: Text
  importance: Text
  detailed: Text
  vibration: 'short' | 'double' | 'long'
}
export interface Diagram { kind: 'diagram'; art: 'heart' | 'pump'; title: Text; intro: Text; parts: DiagramPart[]; links: Text[]; overview: Text }
export interface Graph {
  kind: 'graph'; title: Text; intro: Text; pattern: Text
  x: { label: Text; unit: Text }; y: { label: Text; unit: Text; max: number; step: number }
  points: { x: number; y: number }[]
  minHz: number; maxHz: number
}
export interface EquationSymbol { symbol: string; name: Text; meaning: Text; unit: Text | null }
export interface Formula { kind: 'formula'; title: Text; expression: string; short: Text; symbols: EquationSymbol[]; steps: Text[]; order: Text; example: Text }
export interface ChemicalEquation { kind: 'chemical'; title: Text; left: string[]; right: string[]; coefficients: number[]; short: Text; symbols: EquationSymbol[]; conservation: Text }
export interface DataTable { kind: 'table'; title: Text; summary: Text; pattern: Text; rowHeading: Text; valueHeading: Text; unit: Text; rows: { name: Text; value: number }[] }
export type Activity = Diagram | Graph | Formula | ChemicalEquation | DataTable

export interface Question { id: string; conceptId: string; question: Text; options: Text[]; answer: number; explain: Text }

export interface Lesson { id: string; version: number; sections: Section[]; activity: Activity; questions: Question[] }

/** An idea, the ideas it depends on, and a short lesson that repairs it. */
export interface Concept {
  id: string
  mapId: string
  name: Text
  needs: string[]
  rescue?: { why: Text; explain: Text; example: Text; practice: Question[]; explore?: string }
}
export interface Student { id: string; pin: string; name: Text; grade: string; school: string; accessibility: 'Blind' | 'Non-blind' | null; teacherNote: Text | null }
