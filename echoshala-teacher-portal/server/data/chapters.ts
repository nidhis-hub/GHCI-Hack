// The chapters and lessons that progress is measured against. Demonstration
// content: check it against the official textbook before a pilot.
import type { Chapter } from '../../shared/portal.ts'
import { demoId } from './ids.ts'

const chapter = (id: string, name: string, lessons: string[]): Chapter => ({ id: demoId(id), name, lessons: lessons.map((title, i) => ({ id: demoId(`${id}-${i + 1}`), title })) })

export const chapters: Chapter[] = [
  chapter('life', 'Life Processes', ['What living things need', 'Food and nutrition', 'How plants make food', 'Digestion', 'Breathing', 'Structure of the heart', 'Blood and its journey', 'Removing waste']),
  chapter('motion', 'Motion', ['Moving and at rest', 'Distance and displacement', 'Speed', 'Velocity', 'Distance-time graph of a bus']),
  chapter('matter', 'Matter Around Us', ['What matter is made of', 'Solids', 'Liquids', 'Gases', 'Melting', 'Boiling', 'Evaporation', 'Cooling by evaporation', 'Pressure and gases', 'Changing state']),
  chapter('force', 'Force and Pressure', ['Push and pull', 'Pressure: P = F / A', 'How a hand pump works', 'Pressure in daily life']),
  chapter('metals', 'Metals and Nonmetals', ['Rusting of iron']),
  chapter('water', 'Water in Our Village', ['Water level in a well']),
]
