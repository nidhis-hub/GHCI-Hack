// The chapters and lessons that progress is measured against. Demonstration
// content: check it against the official textbook before a pilot.
import type { Chapter } from '../../shared/portal.ts'

const chapter = (id: string, name: string, lessons: (string | [title: string, mapId: string])[]): Chapter => ({
  id, name,
  lessons: lessons.map((l, i) => ({ id: `${id}-${i + 1}`, title: typeof l === 'string' ? l : l[0], mapId: typeof l === 'string' ? null : l[1] })),
})

export const chapters: Chapter[] = [
  chapter('life', 'Life Processes', ['What living things need', 'Food and nutrition', 'How plants make food', 'Digestion', 'Breathing', ['Structure of the heart', 'heart'], 'Blood and its journey', 'Removing waste']),
  chapter('motion', 'Motion', ['Moving and at rest', 'Distance and displacement', 'Speed', 'Velocity', ['Distance-time graph of a bus', 'bus']]),
  chapter('matter', 'Matter Around Us', ['What matter is made of', 'Solids', 'Liquids', 'Gases', 'Melting', 'Boiling', 'Evaporation', 'Cooling by evaporation', 'Pressure and gases', 'Changing state']),
  chapter('force', 'Force and Pressure', ['Push and pull', ['Pressure: P = F / A', 'pressure'], ['How a hand pump works', 'pump'], 'Pressure in daily life']),
]
