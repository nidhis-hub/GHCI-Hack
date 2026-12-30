// What the screens show. content/adapt.ts makes these from the server's approved lessons.
import type { Language, Text } from '../shared.ts'

export type { Language, Text }
export const LANGUAGES = ['mr', 'hi', 'en'] as const satisfies Language[]
export const L = (en: string, mr: string, hi: string): Text => ({ en, mr, hi })
/** Approved text that exists in English only. It is read by an English voice (see audio/index.ts). */
export const E = (s: string): Text => ({ en: s, mr: s, hi: s })
/** For the lang attribute, so a screen reader changes its voice for English text on a Marathi or Hindi page. */
export const langOf = (s: string) => (/[A-Za-z]/.test(s) && !/[\u0900-\u097F]/.test(s) ? 'en' : undefined)

export interface LessonRef { topicId: string; version: number }
/** Only topics with an approved lesson exist here. */
export interface Topic { id: string; mapId: string; chapterId: string; title: Text; version: number; approvedAt: string; bytes: number; demo: boolean }
/** `preparing` counts topics that no teacher has approved yet. */
export interface Chapter { id: string; subjectId: string; number: number | null; title: Text; preparing: number }
export interface Subject { id: string; title: Text }
export interface Concept { id: string; topicId: string; name: Text; needs: string[]; questions: number }

export type Detail = 'short' | 'detailed'
/** Finished recordings of one section, by language and piece. Empty until a speech service is set up. */
export type Recordings = Partial<Record<Language, Partial<Record<'title' | Detail | 'example', string>>>>
export interface Section { id: string; title: Text; term: string; short: Text; detailed: Text; example: Text; recordings: Recordings }

export type ArtKey = 'heart' | 'pump'
export interface DiagramPart {
  id: string; name: Text; position: string; job: string
  /** How this part works with the others, in approved words. */
  links: string[]
  region: { x: number; y: number; width: number; height: number }
  /** The matching shape in explore/art.tsx, if the whole diagram has a drawing. */
  shape: string | null
  /** Exploring is complete, and the activity asks, about these. In the heart they are the four chambers. */
  main: boolean
  vibration: 'short' | 'double' | 'long'
}
export interface Diagram { kind: 'diagram'; id: string; art: ArtKey | null; title: string; intro: string; parts: DiagramPart[]; links: string[] }
export interface Graph {
  kind: 'graph'; id: string; title: string; pattern: string
  x: { label: string; unit: string }; y: { label: string; unit: string; min: number; max: number; step: number }
  points: { x: number; y: number }[]; minHz: number; maxHz: number
}
export interface EquationSymbol { symbol: string; meaning: string; unit: string }
/** `calc` is set when the formula is one value found from two others, so students can try numbers. */
export interface Formula { kind: 'formula'; id: string; title: string; expression: string; short: Text; symbols: EquationSymbol[]; operators: string; example: string; calc: { op: '/' | '×'; result: EquationSymbol; a: EquationSymbol; b: EquationSymbol } | null }
export interface ChemicalEquation { kind: 'chemical'; id: string; title: string; left: string[]; right: string[]; coefficients: number[]; short: string; symbols: EquationSymbol[]; operators: string; example: string }
export interface DataTable { kind: 'table'; id: string; title: string; pattern: string; headings: string[]; rows: string[][]; /** Columns where every value is a number. */ numeric: number[] }
export type Activity = Diagram | Graph | Formula | ChemicalEquation | DataTable

export interface Question extends LessonRef { id: string; conceptId: string; question: Text; options: Text[]; answer: number; explain: Text; /** Why each option is right or wrong, if there is something to say about it. */ why?: Text[] }
/** An earlier idea. `lesson` is null while no approved EchoMap explains it. */
export interface Idea { id: string; name: Text; why: string; lesson: { topicId: string; short: Text; detailed: Text; example: Text } | null; practice: Question[] }
export interface Lesson extends LessonRef { sections: Section[]; activities: Activity[]; questions: Question[]; ideas: Idea[] }
