// The heart: the single source for its parts. The sample lesson, both portals' drawings and the tests
// read from here. Names use the heart's own side. The view is from the front, so the heart's right
// side is on the viewer's left. See the Student Portal's docs/HEART_DIAGRAM_SPEC.md.
import type { Diagram } from './echomap.ts'
import { PART_WORDS } from './heartWords.ts'

export interface Words { en: string; mr: string; hi: string }
const w = (en: string, mr: string, hi: string): Words => ({ en, mr, hi })
export type Kind = 'chamber' | 'wall' | 'septum' | 'valve' | 'vessel'
/** Sounds come in these groups. A septum is a wall between two chambers. */
export type Cue = 'chamber' | 'wall' | 'valve' | 'vessel'
export type Oxygen = 'poor' | 'rich' | null

/** `d` uses only absolute M, L, C and Z. With `width` it is a band of that thickness, else a filled area.
 * A higher `layer` is nearer the front. A part can have pieces at different depths. */
export interface Shape { d: string; width?: number; layer: number }
export interface HeartPart {
  id: string
  /** Used on the picture and on the tactile version. */
  letter: string
  name: Words
  kind: Kind
  cue: Cue
  orientation: { heartSide: 'right' | 'left' | 'middle'; viewerSide: 'left' | 'right' | 'middle'; depth: 'front' | 'middle' | 'back' }
  oxygen: Oxygen
  position: Words
  short: Words
  long: Words
  /** What a finger is told on arrival, beyond the name. */
  touch: Words
  /** For keyboard and screen-reader lists. */
  label: Words
  quiz: string[]
  shapes: Shape[]
  /** Lines drawn on top, such as a valve's flaps. */
  detail?: string
  at: [x: number, y: number]
  vibration: 'short' | 'double' | 'long'
  /** The sentence of the sample passage that supports it. */
  source: string
}

export const VIEW = { x: 0, y: 70, width: 1000, height: 980 }
/** Thickness of the walls in the drawing. The left ventricle's is three times the right's. */
export const WALL = { atrium: 12, rightVentricle: 22, leftVentricle: 66 }

const cavity = {
  ra: 'M 215 455 C 225 405 350 400 378 445 C 392 500 392 570 380 610 C 360 650 230 655 210 620 C 190 570 195 510 215 455 Z',
  la: 'M 445 405 C 520 390 740 390 800 412 C 838 440 838 515 800 540 C 740 556 520 556 445 540 C 428 500 428 440 445 405 Z',
  rv: 'M 498 500 L 565 545 C 540 580 500 620 505 675 C 535 780 590 860 640 940 C 560 950 420 900 345 800 C 315 755 310 700 330 665 C 380 650 430 600 498 500 Z',
  lv: 'M 560 640 C 600 600 700 590 750 625 C 815 690 815 830 770 930 C 752 955 728 945 712 920 C 655 830 590 760 560 640 Z',
}

const KINDS: Record<Kind, Words> = { chamber: w('chamber', 'कप्पा', 'कक्ष'), wall: w('wall', 'भिंत', 'भित्ति'), septum: w('dividing wall', 'मधली भिंत', 'बीच की दीवार'), valve: w('valve', 'झडप', 'वाल्व'), vessel: w('blood vessel', 'रक्तवाहिनी', 'रक्त वाहिका') }
type Texts = 'position' | 'short' | 'long' | 'touch'
type Draft = Omit<HeartPart, 'label' | 'cue' | 'orientation' | 'name' | Texts> & Record<Texts, { en: string }> & { name: [en: string, mr: string, hi: string]; side: 'right' | 'left' | 'middle'; depth: 'front' | 'middle' | 'back' }
const VIEWER = { right: 'left', left: 'right', middle: 'middle' } as const
const make = ({ name: [en, mr, hi], side, depth, ...p }: Draft): HeartPart => {
  const more = PART_WORDS[p.id]
  const text = (k: Texts): Words => w(p[k].en, ...more[k])
  const kind = KINDS[p.kind]
  return {
    ...p, name: w(en, mr, hi), cue: p.kind === 'septum' ? 'wall' : p.kind,
    orientation: { heartSide: side, viewerSide: VIEWER[side], depth },
    position: text('position'), short: text('short'), long: text('long'), touch: text('touch'),
    // The kind is left out where the name already says it.
    label: w(p.kind === 'valve' || p.kind === 'wall' ? en : `${en}, ${kind.en}`, p.kind === 'valve' || p.kind === 'wall' ? mr : `${mr}, ${kind.mr}`, p.kind === 'valve' || p.kind === 'wall' ? hi : `${hi}, ${kind.hi}`),
  }
}

const PASSAGE = {
  four: 'The human heart has four chambers.',
  tilt: 'The heart is a tilted cone, with its broad base at the top and its tip pointing down towards the left side of the body.',
  cavae: 'The superior vena cava from above and the inferior vena cava from below bring oxygen-poor blood from the body.',
  ra: 'The right atrium receives blood from the body.',
  tricuspid: 'The tricuspid valve, which has three flaps, lies between the right atrium and the right ventricle.',
  rv: 'The right ventricle pumps blood to the lungs.',
  pv: 'The pulmonary valve lies between the right ventricle and the pulmonary trunk.',
  trunk: 'The pulmonary trunk passes in front of the root of the aorta and divides into the left and right pulmonary arteries, which carry oxygen-poor blood to the lungs.',
  veins: 'Four pulmonary veins, two from each lung, bring oxygen-rich blood into the back of the left atrium.',
  la: 'The left atrium receives oxygen-rich blood from the lungs.',
  mitral: 'The mitral valve, also called the bicuspid valve, has two flaps and lies between the left atrium and the left ventricle.',
  lv: 'The left ventricle pumps blood to the whole body, so its wall is the thickest.',
  ratio: 'The wall of the left ventricle is about three times as thick as the wall of the right ventricle.',
  thin: 'The atria have thin walls, because they push blood only into the ventricles below them.',
  av: 'The aortic valve lies between the left ventricle and the aorta.',
  aorta: 'The aorta rises from the left ventricle, arches over the pulmonary arteries and carries oxygen-rich blood to the body.',
  septa: 'The interatrial septum separates the two atria, and the interventricular septum separates the two ventricles.',
  valves: 'Valves between the atria and ventricles stop blood from flowing backwards.',
  beat: 'In each beat both atria contract together, and then both ventricles contract together.',
}
export const heartPassage = [
  PASSAGE.four, 'The two upper chambers are called atria and the two lower chambers are called ventricles.', PASSAGE.tilt, PASSAGE.septa,
  PASSAGE.cavae, PASSAGE.ra, PASSAGE.tricuspid, PASSAGE.rv, PASSAGE.pv, PASSAGE.trunk, PASSAGE.veins, PASSAGE.la, PASSAGE.mitral,
  PASSAGE.lv, PASSAGE.ratio, PASSAGE.thin, PASSAGE.av, PASSAGE.aorta, PASSAGE.valves, PASSAGE.beat,
].join(' ')

const vein = (id: string, letter: string, side: 'right' | 'left', upper: boolean, d: string, at: [number, number], name: [string, string, string]): HeartPart => make({
  id, letter, name, kind: 'vessel', side, depth: 'back', oxygen: 'rich', shapes: [{ d, width: 42, layer: 1 }], at, vibration: 'short', source: PASSAGE.veins, quiz: ['oxygen'],
  position: { en: `At the back, on the viewer's ${VIEWER[side]}: the ${upper ? 'upper' : 'lower'} of the two veins from the ${side} lung` },
  short: { en: `Brings oxygen-rich blood from the ${side} lung to the left atrium` },
  long: { en: 'It is called a vein because it carries blood towards the heart. Unlike most veins, it carries oxygen-rich blood.' },
  touch: { en: side === 'right' ? 'It passes behind the right atrium and enters the left atrium from behind.' : 'It enters the left atrium from behind.' },
})

/** In the order a student meets them: the chambers, then the way the blood travels, then the walls. */
export const HEART: HeartPart[] = [
  make({
    id: 'right-atrium', letter: 'A', name: ['Right atrium', 'उजवे अलिंद', 'दायाँ अलिंद'], kind: 'chamber', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: "Upper chamber on the heart's right, which is the viewer's left" }, short: { en: 'Receives oxygen-poor blood from the body' },
    long: { en: 'Blood arrives from above and from below through the two venae cavae. It leaves downwards through the tricuspid valve.' },
    touch: { en: 'A thin wall surrounds it. The interatrial septum is its inner side, and the tricuspid valve is in its floor.' },
    shapes: [{ d: cavity.ra, layer: 8 }], at: [290, 525], vibration: 'short', source: PASSAGE.ra, quiz: ['after-ra', 'ra-to-rv'],
  }),
  make({
    id: 'right-ventricle', letter: 'B', name: ['Right ventricle', 'उजवे निलय', 'दायाँ निलय'], kind: 'chamber', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: "Lower chamber on the heart's right, which is the viewer's left. It lies partly in front of the left ventricle" }, short: { en: 'Pumps oxygen-poor blood to the lungs' },
    long: { en: 'Blood enters through the tricuspid valve and leaves upwards through the pulmonary valve. The lungs are close, so its wall can be thin.' },
    touch: { en: 'Its upper end crosses in front of the root of the aorta. The interventricular septum is its inner side.' },
    shapes: [{ d: cavity.rv, layer: 13 }], at: [430, 770], vibration: 'double', source: PASSAGE.rv, quiz: ['ra-to-rv', 'after-rv'],
  }),
  make({
    id: 'left-atrium', letter: 'C', name: ['Left atrium', 'डावे अलिंद', 'बायाँ अलिंद'], kind: 'chamber', side: 'left', depth: 'back', oxygen: 'rich',
    position: { en: "Upper chamber on the heart's left, which is the viewer's right. It lies mostly towards the back" }, short: { en: 'Receives oxygen-rich blood from the lungs' },
    long: { en: 'Four pulmonary veins enter it from behind. Blood leaves downwards through the mitral valve.' },
    touch: { en: 'The aorta and the pulmonary trunk pass in front of part of it. The mitral valve is in its floor.' },
    shapes: [{ d: cavity.la, layer: 5 }], at: [745, 470], vibration: 'short', source: PASSAGE.la, quiz: [],
  }),
  make({
    id: 'left-ventricle', letter: 'D', name: ['Left ventricle', 'डावे निलय', 'बायाँ निलय'], kind: 'chamber', side: 'left', depth: 'middle', oxygen: 'rich',
    position: { en: "Lower chamber on the heart's left, which is the viewer's right. It forms the tip of the heart" }, short: { en: 'Pumps oxygen-rich blood to the whole body' },
    long: { en: 'Blood enters through the mitral valve and leaves upwards through the aortic valve. It must push blood all the way round the body, so its wall is thick.' },
    touch: { en: 'A thick wall surrounds it. The interventricular septum is its inner side.' },
    shapes: [{ d: cavity.lv, layer: 10 }], at: [715, 745], vibration: 'long', source: PASSAGE.lv, quiz: ['find-lv', 'thickest'],
  }),
  make({
    id: 'superior-vena-cava', letter: 'E', name: ['Superior vena cava', 'ऊर्ध्व महाशीर', 'ऊर्ध्व महाशिरा'], kind: 'vessel', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: "Above the right atrium, on the viewer's left" }, short: { en: 'Brings oxygen-poor blood from the upper body down to the right atrium' },
    long: { en: 'It collects blood from the head, arms and chest.' }, touch: { en: 'The right pulmonary artery passes behind it.' },
    shapes: [{ d: 'M 290 90 L 290 420', width: 70, layer: 6 }], at: [290, 200], vibration: 'short', source: PASSAGE.cavae, quiz: [],
  }),
  make({
    id: 'inferior-vena-cava', letter: 'F', name: ['Inferior vena cava', 'अधो महाशीर', 'निम्न महाशिरा'], kind: 'vessel', side: 'right', depth: 'middle', oxygen: 'poor',
    position: { en: "Below the right atrium, on the viewer's left" }, short: { en: 'Brings oxygen-poor blood from the lower body up to the right atrium' },
    long: { en: 'It collects blood from the legs and the belly.' }, touch: { en: 'It rises beside the right ventricle and opens into the floor of the right atrium.' },
    shapes: [{ d: 'M 238 960 L 238 630', width: 70, layer: 6 }], at: [238, 850], vibration: 'short', source: PASSAGE.cavae, quiz: [],
  }),
  make({
    id: 'tricuspid-valve', letter: 'G', name: ['Tricuspid valve', 'त्रिदली झडप', 'त्रिवलनी वाल्व'], kind: 'valve', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: "Between the right atrium above and the right ventricle below, on the viewer's left" }, short: { en: 'Lets blood pass from the right atrium to the right ventricle, and not back' },
    long: { en: 'It has three flaps. They close when the right ventricle contracts.' }, touch: { en: 'The right atrium is above it and the right ventricle is below it.' },
    shapes: [{ d: 'M 312 652 L 392 628', width: 52, layer: 15 }], detail: 'M 312 636 L 330 672 M 352 624 L 354 664 M 392 612 L 380 656', at: [352, 640], vibration: 'double', source: PASSAGE.tricuspid, quiz: ['ra-to-rv', 'after-ra'],
  }),
  make({
    id: 'pulmonary-valve', letter: 'H', name: ['Pulmonary valve', 'फुप्फुसीय झडप', 'फुफ्फुसीय वाल्व'], kind: 'valve', side: 'middle', depth: 'front', oxygen: 'poor',
    position: { en: 'At the front, near the middle, where the right ventricle meets the pulmonary trunk' }, short: { en: 'Lets blood pass from the right ventricle to the pulmonary trunk, and not back' },
    long: { en: 'It is a semilunar valve, which means its flaps are shaped like half moons.' }, touch: { en: 'The right ventricle is below it and the pulmonary trunk is above it. The root of the aorta passes behind.' },
    shapes: [{ d: 'M 498 500 L 565 545', width: 44, layer: 17 }], detail: 'M 498 500 C 502 522 520 534 531 522 C 535 544 552 556 565 545', at: [531, 522], vibration: 'double', source: PASSAGE.pv, quiz: ['after-rv'],
  }),
  make({
    id: 'pulmonary-trunk', letter: 'I', name: ['Pulmonary trunk', 'फुप्फुसीय धमनीकांड', 'फुफ्फुसीय धमनी कांड'], kind: 'vessel', side: 'middle', depth: 'front', oxygen: 'poor',
    position: { en: "At the front, rising from the right ventricle towards the viewer's right" }, short: { en: 'Carries oxygen-poor blood from the right ventricle to the two pulmonary arteries' },
    long: { en: 'It is the first part of the pulmonary artery. It divides in two under the arch of the aorta.' }, touch: { en: 'It passes in front of the root of the aorta and in front of the left atrium.' },
    shapes: [{ d: 'M 531 522 C 566 465 640 420 640 296', width: 80, layer: 16 }], at: [603, 435], vibration: 'short', source: PASSAGE.trunk, quiz: ['after-rv', 'oxygen'],
  }),
  make({
    id: 'right-pulmonary-artery', letter: 'J', name: ['Right pulmonary artery', 'उजवी फुप्फुसीय धमनी', 'दाईं फुफ्फुसीय धमनी'], kind: 'vessel', side: 'right', depth: 'back', oxygen: 'poor',
    position: { en: "Runs from the pulmonary trunk to the right lung, on the viewer's left" }, short: { en: 'Carries oxygen-poor blood to the right lung' },
    long: { en: 'It is called an artery because it carries blood away from the heart. Unlike most arteries, it carries oxygen-poor blood.' }, touch: { en: 'It passes behind the rising part of the aorta and behind the superior vena cava.' },
    shapes: [{ d: 'M 640 325 L 60 325', width: 62, layer: 2 }], at: [120, 325], vibration: 'short', source: PASSAGE.trunk, quiz: ['oxygen'],
  }),
  make({
    id: 'left-pulmonary-artery', letter: 'K', name: ['Left pulmonary artery', 'डावी फुप्फुसीय धमनी', 'बाईं फुफ्फुसीय धमनी'], kind: 'vessel', side: 'left', depth: 'middle', oxygen: 'poor',
    position: { en: "Runs from the pulmonary trunk to the left lung, on the viewer's right" }, short: { en: 'Carries oxygen-poor blood to the left lung' },
    long: { en: 'It is called an artery because it carries blood away from the heart. Unlike most arteries, it carries oxygen-poor blood.' }, touch: { en: 'The arch of the aorta passes above it. It crosses in front of the part of the aorta that goes down.' },
    shapes: [{ d: 'M 640 325 L 940 325', width: 62, layer: 3 }], at: [880, 325], vibration: 'short', source: PASSAGE.trunk, quiz: ['oxygen'],
  }),
  vein('right-upper-pulmonary-vein', 'L', 'right', true, 'M 60 450 L 450 450', [120, 450], ['Right upper pulmonary vein', 'उजवी वरची फुप्फुसीय शीर', 'दाईं ऊपरी फुफ्फुसीय शिरा']),
  vein('right-lower-pulmonary-vein', 'M', 'right', false, 'M 60 540 L 450 520', [120, 537], ['Right lower pulmonary vein', 'उजवी खालची फुप्फुसीय शीर', 'दाईं निचली फुफ्फुसीय शिरा']),
  vein('left-upper-pulmonary-vein', 'N', 'left', true, 'M 940 425 L 800 440', [900, 429], ['Left upper pulmonary vein', 'डावी वरची फुप्फुसीय शीर', 'बाईं ऊपरी फुफ्फुसीय शिरा']),
  vein('left-lower-pulmonary-vein', 'O', 'left', false, 'M 940 520 L 800 510', [900, 517], ['Left lower pulmonary vein', 'डावी खालची फुप्फुसीय शीर', 'बाईं निचली फुफ्फुसीय शिरा']),
  make({
    id: 'mitral-valve', letter: 'P', name: ['Mitral valve', 'द्विदली झडप', 'द्विवलनी वाल्व'], kind: 'valve', side: 'left', depth: 'middle', oxygen: 'rich',
    position: { en: "Between the left atrium above and the left ventricle below, on the viewer's right" }, short: { en: 'Lets blood pass from the left atrium to the left ventricle, and not back' },
    long: { en: 'It is also called the bicuspid valve, because it has two flaps. They close when the left ventricle contracts.' }, touch: { en: 'The left atrium is above it and the left ventricle is below it.' },
    shapes: [{ d: 'M 640 576 L 738 582', width: 62, layer: 15 }], detail: 'M 640 548 L 676 606 M 738 554 L 700 608', at: [689, 572], vibration: 'double', source: PASSAGE.mitral, quiz: [],
  }),
  make({
    id: 'aortic-valve', letter: 'Q', name: ['Aortic valve', 'महाधमनी झडप', 'महाधमनी वाल्व'], kind: 'valve', side: 'middle', depth: 'middle', oxygen: 'rich',
    position: { en: 'Near the middle, where the left ventricle meets the aorta' }, short: { en: 'Lets blood pass from the left ventricle to the aorta, and not back' },
    long: { en: 'It is a semilunar valve, which means its flaps are shaped like half moons.' }, touch: { en: 'The left ventricle is below it. The aorta rises from it and passes behind the right ventricle and the pulmonary trunk.' },
    shapes: [{ d: 'M 540 645 L 598 612', width: 44, layer: 15 }], detail: 'M 540 645 C 554 658 570 650 569 629 C 584 640 600 632 598 612', at: [569, 628], vibration: 'double', source: PASSAGE.av, quiz: [],
  }),
  make({
    id: 'aorta', letter: 'R', name: ['Aorta', 'महाधमनी', 'महाधमनी'], kind: 'vessel', side: 'left', depth: 'middle', oxygen: 'rich',
    position: { en: "Rises from the middle of the heart, arches at the top towards the viewer's right, then goes down at the back" }, short: { en: 'Carries oxygen-rich blood to the whole body' },
    long: { en: 'It is the largest artery. Its root is hidden behind the pulmonary trunk. Its arch passes over the pulmonary arteries.' }, touch: { en: 'The rising part is in front of the right pulmonary artery. The part going down is behind the left pulmonary artery and the left atrium.' },
    shapes: [{ d: 'M 760 268 L 760 480', width: 84, layer: 1 }, { d: 'M 565 632 C 562 520 470 505 470 385 L 470 270 C 470 100 760 95 760 270', width: 84, layer: 11 }], at: [615, 143], vibration: 'long', source: PASSAGE.aorta, quiz: [],
  }),
  make({
    id: 'interatrial-septum', letter: 'S', name: ['Interatrial septum', 'आंतरअलिंदी पटल', 'अंतराअलिंद पट'], kind: 'septum', side: 'middle', depth: 'middle', oxygen: null,
    position: { en: 'Between the two atria, in the upper middle' }, short: { en: 'Separates the right atrium from the left atrium' },
    long: { en: 'It keeps oxygen-poor blood and oxygen-rich blood from mixing in the atria.' }, touch: { en: "The right atrium is on the viewer's left of it. The left atrium is on the viewer's right, further back, behind the aorta." },
    shapes: [{ d: 'M 406 445 L 404 585', width: 34, layer: 9 }], at: [405, 520], vibration: 'short', source: PASSAGE.septa, quiz: [],
  }),
  make({
    id: 'interventricular-septum', letter: 'T', name: ['Interventricular septum', 'आंतरनिलयी पटल', 'अंतरानिलय पट'], kind: 'septum', side: 'middle', depth: 'middle', oxygen: null,
    position: { en: "Between the two ventricles, sloping down towards the viewer's right" }, short: { en: 'Separates the right ventricle from the left ventricle' },
    long: { en: 'It is thick muscle, like the wall of the left ventricle. It keeps oxygen-poor blood and oxygen-rich blood from mixing.' }, touch: { en: "The right ventricle is on the viewer's left of it. The left ventricle is on the viewer's right." },
    shapes: [{ d: 'M 560 640 C 590 760 655 830 712 920 L 640 940 C 590 860 535 780 505 675 Z', layer: 14 }], at: [600, 800], vibration: 'long', source: PASSAGE.septa, quiz: [],
  }),
  make({
    id: 'right-atrium-wall', letter: 'U', name: ['Wall of the right atrium', 'उजव्या अलिंदाची भिंत', 'दाएँ अलिंद की भित्ति'], kind: 'wall', side: 'right', depth: 'front', oxygen: null,
    position: { en: "Around the right atrium, on the viewer's left" }, short: { en: 'Pushes blood down into the right ventricle' },
    long: { en: 'It is thin, because the blood travels only to the chamber below.' }, touch: { en: 'The right atrium is inside it.' },
    shapes: [{ d: cavity.ra, width: 2 * WALL.atrium, layer: 7 }], at: [196, 590], vibration: 'short', source: PASSAGE.thin, quiz: ['thickest'],
  }),
  make({
    id: 'left-atrium-wall', letter: 'V', name: ['Wall of the left atrium', 'डाव्या अलिंदाची भिंत', 'बाएँ अलिंद की भित्ति'], kind: 'wall', side: 'left', depth: 'back', oxygen: null,
    position: { en: "Around the left atrium, on the viewer's right, towards the back" }, short: { en: 'Pushes blood down into the left ventricle' },
    long: { en: 'It is thin, because the blood travels only to the chamber below.' }, touch: { en: 'The left atrium is inside it.' },
    shapes: [{ d: cavity.la, width: 2 * WALL.atrium, layer: 4 }], at: [834, 478], vibration: 'short', source: PASSAGE.thin, quiz: ['thickest'],
  }),
  make({
    id: 'right-ventricle-wall', letter: 'W', name: ['Wall of the right ventricle', 'उजव्या निलयाची भिंत', 'दाएँ निलय की भित्ति'], kind: 'wall', side: 'right', depth: 'front', oxygen: null,
    position: { en: "Around the right ventricle, on the viewer's left" }, short: { en: 'Pushes blood out to the lungs' },
    long: { en: 'It is about one third as thick as the wall of the left ventricle, because the lungs are close.' }, touch: { en: 'The right ventricle is inside it.' },
    shapes: [{ d: cavity.rv, width: 2 * WALL.rightVentricle, layer: 12 }], at: [395, 868], vibration: 'short', source: PASSAGE.ratio, quiz: ['thickest'],
  }),
  make({
    id: 'left-ventricle-wall', letter: 'X', name: ['Wall of the left ventricle', 'डाव्या निलयाची भिंत', 'बाएँ निलय की भित्ति'], kind: 'wall', side: 'left', depth: 'middle', oxygen: null,
    position: { en: "Around the left ventricle, on the viewer's right. It forms the tip of the heart" }, short: { en: 'Pushes blood out to the whole body' },
    long: { en: 'It is the thickest wall, about three times as thick as the wall of the right ventricle. It must push blood all the way round the body.' }, touch: { en: 'The left ventricle is inside it.' },
    shapes: [{ d: cavity.lv, width: 2 * WALL.leftVentricle, layer: 9 }], at: [832, 780], vibration: 'long', source: PASSAGE.lv, quiz: ['thickest'],
  }),
]
export const partById = (id: string): HeartPart | undefined => HEART.find((p) => p.id === id)

/** Where blood goes, one step at a time. "What flows in" and "what flows out" are both read from this. */
export const FLOW: [from: string, to: string][] = [
  ['body', 'superior-vena-cava'], ['body', 'inferior-vena-cava'], ['superior-vena-cava', 'right-atrium'], ['inferior-vena-cava', 'right-atrium'],
  ['right-atrium', 'tricuspid-valve'], ['tricuspid-valve', 'right-ventricle'], ['right-ventricle', 'pulmonary-valve'], ['pulmonary-valve', 'pulmonary-trunk'],
  ['pulmonary-trunk', 'right-pulmonary-artery'], ['pulmonary-trunk', 'left-pulmonary-artery'], ['right-pulmonary-artery', 'lungs'], ['left-pulmonary-artery', 'lungs'],
  ['lungs', 'right-upper-pulmonary-vein'], ['lungs', 'right-lower-pulmonary-vein'], ['lungs', 'left-upper-pulmonary-vein'], ['lungs', 'left-lower-pulmonary-vein'],
  ['right-upper-pulmonary-vein', 'left-atrium'], ['right-lower-pulmonary-vein', 'left-atrium'], ['left-upper-pulmonary-vein', 'left-atrium'], ['left-lower-pulmonary-vein', 'left-atrium'],
  ['left-atrium', 'mitral-valve'], ['mitral-valve', 'left-ventricle'], ['left-ventricle', 'aortic-valve'], ['aortic-valve', 'aorta'], ['aorta', 'body'],
]
export const flowsInto = (id: string) => FLOW.filter(([, to]) => to === id).map(([from]) => from)
export const flowsOutOf = (id: string) => FLOW.filter(([from]) => from === id).map(([, to]) => to)

export type Relation = 'above' | 'below' | 'in front of' | 'behind' | 'inside' | 'around' | 'connected to'
/** Each fact is written once. The opposite, such as "below" for "above", is worked out. */
const SPACE: [string, 'above' | 'in front of' | 'inside', string][] = [
  ['superior-vena-cava', 'above', 'right-atrium'], ['right-atrium', 'above', 'inferior-vena-cava'], ['right-atrium', 'above', 'tricuspid-valve'], ['tricuspid-valve', 'above', 'right-ventricle'],
  ['left-atrium', 'above', 'mitral-valve'], ['mitral-valve', 'above', 'left-ventricle'], ['pulmonary-trunk', 'above', 'pulmonary-valve'], ['pulmonary-valve', 'above', 'right-ventricle'],
  ['aorta', 'above', 'aortic-valve'], ['aortic-valve', 'above', 'left-ventricle'], ['aorta', 'above', 'left-pulmonary-artery'], ['interatrial-septum', 'above', 'interventricular-septum'],
  ['pulmonary-trunk', 'in front of', 'aorta'], ['right-ventricle', 'in front of', 'aorta'], ['right-ventricle', 'in front of', 'left-ventricle'], ['pulmonary-trunk', 'in front of', 'left-atrium'], ['aorta', 'in front of', 'left-atrium'],
  ['aorta', 'in front of', 'right-pulmonary-artery'], ['superior-vena-cava', 'in front of', 'right-pulmonary-artery'], ['left-pulmonary-artery', 'in front of', 'aorta'],
  ['right-atrium', 'in front of', 'right-upper-pulmonary-vein'], ['right-atrium', 'in front of', 'right-lower-pulmonary-vein'],
  ['right-atrium', 'inside', 'right-atrium-wall'], ['left-atrium', 'inside', 'left-atrium-wall'], ['right-ventricle', 'inside', 'right-ventricle-wall'], ['left-ventricle', 'inside', 'left-ventricle-wall'],
]
const TOUCHING: [string, string][] = [
  ['interatrial-septum', 'right-atrium'], ['interatrial-septum', 'left-atrium'], ['interventricular-septum', 'right-ventricle'], ['interventricular-septum', 'left-ventricle'], ['interventricular-septum', 'left-ventricle-wall'],
]
const OPPOSITE = { above: 'below', 'in front of': 'behind', inside: 'around' } as const
/** Where a part lies next to the others, and what it joins. */
export function relationsOf(id: string): { relation: Relation; to: string }[] {
  const joined = [...flowsInto(id), ...flowsOutOf(id)].filter(partById)
  return [
    ...SPACE.flatMap(([a, relation, b]): { relation: Relation; to: string }[] => (a === id ? [{ relation, to: b }] : b === id ? [{ relation: OPPOSITE[relation], to: a }] : [])),
    ...[...joined, ...TOUCHING.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))].map((to) => ({ relation: 'connected to' as const, to })),
  ]
}

/** What lies on the far side of each relation: if A is above B, then B is "below it". */
export const RELATION_LABELS: Record<Relation, Words> = {
  above: w('Below it', 'याच्या खाली', 'इसके नीचे'), below: w('Above it', 'याच्या वर', 'इसके ऊपर'), 'in front of': w('Behind it', 'याच्या मागे', 'इसके पीछे'), behind: w('In front of it', 'याच्या पुढे', 'इसके आगे'),
  inside: w('Around it', 'याच्याभोवती', 'इसके चारों ओर'), around: w('Inside it', 'याच्या आत', 'इसके भीतर'), 'connected to': w('Joined to it', 'याला जोडलेले', 'इससे जुड़ा हुआ'),
}

export const INTRO: Words = w(
  "This is the heart cut open and seen from the front, so its right side is on your left. It is a tilted cone. The broad base is at the top, and the tip points down towards your right. There are four chambers, with valves between them and large blood vessels above, below and behind.",
  'हे उघडून समोरून पाहिलेले हृदय आहे, म्हणून त्याची उजवी बाजू तुमच्या डावीकडे आहे. ते एका तिरक्या शंकूसारखे आहे. रुंद तळ वर आहे आणि टोक खाली तुमच्या उजवीकडे आहे. चार कप्पे आहेत, त्यांच्यामध्ये झडपा आहेत, आणि वर, खाली व मागे मोठ्या रक्तवाहिन्या आहेत.',
  'यह खोलकर सामने से देखा गया हृदय है, इसलिए इसका दायाँ भाग तुम्हारे बाईं ओर है। यह एक तिरछे शंकु जैसा है। चौड़ा आधार ऊपर है और सिरा नीचे तुम्हारे दाईं ओर है। चार कक्ष हैं, उनके बीच वाल्व हैं, और ऊपर, नीचे तथा पीछे बड़ी रक्त वाहिकाएँ हैं।',
)

// ---- Follow the blood ----

/** One way round, taken from FLOW, with the line a finger follows inside each part. The lungs and the body are not in the picture. */
export const JOURNEY: { id: string; line: [number, number][] }[] = [
  { id: 'body', line: [] },
  { id: 'superior-vena-cava', line: [[290, 100], [290, 430]] },
  { id: 'right-atrium', line: [[290, 430], [290, 530], [345, 612]] },
  { id: 'tricuspid-valve', line: [[345, 612], [360, 670]] },
  { id: 'right-ventricle', line: [[360, 670], [420, 770], [470, 720], [475, 620], [518, 545]] },
  { id: 'pulmonary-valve', line: [[518, 545], [547, 500]] },
  { id: 'pulmonary-trunk', line: [[547, 500], [603, 435], [640, 330]] },
  { id: 'left-pulmonary-artery', line: [[640, 330], [930, 325]] },
  { id: 'lungs', line: [] },
  { id: 'left-upper-pulmonary-vein', line: [[930, 426], [815, 438]] },
  { id: 'left-atrium', line: [[815, 438], [745, 470], [690, 540]] },
  { id: 'mitral-valve', line: [[690, 540], [690, 610]] },
  { id: 'left-ventricle', line: [[690, 610], [745, 780], [670, 760], [592, 655]] },
  { id: 'aortic-valve', line: [[592, 655], [558, 605]] },
  { id: 'aorta', line: [[558, 605], [520, 510], [472, 400], [470, 270], [500, 185], [560, 148], [615, 141], [680, 150], [735, 195], [760, 275]] },
  { id: 'body', line: [] },
]
export const LUNGS = {
  name: w('Lungs', 'फुप्फुसे', 'फेफड़े'),
  text: w('The lungs are not in this picture. In the lungs, the blood gives up carbon dioxide and collects oxygen. It comes back through the pulmonary veins.', 'फुप्फुसे या चित्रात नाहीत. फुप्फुसांमध्ये रक्त कार्बन डायऑक्साइड सोडते आणि ऑक्सिजन घेते. ते फुप्फुसीय शिरांमधून परत येते.', 'फेफड़े इस चित्र में नहीं हैं। फेफड़ों में रक्त कार्बन डाइऑक्साइड छोड़ता है और ऑक्सीजन लेता है। वह फुफ्फुसीय शिराओं से वापस आता है।'),
}
export const BODY = {
  name: w('Body', 'शरीर', 'शरीर'),
  start: w('The journey starts in the body. The body has used the oxygen, so this blood is oxygen-poor. It returns to the heart through two large veins, the venae cavae.', 'प्रवास शरीरात सुरू होतो. शरीराने ऑक्सिजन वापरला आहे, म्हणून या रक्तात ऑक्सिजन कमी आहे. ते दोन मोठ्या शिरांमधून, म्हणजे महाशिरांमधून, हृदयाकडे परत येते.', 'यात्रा शरीर से शुरू होती है। शरीर ने ऑक्सीजन इस्तेमाल कर ली है, इसलिए इस रक्त में ऑक्सीजन कम है। यह दो बड़ी शिराओं, यानी महाशिराओं, से हृदय में लौटता है।'),
  end: w('The aorta carries the blood to the whole body, and the journey begins again. This is the route of the blood, not the order of the beats. In each beat both atria contract together, and then both ventricles contract together.', 'महाधमनी रक्त संपूर्ण शरीरात नेते आणि प्रवास पुन्हा सुरू होतो. हा रक्ताचा मार्ग आहे, ठोक्यांचा क्रम नाही. प्रत्येक ठोक्यात दोन्ही अलिंदे एकत्र आकुंचन पावतात, आणि मग दोन्ही निलये एकत्र आकुंचन पावतात.', 'महाधमनी रक्त को पूरे शरीर तक ले जाती है और यात्रा फिर शुरू होती है। यह रक्त का रास्ता है, धड़कनों का क्रम नहीं। हर धड़कन में दोनों अलिंद एक साथ सिकुड़ते हैं, और फिर दोनों निलय एक साथ सिकुड़ते हैं।'),
}

// ---- Check yourself ----

/** An option is a part of the heart, or words of its own with the reason it is right or wrong. */
export type HeartOption = { part: string } | { text: Words; why: Words }
export interface HeartQuestion { id: string; type: 'identify' | 'connection' | 'circulation' | 'understanding' | 'misconception'; ask: Words; options: HeartOption[]; answer: number; explain: Words }
export const HEART_QUESTIONS: HeartQuestion[] = [
  { id: 'find-lv', type: 'identify', ask: w('Find the left ventricle.', 'डावे निलय शोधा.', 'बायाँ निलय खोजो।'), options: [{ part: 'right-ventricle' }, { part: 'left-atrium' }, { part: 'left-ventricle' }, { part: 'right-atrium' }], answer: 2,
    explain: w("The left ventricle is the lower chamber on the heart's left, which is on your right in the picture.", 'डावे निलय हा हृदयाच्या डाव्या बाजूचा खालचा कप्पा आहे. चित्रात तो तुमच्या उजवीकडे आहे.', 'बायाँ निलय हृदय के बाईं ओर का निचला कक्ष है। चित्र में यह तुम्हारे दाईं ओर है।') },
  { id: 'after-ra', type: 'circulation', ask: w('Where does blood go after the right atrium?', 'उजव्या अलिंदानंतर रक्त कुठे जाते?', 'दाएँ अलिंद के बाद रक्त कहाँ जाता है?'), options: [{ part: 'right-ventricle' }, { part: 'left-atrium' }, { part: 'aorta' }], answer: 0,
    explain: w('It passes down through the tricuspid valve into the right ventricle.', 'ते त्रिदली झडपेतून खाली उजव्या निलयात जाते.', 'यह त्रिवलनी वाल्व से होकर नीचे दाएँ निलय में जाता है।') },
  { id: 'ra-to-rv', type: 'connection', ask: w('What connects the right atrium to the right ventricle?', 'उजवे अलिंद आणि उजवे निलय यांना काय जोडते?', 'दाएँ अलिंद को दाएँ निलय से क्या जोड़ता है?'), options: [{ part: 'mitral-valve' }, { part: 'tricuspid-valve' }, { part: 'pulmonary-valve' }], answer: 1,
    explain: w('The tricuspid valve lies between them. It has three flaps.', 'त्यांच्यामध्ये त्रिदली झडप आहे. तिला तीन पाकळ्या असतात.', 'उनके बीच त्रिवलनी वाल्व है। इसमें तीन पल्ले होते हैं।') },
  { id: 'after-rv', type: 'circulation', ask: w('Where does blood travel after leaving the right ventricle?', 'उजव्या निलयातून निघाल्यावर रक्त कुठे जाते?', 'दाएँ निलय से निकलकर रक्त कहाँ जाता है?'), options: [
    { text: w('To the whole body, through the aorta', 'महाधमनीतून संपूर्ण शरीराकडे', 'महाधमनी से पूरे शरीर में'), why: w('That is where blood goes from the left ventricle.', 'डाव्या निलयातून निघालेले रक्त तिकडे जाते.', 'बाएँ निलय से निकला रक्त वहाँ जाता है।') },
    { text: w('To the lungs, through the pulmonary trunk', 'फुप्फुसीय धमनीकांडातून फुप्फुसांकडे', 'फुफ्फुसीय धमनी कांड से फेफड़ों में'), why: w('It needs to collect oxygen.', 'त्याला ऑक्सिजन घ्यायचा असतो.', 'उसे ऑक्सीजन लेनी होती है।') },
    { text: w('Straight to the left ventricle', 'थेट डाव्या निलयात', 'सीधे बाएँ निलय में'), why: w('The interventricular septum keeps the two ventricles apart.', 'आंतरनिलयी पटल दोन्ही निलये वेगळी ठेवते.', 'अंतरानिलय पट दोनों निलयों को अलग रखता है।') }], answer: 1,
    explain: w('It passes through the pulmonary valve into the pulmonary trunk, and on to the lungs to collect oxygen.', 'ते फुप्फुसीय झडपेतून फुप्फुसीय धमनीकांडात आणि तिथून ऑक्सिजन घेण्यासाठी फुप्फुसांकडे जाते.', 'यह फुफ्फुसीय वाल्व से फुफ्फुसीय धमनी कांड में और फिर ऑक्सीजन लेने फेफड़ों में जाता है।') },
  { id: 'thickest', type: 'understanding', ask: w('Which wall is thickest, and why?', 'कोणती भिंत सर्वांत जाड आहे, आणि का?', 'कौन सी भित्ति सबसे मोटी है, और क्यों?'), options: [
    { text: w('The left ventricle’s, because it pushes blood to the whole body', 'डाव्या निलयाची, कारण ती रक्त संपूर्ण शरीराकडे ढकलते', 'बाएँ निलय की, क्योंकि वह रक्त को पूरे शरीर में धकेलती है'), why: w('The longest journey needs the strongest push.', 'सर्वांत लांब प्रवासासाठी सर्वांत जोराचा धक्का लागतो.', 'सबसे लंबी यात्रा के लिए सबसे ज़ोर का धक्का चाहिए।') },
    { text: w('The left ventricle’s, because it holds much more blood', 'डाव्या निलयाची, कारण त्यात खूप जास्त रक्त मावते', 'बाएँ निलय की, क्योंकि उसमें बहुत ज़्यादा रक्त आता है'), why: w('The wall is right, but the reason is not. Both ventricles pump about the same amount of blood in each beat.', 'भिंत बरोबर आहे, पण कारण नाही. प्रत्येक ठोक्यात दोन्ही निलये साधारण सारखेच रक्त ढकलतात.', 'भित्ति सही है, पर कारण नहीं। हर धड़कन में दोनों निलय लगभग बराबर रक्त धकेलते हैं।') },
    { text: w('The right ventricle’s, because it pushes blood to the lungs', 'उजव्या निलयाची, कारण ती रक्त फुप्फुसांकडे ढकलते', 'दाएँ निलय की, क्योंकि वह रक्त को फेफड़ों में धकेलती है'), why: w('The lungs are close, so a thinner wall is enough.', 'फुप्फुसे जवळ आहेत, म्हणून पातळ भिंत पुरते.', 'फेफड़े पास हैं, इसलिए पतली भित्ति काफ़ी है।') }], answer: 0,
    explain: w('The wall of the left ventricle is about three times as thick as the right’s, because it must push blood all the way round the body.', 'डाव्या निलयाची भिंत उजव्या निलयाच्या भिंतीच्या सुमारे तिप्पट जाड असते, कारण तिला रक्त संपूर्ण शरीरात ढकलावे लागते.', 'बाएँ निलय की भित्ति दाएँ निलय की भित्ति से लगभग तीन गुनी मोटी होती है, क्योंकि उसे रक्त पूरे शरीर में धकेलना होता है।') },
  { id: 'oxygen', type: 'misconception', ask: w('Do pulmonary arteries carry oxygen-rich or oxygen-poor blood?', 'फुप्फुसीय धमन्यांमध्ये ऑक्सिजनयुक्त रक्त असते की कमी ऑक्सिजन असलेले?', 'फुफ्फुसीय धमनियों में ऑक्सीजन युक्त रक्त होता है या कम ऑक्सीजन वाला?'), options: [
    { text: w('Oxygen-rich, because all arteries do', 'ऑक्सिजनयुक्त, कारण सर्व धमन्यांमध्ये तसेच असते', 'ऑक्सीजन युक्त, क्योंकि सब धमनियों में ऐसा ही होता है'), why: w('Most arteries do, but not these. An artery is named for carrying blood away from the heart, not for its oxygen.', 'बहुतेक धमन्यांमध्ये असते, पण यांत नाही. रक्त हृदयापासून दूर नेणाऱ्या वाहिनीला धमनी म्हणतात; ऑक्सिजनवरून हे नाव पडलेले नाही.', 'ज़्यादातर धमनियों में होता है, पर इनमें नहीं। रक्त को हृदय से दूर ले जाने वाली वाहिका धमनी कहलाती है; यह नाम ऑक्सीजन से नहीं आया।') },
    { text: w('Oxygen-poor, because the blood is on its way to the lungs', 'कमी ऑक्सिजन असलेले, कारण रक्त फुप्फुसांकडे चालले आहे', 'कम ऑक्सीजन वाला, क्योंकि रक्त फेफड़ों की ओर जा रहा है'), why: w('It has not collected oxygen yet.', 'त्याने अजून ऑक्सिजन घेतलेला नाही.', 'उसने अभी ऑक्सीजन नहीं ली है।') }], answer: 1,
    explain: w('They carry oxygen-poor blood. It is on its way to the lungs to collect oxygen, and the pulmonary veins bring it back oxygen-rich.', 'त्यांच्यात कमी ऑक्सिजन असलेले रक्त असते. ते ऑक्सिजन घेण्यासाठी फुप्फुसांकडे जाते, आणि फुप्फुसीय शिरा ऑक्सिजनयुक्त रक्त परत आणतात.', 'उनमें कम ऑक्सीजन वाला रक्त होता है। वह ऑक्सीजन लेने फेफड़ों में जाता है, और फुफ्फुसीय शिराएँ ऑक्सीजन युक्त रक्त वापस लाती हैं।') },
]

// ---- Drawing ----

export interface Piece extends Shape { part: HeartPart }
/** Every piece of the drawing, from the back to the front. */
export const PIECES: Piece[] = HEART.flatMap((part) => part.shapes.map((s) => ({ ...s, part }))).sort((a, b) => a.layer - b.layer)

const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10
/** The box around a part, as percentages of the picture. The drawing's own shapes are what a finger feels. */
export function regionOf(part: HeartPart) {
  const xs: number[] = []
  const ys: number[] = []
  for (const { d, width = 0 } of part.shapes) {
    const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number)
    for (let i = 0; i < n.length; i += 2) { xs.push(n[i] - width / 2, n[i] + width / 2); ys.push(n[i + 1] - width / 2, n[i + 1] + width / 2) }
  }
  const [x, right] = [Math.min(...xs), Math.max(...xs)].map((v) => clamp(((v - VIEW.x) / VIEW.width) * 100))
  const [y, bottom] = [Math.min(...ys), Math.max(...ys)].map((v) => clamp(((v - VIEW.y) / VIEW.height) * 100))
  return { x, y, width: Math.round((right - x) * 10) / 10, height: Math.round((bottom - y) * 10) / 10 }
}

/** Lessons name parts in their own words, so a drawing is matched by the English name. */
export const partByName = (label: string): HeartPart | undefined => HEART.find((p) => p.name.en.toLowerCase() === label.trim().toLowerCase())
/** The drawing fits a diagram only if it has a shape for each of its parts. Older lessons have just the four chambers. */
export const isHeart = (labels: string[]) => labels.length > 0 && labels.every(partByName)

/** The diagram as a lesson holds it, so a teacher reviews and approves every part. */
export const heartDiagram = (): Diagram => ({
  id: 'd1', title: 'The heart from the front', type: 'biological',
  introduction: INTRO.en,
  parts: HEART.map((p, i) => ({ id: p.id, label: p.name.en, labelMr: p.name.mr, function: p.short.en, position: p.position.en, region: regionOf(p), vibration: p.vibration, order: i + 1, sourceQuote: p.source })),
  relationships: FLOW.flatMap(([a, b], i) => {
    const [from, to] = [partById(a), partById(b)]
    if (!from || !to) return []
    return [{ id: `dr${i + 1}`, from: from.name.en, relation: 'passes blood to', to: to.name.en, kind: 'functional' as const, direction: 'one-way' as const, description: `Blood passes from the ${from.name.en.toLowerCase()} to the ${to.name.en.toLowerCase()}.`, sourceQuote: (from.kind === 'valve' ? from : to.kind === 'valve' ? to : from).source }]
  }),
})
