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
type Draft = { /** Two vessels taught as one group. */ many?: true } & Omit<HeartPart, 'label' | 'cue' | 'orientation' | 'name' | Texts> & Record<Texts, { en: string }> & { name: [en: string, mr: string, hi: string]; side: 'right' | 'left' | 'middle'; depth: 'front' | 'middle' | 'back' }
const VIEWER = { right: 'left', left: 'right', middle: 'middle' } as const
const make = ({ name: [en, mr, hi], side, depth, many, ...p }: Draft): HeartPart => {
  const more = PART_WORDS[p.id]
  const text = (k: Texts): Words => w(p[k].en, ...more[k])
  const kind = many ? w('blood vessels', 'रक्तवाहिन्या', 'रक्त वाहिकाएँ') : KINDS[p.kind]
  return {
    ...p, name: w(en, mr, hi), cue: p.kind === 'septum' ? 'wall' : p.kind,
    orientation: { heartSide: side, viewerSide: VIEWER[side], depth },
    position: text('position'), short: text('short'), long: text('long'), touch: text('touch'),
    // The kind is left out where the name already says it.
    label: w(p.kind === 'valve' || p.kind === 'wall' ? en : `${en}, ${kind.en}`, p.kind === 'valve' || p.kind === 'wall' ? mr : `${mr}, ${kind.mr}`, p.kind === 'valve' || p.kind === 'wall' ? hi : `${hi}, ${kind.hi}`),
  }
}

const PASSAGE = {
  pump: 'The heart is a pump for blood.',
  four: 'The human heart has four chambers.',
  tilt: 'The heart is a tilted cone, with its broad base at the top and its tip pointing down towards the left side of the body.',
  door: 'A valve is like a one-way door: it lets blood go forward and stops it from coming back.',
  vessels: 'Blood vessels are tubes that carry blood.',
  cavae: 'The superior vena cava from above and the inferior vena cava from below bring oxygen-poor blood from the body.',
  ra: 'The right atrium receives blood from the body.',
  tricuspid: 'The tricuspid valve, which has three flaps, lies between the right atrium and the right ventricle.',
  rv: 'The right ventricle pumps blood to the lungs.',
  pv: 'The pulmonary valve lies between the right ventricle and the pulmonary artery.',
  trunk: 'The main pulmonary artery passes in front of the root of the aorta and divides into the left and right pulmonary arteries, which carry oxygen-poor blood to the lungs.',
  veins: 'Four pulmonary veins, two from each lung, bring oxygen-rich blood into the back of the left atrium.',
  la: 'The left atrium receives oxygen-rich blood from the lungs.',
  mitral: 'The mitral valve, also called the bicuspid valve, has two flaps and lies between the left atrium and the left ventricle.',
  lv: 'The left ventricle pumps blood to the whole body, so its wall is the thickest.',
  ratio: 'The wall of the left ventricle is about three times as thick as the wall of the right ventricle.',
  thin: 'The atria have thin walls, because they push blood only into the ventricles below them.',
  av: 'The aortic valve lies between the left ventricle and the aorta.',
  aorta: 'The aorta rises from the left ventricle, arches over the pulmonary arteries and carries oxygen-rich blood to the body.',
  septa: 'The interatrial septum separates the two atria, and the interventricular septum separates the two ventricles.',
  beat: 'In each beat both atria contract together, and then both ventricles contract together.',
}
export const HEART_SOURCES = PASSAGE
export const heartPassage = [
  PASSAGE.pump, PASSAGE.four, 'The two upper chambers are called atria and the two lower chambers are called ventricles.', PASSAGE.tilt, PASSAGE.ra, PASSAGE.rv, PASSAGE.la, PASSAGE.lv,
  PASSAGE.door, PASSAGE.tricuspid, PASSAGE.pv, PASSAGE.av, PASSAGE.mitral, PASSAGE.vessels, PASSAGE.cavae, PASSAGE.trunk, PASSAGE.veins, PASSAGE.aorta,
  PASSAGE.septa, PASSAGE.thin, PASSAGE.ratio, PASSAGE.beat,
].join(' ')

/** In the order a student meets them: the chambers, the valves, the vessels, then the walls. */
export const HEART: HeartPart[] = [
  make({
    id: 'right-atrium', letter: 'A', name: ['Right atrium', 'उजवे अलिंद', 'दायाँ अलिंद'], kind: 'chamber', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: 'Top room on the left side of the picture' }, short: { en: 'Blood from the body comes into it' },
    long: { en: 'An atrium is an upper chamber. This one sends the blood down to the right ventricle.' },
    touch: { en: 'Blood comes from the superior and inferior vena cava. It leaves downwards through the tricuspid valve.' },
    shapes: [{ d: cavity.ra, layer: 8 }], at: [290, 525], vibration: 'short', source: PASSAGE.ra, quiz: ['after-ra', 'ra-to-rv'],
  }),
  make({
    id: 'right-ventricle', letter: 'B', name: ['Right ventricle', 'उजवे निलय', 'दायाँ निलय'], kind: 'chamber', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: 'Below the right atrium, on the left side of the picture' }, short: { en: 'Pushes blood to the lungs' },
    long: { en: 'A ventricle is a lower chamber that pushes blood out of the heart. The lungs are close, so its wall can be thin.' },
    touch: { en: 'Blood enters through the tricuspid valve and leaves upwards through the pulmonary valve.' },
    shapes: [{ d: cavity.rv, layer: 13 }], at: [430, 770], vibration: 'double', source: PASSAGE.rv, quiz: ['ra-to-rv', 'after-rv'],
  }),
  make({
    id: 'left-atrium', letter: 'C', name: ['Left atrium', 'डावे अलिंद', 'बायाँ अलिंद'], kind: 'chamber', side: 'left', depth: 'back', oxygen: 'rich',
    position: { en: 'Top room on the right side of the picture' }, short: { en: 'Blood from the lungs comes into it' },
    long: { en: 'It sends the blood down to the left ventricle. It lies mostly towards the back of the heart.' },
    touch: { en: 'Blood enters from behind through the pulmonary veins. It leaves downwards through the mitral valve.' },
    shapes: [{ d: cavity.la, layer: 5 }], at: [745, 470], vibration: 'short', source: PASSAGE.la, quiz: [],
  }),
  make({
    id: 'left-ventricle', letter: 'D', name: ['Left ventricle', 'डावे निलय', 'बायाँ निलय'], kind: 'chamber', side: 'left', depth: 'middle', oxygen: 'rich',
    position: { en: 'Below the left atrium, on the right side of the picture' }, short: { en: 'Pushes blood to the body' },
    long: { en: 'It must push blood all the way round the body, so its wall is thick. It forms the tip of the heart.' },
    touch: { en: 'Blood enters through the mitral valve and leaves upwards through the aortic valve.' },
    shapes: [{ d: cavity.lv, layer: 10 }], at: [715, 745], vibration: 'long', source: PASSAGE.lv, quiz: ['find-lv', 'thickest'],
  }),
  make({
    id: 'tricuspid-valve', letter: 'E', name: ['Tricuspid valve', 'त्रिदली झडप', 'त्रिवलनी वाल्व'], kind: 'valve', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: 'Between the right atrium above it and the right ventricle below it, on the left side of the picture' }, short: { en: 'Lets blood pass from the right atrium to the right ventricle, and not back' },
    long: { en: 'It has three flaps. They close when the right ventricle contracts.' }, touch: { en: 'The right atrium is above it and the right ventricle is below it.' },
    shapes: [{ d: 'M 312 652 L 392 628', width: 52, layer: 15 }], detail: 'M 312 636 L 330 672 M 352 624 L 354 664 M 392 612 L 380 656', at: [352, 640], vibration: 'double', source: PASSAGE.tricuspid, quiz: ['ra-to-rv', 'after-ra'],
  }),
  make({
    id: 'pulmonary-valve', letter: 'F', name: ['Pulmonary valve', 'फुप्फुसीय झडप', 'फुफ्फुसीय वाल्व'], kind: 'valve', side: 'middle', depth: 'front', oxygen: 'poor',
    position: { en: 'Near the middle, between the right ventricle and the pulmonary artery' }, short: { en: 'Lets blood pass from the right ventricle to the pulmonary artery, and not back' },
    long: { en: 'It is a semilunar valve, which means its flaps are shaped like half moons.' }, touch: { en: 'The right ventricle is below it and the main pulmonary artery is above it. The root of the aorta passes behind.' },
    shapes: [{ d: 'M 498 500 L 565 545', width: 44, layer: 17 }], detail: 'M 498 500 C 502 522 520 534 531 522 C 535 544 552 556 565 545', at: [531, 522], vibration: 'double', source: PASSAGE.pv, quiz: ['after-rv'],
  }),
  make({
    id: 'aortic-valve', letter: 'G', name: ['Aortic valve', 'महाधमनी झडप', 'महाधमनी वाल्व'], kind: 'valve', side: 'middle', depth: 'middle', oxygen: 'rich',
    position: { en: 'Near the middle, between the left ventricle and the aorta' }, short: { en: 'Lets blood pass from the left ventricle to the aorta, and not back' },
    long: { en: 'It is a semilunar valve, which means its flaps are shaped like half moons.' }, touch: { en: 'The left ventricle is below it. The aorta rises from it and passes behind the right ventricle and the main pulmonary artery.' },
    shapes: [{ d: 'M 540 645 L 598 612', width: 44, layer: 15 }], detail: 'M 540 645 C 554 658 570 650 569 629 C 584 640 600 632 598 612', at: [569, 628], vibration: 'double', source: PASSAGE.av, quiz: [],
  }),
  make({
    id: 'mitral-valve', letter: 'H', name: ['Mitral valve', 'द्विदली झडप', 'द्विवलनी वाल्व'], kind: 'valve', side: 'left', depth: 'middle', oxygen: 'rich',
    position: { en: 'Between the left atrium above it and the left ventricle below it, on the right side of the picture' }, short: { en: 'Lets blood pass from the left atrium to the left ventricle, and not back' },
    long: { en: 'It is also called the bicuspid valve, because it has two flaps. They close when the left ventricle contracts.' }, touch: { en: 'The left atrium is above it and the left ventricle is below it.' },
    shapes: [{ d: 'M 640 576 L 738 582', width: 62, layer: 15 }], detail: 'M 640 548 L 676 606 M 738 554 L 700 608', at: [689, 572], vibration: 'double', source: PASSAGE.mitral, quiz: [],
  }),
  make({
    id: 'superior-vena-cava', letter: 'I', name: ['Superior vena cava', 'ऊर्ध्व महाशीर', 'ऊर्ध्व महाशिरा'], kind: 'vessel', side: 'right', depth: 'front', oxygen: 'poor',
    position: { en: 'Top tube on the left side of the picture' }, short: { en: 'Brings blood from the upper body to the right atrium' },
    long: { en: 'It collects blood from the head, arms and chest.' }, touch: { en: 'The right pulmonary artery passes behind it.' },
    shapes: [{ d: 'M 290 90 L 290 420', width: 70, layer: 6 }], at: [290, 200], vibration: 'short', source: PASSAGE.cavae, quiz: [],
  }),
  make({
    id: 'inferior-vena-cava', letter: 'J', name: ['Inferior vena cava', 'अधो महाशीर', 'निम्न महाशिरा'], kind: 'vessel', side: 'right', depth: 'middle', oxygen: 'poor',
    position: { en: 'Bottom tube on the left side of the picture' }, short: { en: 'Brings blood from the lower body to the right atrium' },
    long: { en: 'It collects blood from the legs and the belly.' }, touch: { en: 'It rises beside the right ventricle and opens into the floor of the right atrium.' },
    shapes: [{ d: 'M 238 960 L 238 630', width: 70, layer: 6 }], at: [238, 850], vibration: 'short', source: PASSAGE.cavae, quiz: [],
  }),
  make({
    id: 'right-pulmonary-artery', letter: 'K', name: ['Right pulmonary artery', 'उजवी फुप्फुसीय धमनी', 'दाईं फुफ्फुसीय धमनी'], kind: 'vessel', side: 'right', depth: 'back', oxygen: 'poor',
    position: { en: 'Branch on the left side of the picture' }, short: { en: 'Carries blood from the right ventricle to the right lung' },
    long: { en: 'It is called an artery because it carries blood away from the heart. Unlike most arteries, it carries oxygen-poor blood.' }, touch: { en: 'It begins at the main pulmonary artery. It passes behind the rising part of the aorta and behind the superior vena cava.' },
    shapes: [{ d: 'M 640 325 L 60 325', width: 62, layer: 2 }], at: [120, 325], vibration: 'short', source: PASSAGE.trunk, quiz: ['oxygen'],
  }),
  make({
    id: 'left-pulmonary-artery', letter: 'L', name: ['Left pulmonary artery', 'डावी फुप्फुसीय धमनी', 'बाईं फुफ्फुसीय धमनी'], kind: 'vessel', side: 'left', depth: 'middle', oxygen: 'poor',
    position: { en: 'Branch on the right side of the picture' }, short: { en: 'Carries blood from the right ventricle to the left lung' },
    long: { en: 'It is called an artery because it carries blood away from the heart. Unlike most arteries, it carries oxygen-poor blood.' }, touch: { en: 'It begins at the main pulmonary artery. The arch of the aorta passes above it.' },
    shapes: [{ d: 'M 640 325 L 940 325', width: 62, layer: 3 }], at: [880, 325], vibration: 'short', source: PASSAGE.trunk, quiz: ['oxygen'],
  }),
  make({
    id: 'right-pulmonary-veins', letter: 'M', name: ['Right pulmonary veins', 'उजव्या फुप्फुसीय शिरा', 'दाईं फुफ्फुसीय शिराएँ'], kind: 'vessel', many: true, side: 'right', depth: 'back', oxygen: 'rich',
    position: { en: "Two tubes on the left side of the picture" }, short: { en: 'Bring blood from the right lung to the left atrium' },
    long: { en: 'They are called veins because they carry blood towards the heart. Unlike most veins, they carry oxygen-rich blood.' }, touch: { en: 'They pass behind the right atrium and enter the left atrium from behind.' },
    shapes: [{ d: 'M 60 450 L 450 450', width: 42, layer: 1 }, { d: 'M 60 540 L 450 520', width: 42, layer: 1 }], at: [120, 450], vibration: 'short', source: PASSAGE.veins, quiz: ['oxygen'],
  }),
  make({
    id: 'left-pulmonary-veins', letter: 'N', name: ['Left pulmonary veins', 'डाव्या फुप्फुसीय शिरा', 'बाईं फुफ्फुसीय शिराएँ'], kind: 'vessel', many: true, side: 'left', depth: 'back', oxygen: 'rich',
    position: { en: "Two tubes on the right side of the picture" }, short: { en: 'Bring blood from the left lung to the left atrium' },
    long: { en: 'They are called veins because they carry blood towards the heart. Unlike most veins, they carry oxygen-rich blood.' }, touch: { en: 'They enter the left atrium from behind.' },
    shapes: [{ d: 'M 940 425 L 800 440', width: 42, layer: 1 }, { d: 'M 940 520 L 800 510', width: 42, layer: 1 }], at: [900, 429], vibration: 'short', source: PASSAGE.veins, quiz: ['oxygen'],
  }),
  make({
    id: 'aorta', letter: 'O', name: ['Aorta', 'महाधमनी', 'महाधमनी'], kind: 'vessel', side: 'left', depth: 'middle', oxygen: 'rich',
    position: { en: 'Big curved tube at the top' }, short: { en: 'Carries blood from the left ventricle to the body' },
    long: { en: 'It is the largest artery. Its root is hidden behind the main pulmonary artery. Its arch passes over the pulmonary arteries.' }, touch: { en: 'The rising part is in front of the right pulmonary artery. The part going down is behind the left pulmonary artery and the left atrium.' },
    shapes: [{ d: 'M 760 268 L 760 480', width: 84, layer: 1 }, { d: 'M 565 632 C 562 520 470 505 470 385 L 470 270 C 470 100 760 95 760 270', width: 84, layer: 11 }], at: [615, 143], vibration: 'long', source: PASSAGE.aorta, quiz: [],
  }),
  make({
    id: 'pulmonary-trunk', letter: 'P', name: ['Main pulmonary artery', 'मुख्य फुप्फुसीय धमनी', 'मुख्य फुफ्फुसीय धमनी'], kind: 'vessel', side: 'middle', depth: 'front', oxygen: 'poor',
    position: { en: 'In front, between the pulmonary valve and the two pulmonary arteries' }, short: { en: 'Carries blood from the right ventricle, and divides into the right and left pulmonary arteries' },
    long: { en: 'It is the first part of the pulmonary artery. It divides in two under the arch of the aorta.' }, touch: { en: 'It passes in front of the root of the aorta and in front of the left atrium.' },
    shapes: [{ d: 'M 531 522 C 566 465 640 420 640 296', width: 80, layer: 16 }], at: [603, 435], vibration: 'short', source: PASSAGE.trunk, quiz: ['after-rv', 'oxygen'],
  }),
  make({
    id: 'interatrial-septum', letter: 'Q', name: ['Interatrial septum', 'आंतरअलिंदी पटल', 'अंतराअलिंद पट'], kind: 'septum', side: 'middle', depth: 'middle', oxygen: null,
    position: { en: 'Between the two atria, in the upper middle' }, short: { en: 'Separates the right atrium from the left atrium' },
    long: { en: 'It keeps oxygen-poor blood and oxygen-rich blood from mixing in the atria.' }, touch: { en: 'The right atrium is on the left side of it in the picture. The left atrium is on the right side, further back, behind the aorta.' },
    shapes: [{ d: 'M 406 445 L 404 585', width: 34, layer: 9 }], at: [405, 520], vibration: 'short', source: PASSAGE.septa, quiz: [],
  }),
  make({
    id: 'interventricular-septum', letter: 'R', name: ['Interventricular septum', 'आंतरनिलयी पटल', 'अंतरानिलय पट'], kind: 'septum', side: 'middle', depth: 'middle', oxygen: null,
    position: { en: 'Between the two ventricles, sloping down towards the right side of the picture' }, short: { en: 'Separates the right ventricle from the left ventricle' },
    long: { en: 'It is thick muscle, like the wall of the left ventricle. It keeps oxygen-poor blood and oxygen-rich blood from mixing.' }, touch: { en: 'In the picture, the right ventricle is on the left side of it. The left ventricle is on the right side.' },
    shapes: [{ d: 'M 560 640 C 590 760 655 830 712 920 L 640 940 C 590 860 535 780 505 675 Z', layer: 14 }], at: [600, 800], vibration: 'long', source: PASSAGE.septa, quiz: [],
  }),
  make({
    id: 'right-atrium-wall', letter: 'S', name: ['Wall of the right atrium', 'उजव्या अलिंदाची भिंत', 'दाएँ अलिंद की भित्ति'], kind: 'wall', side: 'right', depth: 'front', oxygen: null,
    position: { en: 'Around the right atrium, on the left side of the picture' }, short: { en: 'Pushes blood down into the right ventricle' },
    long: { en: 'It is thin, because the blood travels only to the chamber below.' }, touch: { en: 'The right atrium is inside it.' },
    shapes: [{ d: cavity.ra, width: 2 * WALL.atrium, layer: 7 }], at: [196, 590], vibration: 'short', source: PASSAGE.thin, quiz: ['thickest'],
  }),
  make({
    id: 'left-atrium-wall', letter: 'T', name: ['Wall of the left atrium', 'डाव्या अलिंदाची भिंत', 'बाएँ अलिंद की भित्ति'], kind: 'wall', side: 'left', depth: 'back', oxygen: null,
    position: { en: 'Around the left atrium, on the right side of the picture, towards the back' }, short: { en: 'Pushes blood down into the left ventricle' },
    long: { en: 'It is thin, because the blood travels only to the chamber below.' }, touch: { en: 'The left atrium is inside it.' },
    shapes: [{ d: cavity.la, width: 2 * WALL.atrium, layer: 4 }], at: [834, 478], vibration: 'short', source: PASSAGE.thin, quiz: ['thickest'],
  }),
  make({
    id: 'right-ventricle-wall', letter: 'U', name: ['Wall of the right ventricle', 'उजव्या निलयाची भिंत', 'दाएँ निलय की भित्ति'], kind: 'wall', side: 'right', depth: 'front', oxygen: null,
    position: { en: 'Around the right ventricle, on the left side of the picture' }, short: { en: 'Pushes blood out to the lungs' },
    long: { en: 'It is about one third as thick as the wall of the left ventricle, because the lungs are close.' }, touch: { en: 'The right ventricle is inside it.' },
    shapes: [{ d: cavity.rv, width: 2 * WALL.rightVentricle, layer: 12 }], at: [395, 868], vibration: 'short', source: PASSAGE.ratio, quiz: ['thickest'],
  }),
  make({
    id: 'left-ventricle-wall', letter: 'V', name: ['Wall of the left ventricle', 'डाव्या निलयाची भिंत', 'बाएँ निलय की भित्ति'], kind: 'wall', side: 'left', depth: 'middle', oxygen: null,
    position: { en: 'Around the left ventricle, on the right side of the picture. It forms the tip of the heart' }, short: { en: 'Pushes blood out to the whole body' },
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
  ['lungs', 'right-pulmonary-veins'], ['lungs', 'left-pulmonary-veins'],
  ['right-pulmonary-veins', 'left-atrium'], ['left-pulmonary-veins', 'left-atrium'],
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
  ['right-atrium', 'in front of', 'right-pulmonary-veins'],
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
  "The heart is a pump for blood. The heart's right side is on the left side of the picture. The heart's left side is on the right side of the picture. You learn it in four layers: the chambers, the valves, the major blood vessels, and then the whole heart.",
  'हृदय हा रक्ताचा पंप आहे. हृदयाची उजवी बाजू चित्राच्या डाव्या बाजूला आहे. हृदयाची डावी बाजू चित्राच्या उजव्या बाजूला आहे. तुम्ही ते चार थरांत शिकता: कप्पे, झडपा, मोठ्या रक्तवाहिन्या, आणि मग संपूर्ण हृदय.',
  'हृदय रक्त का पंप है। हृदय का दायाँ भाग चित्र के बाईं ओर है। हृदय का बायाँ भाग चित्र के दाईं ओर है। तुम इसे चार परतों में सीखते हो: कक्ष, वाल्व, बड़ी रक्त वाहिकाएँ, और फिर पूरा हृदय।',
)
export const LUNGS = { name: w('Lungs', 'फुप्फुसे', 'फेफड़े') }
export const BODY = { name: w('Body', 'शरीर', 'शरीर') }

// ---- Check yourself ----

/** An option is a part of the heart, or words of its own with the reason it is right or wrong. */
export type HeartOption = { part: string } | { text: Words; why: Words }
export interface HeartQuestion { id: string; /** The layer that asks it. Without one it belongs to the walls. */ layer?: 1 | 2 | 3 | 4; type: 'identify' | 'connection' | 'circulation' | 'understanding' | 'misconception'; ask: Words; options: HeartOption[]; answer: number; explain: Words }
export const HEART_QUESTIONS: HeartQuestion[] = [
  { id: 'find-lv', layer: 1, type: 'identify', ask: w('Find the left ventricle.', 'डावे निलय शोधा.', 'बायाँ निलय खोजो।'), options: [{ part: 'right-ventricle' }, { part: 'left-atrium' }, { part: 'left-ventricle' }, { part: 'right-atrium' }], answer: 2,
    explain: w("The left ventricle is the lower chamber on the heart's left, which is on your right in the picture.", 'डावे निलय हा हृदयाच्या डाव्या बाजूचा खालचा कप्पा आहे. चित्रात तो तुमच्या उजवीकडे आहे.', 'बायाँ निलय हृदय के बाईं ओर का निचला कक्ष है। चित्र में यह तुम्हारे दाईं ओर है।') },
  { id: 'after-ra', layer: 4, type: 'circulation', ask: w('Where does blood go after the right atrium?', 'उजव्या अलिंदानंतर रक्त कुठे जाते?', 'दाएँ अलिंद के बाद रक्त कहाँ जाता है?'), options: [{ part: 'right-ventricle' }, { part: 'left-atrium' }, { part: 'aorta' }], answer: 0,
    explain: w('It passes down through the tricuspid valve into the right ventricle.', 'ते त्रिदली झडपेतून खाली उजव्या निलयात जाते.', 'यह त्रिवलनी वाल्व से होकर नीचे दाएँ निलय में जाता है।') },
  { id: 'ra-to-rv', layer: 2, type: 'connection', ask: w('What connects the right atrium to the right ventricle?', 'उजवे अलिंद आणि उजवे निलय यांना काय जोडते?', 'दाएँ अलिंद को दाएँ निलय से क्या जोड़ता है?'), options: [{ part: 'mitral-valve' }, { part: 'tricuspid-valve' }, { part: 'pulmonary-valve' }], answer: 1,
    explain: w('The tricuspid valve lies between them. It has three flaps.', 'त्यांच्यामध्ये त्रिदली झडप आहे. तिला तीन पाकळ्या असतात.', 'उनके बीच त्रिवलनी वाल्व है। इसमें तीन पल्ले होते हैं।') },
  { id: 'valve-job', layer: 2, type: 'understanding', ask: w('Why does the heart need valves?', 'हृदयाला झडपा का लागतात?', 'हृदय को वाल्व क्यों चाहिए?'), options: [
    { text: w('To give the blood oxygen', 'रक्ताला ऑक्सिजन देण्यासाठी', 'रक्त को ऑक्सीजन देने के लिए'), why: w('Blood gets its oxygen in the lungs.', 'रक्ताला ऑक्सिजन फुप्फुसांमध्ये मिळतो.', 'रक्त को ऑक्सीजन फेफड़ों में मिलती है।') },
    { text: w('To stop blood from coming back', 'रक्त मागे येऊ नये म्हणून', 'रक्त को वापस आने से रोकने के लिए'), why: w('A valve is like a one-way door.', 'झडप ही एकाच दिशेने उघडणाऱ्या दारासारखी असते.', 'वाल्व एक ही ओर खुलने वाले दरवाज़े जैसा होता है।') },
    { text: w('To push the blood', 'रक्त ढकलण्यासाठी', 'रक्त को धकेलने के लिए'), why: w('The chambers push the blood. The valves only open and close.', 'कप्पे रक्त ढकलतात. झडपा फक्त उघडतात आणि बंद होतात.', 'कक्ष रक्त को धकेलते हैं। वाल्व केवल खुलते और बंद होते हैं।') }], answer: 1,
    explain: w('Valves let blood go forward and stop it from coming back, so it keeps moving the right way.', 'झडपा रक्ताला पुढे जाऊ देतात आणि मागे येऊ देत नाहीत, म्हणून रक्त योग्य दिशेने जात राहते.', 'वाल्व रक्त को आगे जाने देते हैं और वापस नहीं आने देते, इसलिए रक्त सही दिशा में चलता रहता है।') },
  { id: 'after-rv', layer: 4, type: 'circulation', ask: w('Where does blood travel after leaving the right ventricle?', 'उजव्या निलयातून निघाल्यावर रक्त कुठे जाते?', 'दाएँ निलय से निकलकर रक्त कहाँ जाता है?'), options: [
    { text: w('To the whole body, through the aorta', 'महाधमनीतून संपूर्ण शरीराकडे', 'महाधमनी से पूरे शरीर में'), why: w('That is where blood goes from the left ventricle.', 'डाव्या निलयातून निघालेले रक्त तिकडे जाते.', 'बाएँ निलय से निकला रक्त वहाँ जाता है।') },
    { text: w('To the lungs, through the pulmonary arteries', 'फुप्फुसीय धमन्यांमधून फुप्फुसांकडे', 'फुफ्फुसीय धमनियों से फेफड़ों में'), why: w('It needs to collect oxygen.', 'त्याला ऑक्सिजन घ्यायचा असतो.', 'उसे ऑक्सीजन लेनी होती है।') },
    { text: w('Straight to the left ventricle', 'थेट डाव्या निलयात', 'सीधे बाएँ निलय में'), why: w('A thick wall keeps the two ventricles apart.', 'एक जाड भिंत दोन्ही निलये वेगळी ठेवते.', 'एक मोटी दीवार दोनों निलयों को अलग रखती है।') }], answer: 1,
    explain: w('It passes through the pulmonary valve and the pulmonary arteries to the lungs, where it collects oxygen.', 'ते फुप्फुसीय झडपेतून आणि फुप्फुसीय धमन्यांमधून फुप्फुसांकडे जाते, आणि तिथे ऑक्सिजन घेते.', 'यह फुफ्फुसीय वाल्व और फुफ्फुसीय धमनियों से होकर फेफड़ों में जाता है, और वहाँ ऑक्सीजन लेता है।') },
  { id: 'thickest', type: 'understanding', ask: w('Which wall is thickest, and why?', 'कोणती भिंत सर्वांत जाड आहे, आणि का?', 'कौन सी भित्ति सबसे मोटी है, और क्यों?'), options: [
    { text: w('The left ventricle’s, because it pushes blood to the whole body', 'डाव्या निलयाची, कारण ती रक्त संपूर्ण शरीराकडे ढकलते', 'बाएँ निलय की, क्योंकि वह रक्त को पूरे शरीर में धकेलती है'), why: w('The longest journey needs the strongest push.', 'सर्वांत लांब प्रवासासाठी सर्वांत जोराचा धक्का लागतो.', 'सबसे लंबी यात्रा के लिए सबसे ज़ोर का धक्का चाहिए।') },
    { text: w('The left ventricle’s, because it holds much more blood', 'डाव्या निलयाची, कारण त्यात खूप जास्त रक्त मावते', 'बाएँ निलय की, क्योंकि उसमें बहुत ज़्यादा रक्त आता है'), why: w('The wall is right, but the reason is not. Both ventricles pump about the same amount of blood in each beat.', 'भिंत बरोबर आहे, पण कारण नाही. प्रत्येक ठोक्यात दोन्ही निलये साधारण सारखेच रक्त ढकलतात.', 'भित्ति सही है, पर कारण नहीं। हर धड़कन में दोनों निलय लगभग बराबर रक्त धकेलते हैं।') },
    { text: w('The right ventricle’s, because it pushes blood to the lungs', 'उजव्या निलयाची, कारण ती रक्त फुप्फुसांकडे ढकलते', 'दाएँ निलय की, क्योंकि वह रक्त को फेफड़ों में धकेलती है'), why: w('The lungs are close, so a thinner wall is enough.', 'फुप्फुसे जवळ आहेत, म्हणून पातळ भिंत पुरते.', 'फेफड़े पास हैं, इसलिए पतली भित्ति काफ़ी है।') }], answer: 0,
    explain: w('The wall of the left ventricle is about three times as thick as the right’s, because it must push blood all the way round the body.', 'डाव्या निलयाची भिंत उजव्या निलयाच्या भिंतीच्या सुमारे तिप्पट जाड असते, कारण तिला रक्त संपूर्ण शरीरात ढकलावे लागते.', 'बाएँ निलय की भित्ति दाएँ निलय की भित्ति से लगभग तीन गुनी मोटी होती है, क्योंकि उसे रक्त पूरे शरीर में धकेलना होता है।') },
  { id: 'oxygen', layer: 3, type: 'misconception', ask: w('Do pulmonary arteries carry oxygen-rich or oxygen-poor blood?', 'फुप्फुसीय धमन्यांमध्ये ऑक्सिजनयुक्त रक्त असते की कमी ऑक्सिजन असलेले?', 'फुफ्फुसीय धमनियों में ऑक्सीजन युक्त रक्त होता है या कम ऑक्सीजन वाला?'), options: [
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
export const partByName = (label: string): HeartPart | undefined => { const name = label.trim().toLowerCase(); return HEART.find((p) => p.name.en.toLowerCase() === (OLD_NAMES[name] ?? name)) }
/** Names in lessons approved before the veins were taught in pairs. */
const OLD_NAMES: Record<string, string> = {
  'pulmonary trunk': 'main pulmonary artery', 'right upper pulmonary vein': 'right pulmonary veins', 'right lower pulmonary vein': 'right pulmonary veins',
  'left upper pulmonary vein': 'left pulmonary veins', 'left lower pulmonary vein': 'left pulmonary veins',
}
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
