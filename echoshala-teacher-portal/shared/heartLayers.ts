// The heart chapter's four layers, and the twelve steps of the blood. Each layer adds to the one before it, on
// the same drawing. The sections a teacher approves are made from here, so students explore what was approved.
import { HEART, partById, type HeartPart, type Words } from './heart.ts'

const w = (en: string, mr: string, hi: string): Words => ({ en, mr, hi })
export type Level = 1 | 2 | 3 | 4
export interface HeartLayer {
  level: Level
  title: Words
  /** The same in English, for students who hear the lesson in Marathi or Hindi. */
  term: string
  /** Said when the layer opens. It ends with which side is which, because the picture is a mirror. */
  intro: Words
  example: Words
  /** What this layer teaches, in order. The last layer brings all of them together. */
  parts: string[]
  /** Drawn and named, but not counted. */
  also: string[]
}
const ids = (kind: HeartPart['kind']) => HEART.filter((p) => p.kind === kind && p.id !== 'pulmonary-trunk').map((p) => p.id)
const REMEMBER = w("Remember: the heart's right side is on the left side of the picture.", 'लक्षात ठेवा: हृदयाची उजवी बाजू चित्राच्या डाव्या बाजूला आहे.', 'याद रखो: हृदय का दायाँ भाग चित्र के बाईं ओर है।')
const and = (a: Words, b: Words) => w(`${a.en} ${b.en}`, `${a.mr} ${b.mr}`, `${a.hi} ${b.hi}`)

export const LAYERS: HeartLayer[] = [
  { level: 1, title: w('The four chambers', 'चार कप्पे', 'चार कक्ष'), term: 'Chambers', parts: ids('chamber'), also: [],
    intro: w("The heart is a pump for blood. It has four rooms. Each room is called a chamber. The heart's right side is on the left side of the picture. The heart's left side is on the right side of the picture. The two rooms on top are the atria. The two rooms below them are the ventricles.",
      'हृदय हा रक्ताचा पंप आहे. त्यात चार खोल्या आहेत. प्रत्येक खोलीला कप्पा म्हणतात. हृदयाची उजवी बाजू चित्राच्या डाव्या बाजूला आहे. हृदयाची डावी बाजू चित्राच्या उजव्या बाजूला आहे. वरच्या दोन खोल्या म्हणजे अलिंदे. त्यांच्या खालच्या दोन खोल्या म्हणजे निलये.',
      'हृदय रक्त का पंप है। इसमें चार कमरे हैं। हर कमरे को कक्ष कहते हैं। हृदय का दायाँ भाग चित्र के बाईं ओर है। हृदय का बायाँ भाग चित्र के दाईं ओर है। ऊपर के दो कमरे अलिंद हैं। उनके नीचे के दो कमरे निलय हैं।'),
    example: w('Think of a house with two rooms upstairs and two rooms downstairs.', 'वर दोन आणि खाली दोन खोल्या असलेल्या घराची कल्पना करा.', 'ऐसे घर की कल्पना करो जिसमें दो कमरे ऊपर और दो नीचे हों।') },
  { level: 2, title: w('The valves', 'झडपा', 'वाल्व'), term: 'Valves', parts: ids('valve'), also: [],
    intro: and(w('A valve is like a one-way door. It lets blood go forward and stops it from coming back. There are four valves. From left to right in the picture, they are the tricuspid, pulmonary, aortic and mitral valves.',
      'झडप ही एकाच दिशेने उघडणाऱ्या दारासारखी असते. ती रक्ताला पुढे जाऊ देते आणि मागे येऊ देत नाही. चार झडपा आहेत. चित्रात डावीकडून उजवीकडे त्या अशा आहेत: त्रिदली झडप, फुप्फुसीय झडप, महाधमनी झडप आणि द्विदली झडप.',
      'वाल्व एक ही ओर खुलने वाले दरवाज़े जैसा होता है। यह रक्त को आगे जाने देता है और वापस नहीं आने देता। चार वाल्व हैं। चित्र में बाईं से दाईं ओर वे ये हैं: त्रिवलनी वाल्व, फुफ्फुसीय वाल्व, महाधमनी वाल्व और द्विवलनी वाल्व।'), REMEMBER),
    example: w('Think of a gate that opens only outwards. People can leave through it, but nobody can come back in.', 'फक्त बाहेरच्या बाजूला उघडणाऱ्या फाटकाची कल्पना करा. त्यातून लोक बाहेर जाऊ शकतात, पण कोणीही परत आत येऊ शकत नाही.', 'ऐसे फाटक की कल्पना करो जो केवल बाहर की ओर खुलता है। उससे लोग बाहर जा सकते हैं, पर कोई वापस भीतर नहीं आ सकता।') },
  { level: 3, title: w('The major blood vessels', 'मोठ्या रक्तवाहिन्या', 'बड़ी रक्त वाहिकाएँ'), term: 'Blood vessels', parts: ids('vessel'), also: ['pulmonary-trunk'],
    intro: and(w('Blood vessels are tubes that carry blood. Veins bring blood to the heart. Arteries carry blood away from the heart. The pulmonary vessels join the heart to the lungs: the pulmonary arteries carry blood to the lungs, and the pulmonary veins bring it back.',
      'रक्तवाहिन्या म्हणजे रक्त वाहून नेणाऱ्या नळ्या. शिरा रक्त हृदयाकडे आणतात. धमन्या रक्त हृदयापासून दूर नेतात. फुप्फुसीय रक्तवाहिन्या हृदय आणि फुप्फुसे यांना जोडतात: फुप्फुसीय धमन्या रक्त फुप्फुसांकडे नेतात, आणि फुप्फुसीय शिरा ते परत आणतात.',
      'रक्त वाहिकाएँ वे नलियाँ हैं जो रक्त ले जाती हैं। शिराएँ रक्त को हृदय में लाती हैं। धमनियाँ रक्त को हृदय से दूर ले जाती हैं। फुफ्फुसीय वाहिकाएँ हृदय को फेफड़ों से जोड़ती हैं: फुफ्फुसीय धमनियाँ रक्त को फेफड़ों तक ले जाती हैं, और फुफ्फुसीय शिराएँ उसे वापस लाती हैं।'), REMEMBER),
    example: w('Think of a village road with one lane going to the market and one lane coming home.', 'बाजाराकडे जाणारी एक आणि घरी येणारी एक अशा दोन मार्गिका असलेल्या गावातील रस्त्याची कल्पना करा.', 'गाँव की ऐसी सड़क की कल्पना करो जिसमें एक लेन बाज़ार जाती है और एक लेन घर लौटती है।') },
  { level: 4, title: w('The whole heart', 'संपूर्ण हृदय', 'पूरा हृदय'), term: 'The whole heart', parts: [...ids('chamber'), ...ids('valve'), ...ids('vessel')], also: ['pulmonary-trunk'],
    intro: and(w('Now join all the layers. Follow the blood one step at a time. The right side of the heart sends blood to the lungs. The left side sends it to the body.',
      'आता सर्व थर एकत्र जोडा. एका वेळी एक पायरी, असे रक्ताच्या मार्गाने चला. हृदयाची उजवी बाजू रक्त फुप्फुसांकडे पाठवते. डावी बाजू ते शरीराकडे पाठवते.',
      'अब सब परतों को जोड़ो। एक-एक कदम रक्त के साथ चलो। हृदय का दायाँ भाग रक्त को फेफड़ों में भेजता है। बायाँ भाग उसे शरीर में भेजता है।'), REMEMBER),
    example: w('Think of a bus that passes the same bus stand twice. First it makes a short trip to the lungs. Then it makes a long trip round the body.', 'एकाच बस स्थानकावरून दोनदा जाणाऱ्या बसची कल्पना करा. आधी ती फुप्फुसांची छोटी फेरी करते. मग ती शरीराची मोठी फेरी करते.', 'ऐसी बस की कल्पना करो जो एक ही बस अड्डे से दो बार गुज़रती है। पहले वह फेफड़ों का छोटा चक्कर लगाती है। फिर वह शरीर का लंबा चक्कर लगाती है।') },
]
/** Beyond the four layers. */
export const WALLS = HEART.filter((p) => p.kind === 'septum' || p.kind === 'wall').map((p) => p.id)
export const BEAT = w('The route of the blood is not the order of the beats. In each beat both atria contract together, and then both ventricles contract together.', 'रक्ताचा मार्ग म्हणजे ठोक्यांचा क्रम नाही. प्रत्येक ठोक्यात दोन्ही अलिंदे एकत्र आकुंचन पावतात, आणि मग दोन्ही निलये एकत्र आकुंचन पावतात.', 'रक्त का रास्ता धड़कनों का क्रम नहीं है। हर धड़कन में दोनों अलिंद एक साथ सिकुड़ते हैं, और फिर दोनों निलय एक साथ सिकुड़ते हैं।')

/** The way round, in twelve steps. `line` is what a finger follows. Where a step has several vessels, it follows one of them. */
export interface JourneyStep { parts: string[]; text: Words; more?: Words; line: [number, number][] }
export const JOURNEY: JourneyStep[] = [
  { parts: ['superior-vena-cava', 'inferior-vena-cava'], line: [[290, 100], [290, 430]], text: w('The body sends blood to the superior and inferior vena cava.', 'शरीर रक्त ऊर्ध्व महाशीर आणि अधो महाशीर यांच्याकडे पाठवते.', 'शरीर रक्त को ऊर्ध्व महाशिरा और निम्न महाशिरा में भेजता है।'),
    more: w('The body has used the oxygen, so this blood is oxygen-poor.', 'शरीराने ऑक्सिजन वापरला आहे, म्हणून या रक्तात ऑक्सिजन कमी आहे.', 'शरीर ने ऑक्सीजन इस्तेमाल कर ली है, इसलिए इस रक्त में ऑक्सीजन कम है।') },
  { parts: ['right-atrium'], line: [[290, 430], [290, 530], [345, 612]], text: w('Blood enters the right atrium.', 'रक्त उजव्या अलिंदात येते.', 'रक्त दाएँ अलिंद में आता है।') },
  { parts: ['tricuspid-valve'], line: [[345, 612], [360, 670]], text: w('It passes the tricuspid valve.', 'ते त्रिदली झडपेतून जाते.', 'यह त्रिवलनी वाल्व से गुज़रता है।') },
  { parts: ['right-ventricle'], line: [[360, 670], [420, 770], [470, 720], [475, 620], [518, 545]], text: w('It enters the right ventricle.', 'ते उजव्या निलयात येते.', 'यह दाएँ निलय में आता है।') },
  { parts: ['pulmonary-valve'], line: [[518, 545], [547, 500]], text: w('It passes the pulmonary valve.', 'ते फुप्फुसीय झडपेतून जाते.', 'यह फुफ्फुसीय वाल्व से गुज़रता है।') },
  { parts: ['pulmonary-trunk', 'right-pulmonary-artery', 'left-pulmonary-artery'], line: [[547, 500], [603, 435], [640, 330], [930, 325]], text: w('It goes through the pulmonary arteries to the lungs. There it gets oxygen.', 'ते फुप्फुसीय धमन्यांमधून फुप्फुसांकडे जाते. तिथे त्याला ऑक्सिजन मिळतो.', 'यह फुफ्फुसीय धमनियों से फेफड़ों में जाता है। वहाँ इसे ऑक्सीजन मिलती है।'),
    more: w('The lungs are not in this picture.', 'फुप्फुसे या चित्रात नाहीत.', 'फेफड़े इस चित्र में नहीं हैं।') },
  { parts: ['left-pulmonary-veins', 'right-pulmonary-veins'], line: [[930, 426], [815, 438]], text: w('It returns through the pulmonary veins.', 'ते फुप्फुसीय शिरांमधून परत येते.', 'यह फुफ्फुसीय शिराओं से वापस आता है।'),
    more: w('Now this blood is oxygen-rich.', 'आता हे रक्त ऑक्सिजनयुक्त आहे.', 'अब यह रक्त ऑक्सीजन युक्त है।') },
  { parts: ['left-atrium'], line: [[815, 438], [745, 470], [690, 540]], text: w('It enters the left atrium.', 'ते डाव्या अलिंदात येते.', 'यह बाएँ अलिंद में आता है।') },
  { parts: ['mitral-valve'], line: [[690, 540], [690, 610]], text: w('It passes the mitral valve.', 'ते द्विदली झडपेतून जाते.', 'यह द्विवलनी वाल्व से गुज़रता है।') },
  { parts: ['left-ventricle'], line: [[690, 610], [745, 780], [670, 760], [592, 655]], text: w('It enters the left ventricle.', 'ते डाव्या निलयात येते.', 'यह बाएँ निलय में आता है।') },
  { parts: ['aortic-valve'], line: [[592, 655], [558, 605]], text: w('It passes the aortic valve.', 'ते महाधमनी झडपेतून जाते.', 'यह महाधमनी वाल्व से गुज़रता है।') },
  { parts: ['aorta'], line: [[558, 605], [520, 510], [472, 400], [470, 270], [500, 185], [560, 148], [615, 141], [680, 150], [735, 195], [760, 275]], text: w('It goes through the aorta to the body.', 'ते महाधमनीतून शरीराकडे जाते.', 'यह महाधमनी से शरीर में जाता है।'),
    more: w('The body uses the oxygen, and the journey begins again.', 'शरीर ऑक्सिजन वापरते, आणि प्रवास पुन्हा सुरू होतो.', 'शरीर ऑक्सीजन इस्तेमाल करता है, और यात्रा फिर शुरू होती है।') },
]

/** One layer as a section of the audio lesson: what the teacher approves and the student hears. */
export function layerSection(layer: HeartLayer, l: keyof Words) {
  const stop = l === 'hi' ? '।' : '.'
  const whole = layer.level === 4
  const about = (id: string) => { const p = partById(id)!; return `${p.name[l]}: ${p.position[l]}${stop} ${p.short[l]}${stop}` }
  const lines = whole ? JOURNEY.map((s) => `${s.text[l]}${s.more ? ` ${s.more[l]}` : ''}`) : layer.parts.map(about)
  return { short: layer.intro[l], detailed: [layer.intro[l], ...lines].join(' '), example: layer.example[l] }
}
