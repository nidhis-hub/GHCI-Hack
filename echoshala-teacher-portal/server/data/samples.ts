// Saved sample lessons, used for demonstration data and when no AI key is set.
// The passages were written for this project. They are NOT textbook excerpts.
// Some drafts contain deliberate errors so the checker and review can be shown.
import type { Concept, EchoMapContent, Reference } from '../../shared/echomap.ts'

type Explanation = Concept['text']['en']
const say = (short: string, detailed: string, example: string): Explanation => ({ short, detailed, example })

const concept = (
  id: string,
  names: [en: string, mr: string, hi: string],
  sourceQuote: string,
  en: Explanation,
  mr: Explanation,
  hi: Explanation,
  extra: Partial<Concept> = {},
): Concept => ({
  id,
  kind: 'concept',
  name: names[0],
  nameMr: names[1],
  nameHi: names[2],
  keyTerm: names[0],
  value: '',
  unit: '',
  text: { en, mr, hi },
  sourceQuote,
  ...extra,
})

const part = (
  id: string,
  label: string,
  labelMr: string,
  fn: string,
  position: string,
  [x, y, width, height]: [number, number, number, number],
  vibration: 'short' | 'double' | 'long',
  sourceQuote: string,
) => ({ id, label, labelMr, function: fn, position, region: { x, y, width, height }, vibration, order: Number(id.slice(1)), sourceQuote })

const empty = (): EchoMapContent => ({
  concepts: { items: [], relationships: [] },
  diagrams: { items: [] },
  graphs: { items: [] },
  equations: { items: [] },
  tables: { items: [] },
  prerequisites: { items: [] },
  learning: { mistakes: [], questions: [] },
})

export interface SampleLesson {
  key: string
  reference: Reference
  passage: string
  content: EchoMapContent
}

const C9 = 'Project sample text, Class 9'
const C8 = 'Project sample text, Class 8 basics'

const heart: SampleLesson = {
  key: 'heart',
  reference: { subject: 'Science', chapterNumber: 15, chapterName: 'Life Processes in Living Organisms', topic: 'Structure of the heart', textbook: C9, page: 'Sample 1' },
  passage:
    'The human heart has four chambers. The two upper chambers are called atria and the two lower chambers are called ventricles. The right atrium receives blood from the body. The right ventricle pumps blood to the lungs. The left atrium receives oxygen-rich blood from the lungs. The left ventricle pumps blood to the whole body, so its wall is the thickest. Valves between the atria and ventricles stop blood from flowing backwards.',
  content: {
    ...empty(),
    concepts: {
      items: [
        concept('c1', ['Heart chambers', 'हृदयाचे कप्पे', 'हृदय के कक्ष'], 'The human heart has four chambers.',
          say('The heart has four chambers.', 'Two atria are at the top and two ventricles are at the bottom. Blood enters the atria and leaves from the ventricles.', 'Think of a house with two rooms upstairs and two rooms downstairs.'),
          say('हृदयाला चार कप्पे असतात.', 'वरच्या दोन कप्प्यांना अलिंद आणि खालच्या दोन कप्प्यांना निलय म्हणतात.', 'वर दोन आणि खाली दोन खोल्या असलेल्या घराची कल्पना करा.'),
          say('हृदय में चार कक्ष होते हैं।', 'ऊपर के दो कक्ष अलिंद और नीचे के दो कक्ष निलय कहलाते हैं।', 'ऐसे घर की कल्पना करो जिसमें दो कमरे ऊपर और दो नीचे हों।'),
          { value: '4', unit: 'chambers' }),
        concept('c2', ['Heart valve', 'हृदयाची झडप', 'हृदय का वाल्व'], 'Valves between the atria and ventricles stop blood from flowing backwards.',
          say('A valve lets blood move one way only.', 'Valves sit between the atria and the ventricles. They close to stop blood from flowing backwards.', 'It works like a door that opens only one way.'),
          say('झडप रक्ताला एकाच दिशेने जाऊ देते.', 'अलिंद आणि निलय यांच्यामध्ये झडपा असतात. त्या रक्त मागे जाऊ देत नाहीत.', 'एकाच बाजूला उघडणाऱ्या दारासारखे हे काम करते.'),
          say('वाल्व रक्त को एक ही दिशा में जाने देता है।', 'अलिंद और निलय के बीच वाल्व होते हैं। वे रक्त को पीछे जाने से रोकते हैं।', 'यह एक ही ओर खुलने वाले दरवाज़े जैसा है।'),
          { kind: 'part' }),
        concept('c3', ['Heartbeat', 'हृदयाचे ठोके', 'दिल की धड़कन'], '',
          say('The heart beats about 72 times a minute.', 'Each beat pushes blood out of the ventricles.', 'Feel the beat at your wrist after a run.'),
          say('हृदय एका मिनिटात सुमारे ७२ वेळा धडधडते.', 'प्रत्येक ठोक्यात निलयातून रक्त बाहेर ढकलले जाते.', 'धावल्यानंतर मनगटावर ठोके जाणवतात.'),
          say('हृदय एक मिनट में लगभग 72 बार धड़कता है।', 'हर धड़कन में निलय से रक्त बाहर जाता है।', ''),
          { kind: 'value', value: '72', unit: 'beats per minute' }),
      ],
      relationships: [
        { id: 'r1', from: 'Heart valve', relation: 'prevents backflow between', to: 'Heart chambers', kind: 'functional', direction: 'one-way', description: 'Valves let blood move one way only, so it does not flow backwards.', sourceQuote: 'Valves between the atria and ventricles stop blood from flowing backwards.' },
      ],
    },
    diagrams: {
      items: [{
        id: 'd1', title: 'The four chambers', type: 'biological',
        introduction: 'The heart is shown from the front, so its right side is on your left. There are four parts: two at the top and two at the bottom.',
        parts: [
          part('p1', 'Right atrium', 'उजवे अलिंद', 'Receives blood from the body', 'Upper left of the picture', [8, 10, 38, 32], 'short', 'The right atrium receives blood from the body.'),
          part('p2', 'Left atrium', 'डावे अलिंद', 'Receives oxygen-rich blood from the lungs', 'Upper right of the picture', [54, 10, 38, 32], 'short', 'The left atrium receives oxygen-rich blood from the lungs.'),
          part('p3', 'Right ventricle', 'उजवे निलय', 'Pumps blood to the lungs', 'Lower left of the picture', [8, 50, 38, 40], 'double', 'The right ventricle pumps blood to the lungs.'),
          part('p4', 'Left ventricle', 'डावे निलय', 'Pumps blood to the whole body', 'Lower right of the picture', [54, 50, 38, 40], 'long', 'The left ventricle pumps blood to the whole body, so its wall is the thickest.'),
        ],
        relationships: [
          { id: 'dr1', from: 'Right atrium', relation: 'passes blood down to', to: 'Right ventricle', kind: 'functional', direction: 'one-way', description: 'Blood moves down from the atrium to the ventricle below it.', sourceQuote: 'Valves between the atria and ventricles' },
          { id: 'dr2', from: 'Left atrium', relation: 'passes blood down to', to: 'Left ventricle', kind: 'functional', direction: 'one-way', description: 'Blood moves down from the atrium to the ventricle below it.', sourceQuote: 'Valves between the atria and ventricles' },
        ],
      }],
    },
    prerequisites: { items: [{ id: 'q1', concept: 'Blood carries oxygen', neededFor: 'Heart chambers', why: 'The student must know why blood visits the lungs.', sourceQuote: 'oxygen-rich blood from the lungs' }] },
    learning: {
      mistakes: [{ id: 'm1', mistake: 'The right side of the heart is on the right of the picture.', why: 'Diagrams show the heart as if facing another person.', correction: 'In the picture, the right side of the heart is on your left.', teachingTip: 'Ask the student to imagine facing a friend and shaking hands.', sourceQuote: '' }],
      questions: [{ id: 'x1', kind: 'practice', question: 'Which chamber has the thickest wall?', options: ['Right atrium', 'Left atrium', 'Left ventricle'], answer: 2, explanation: 'The left ventricle pumps blood to the whole body, so it needs the thickest wall.', sourceQuote: 'so its wall is the thickest' }],
    },
  },
}

const bus: SampleLesson = {
  key: 'bus',
  reference: { subject: 'Science', chapterNumber: 1, chapterName: 'Laws of Motion', topic: 'Distance-time graph of a bus', textbook: C9, page: 'Sample 2' },
  passage:
    'A bus leaves the village at 0 minutes. After 10 minutes it has travelled 5 kilometres, and after 20 minutes it has travelled 10 kilometres. It then stops for passengers, so at 30 minutes the distance is still 10 kilometres. After the stop it moves faster and at 40 minutes it has travelled 20 kilometres. On a distance-time graph, a rising line means the bus is moving and a flat line means it has stopped. A steeper line means a greater speed. Velocity is the distance covered in a given direction in unit time.',
  content: {
    ...empty(),
    concepts: {
      items: [
        concept('c1', ['Distance-time graph', 'अंतर-काल आलेख', 'दूरी-समय आलेख'], 'a rising line means the bus is moving and a flat line means it has stopped',
          say('The graph shows how far the bus has gone at each moment.', 'A rising line means the bus is moving. A flat line means it has stopped.', 'As the bus goes towards the market the sound rises. At the bus stop the sound stays the same.'),
          say('बसने प्रत्येक क्षणी किती अंतर कापले हे आलेख दाखवतो.', 'चढती रेषा म्हणजे बस चालत आहे. सपाट रेषा म्हणजे बस थांबली आहे.', 'बस बाजाराकडे जाताना आवाज चढतो. थांब्यावर आवाज तसाच राहतो.'),
          say('आलेख बताता है कि बस हर क्षण कितनी दूर पहुँची।', 'चढ़ती रेखा का अर्थ है बस चल रही है। सपाट रेखा का अर्थ है बस रुकी है।', 'बस बाज़ार की ओर जाती है तो ध्वनि चढ़ती है। स्टॉप पर ध्वनि वैसी ही रहती है।')),
        concept('c2', ['Velocity', 'वेग', 'वेग'], 'Velocity is the distance covered in a given direction in unit time.',
          say('Velocity is distance in a given direction in unit time.', 'To find velocity you need both distance and time, and you must know the direction.', 'Two children walk from the well at the same speed but to different villages. Their velocities are different.'),
          say('एकक काळात ठराविक दिशेने कापलेले अंतर म्हणजे वेग.', 'वेग काढण्यासाठी अंतर आणि काळ दोन्ही लागतात. दिशाही माहीत हवी.', 'दोन मुले विहिरीपासून सारख्याच चालीने वेगवेगळ्या गावांकडे जातात. त्यांचे वेग वेगळे आहेत.'),
          say('इकाई समय में निश्चित दिशा में तय की गई दूरी वेग है।', 'वेग निकालने के लिए दूरी और समय दोनों चाहिए। दिशा भी पता होनी चाहिए।', 'दो बच्चे कुएँ से समान चाल से अलग-अलग गाँवों की ओर जाते हैं। उनके वेग अलग हैं।')),
      ],
      relationships: [{ id: 'r1', from: 'Velocity', relation: 'is shown by the steepness of', to: 'Distance-time graph', kind: 'dependency', direction: 'one-way', description: 'A steeper line means a greater speed.', sourceQuote: 'A steeper line means a greater speed.' }],
    },
    graphs: {
      items: [{ id: 'g1', title: 'Journey of the bus', type: 'line', xLabel: 'Time', xUnit: 'minutes', yLabel: 'Distance', yUnit: 'kilometres',
        points: [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 10 }, { x: 30, y: 10 }, { x: 40, y: 20 }],
        pattern: 'The line rises, stays flat from 20 to 30 minutes while the bus stops, then rises more steeply.', minPitchHz: 200, maxPitchHz: 1000,
        sourceQuote: 'at 30 minutes the distance is still 10 kilometres' }],
    },
    prerequisites: { items: [
      { id: 'q1', concept: 'Distance', neededFor: 'Velocity', why: 'Velocity compares distance with time.', sourceQuote: 'Velocity is the distance covered' },
      { id: 'q2', concept: 'Time', neededFor: 'Velocity', why: 'The same distance in less time means a greater velocity.', sourceQuote: 'in unit time' },
    ] },
    learning: {
      mistakes: [{ id: 'm1', mistake: 'A flat line means the bus is moving on a flat road.', why: 'The student reads the graph as a picture of the road.', correction: 'A flat line means the distance is not changing, so the bus has stopped.', teachingTip: 'Play the steady tone and ask whether the distance is changing.', sourceQuote: 'a flat line means it has stopped' }],
      questions: [
        { id: 'x1', kind: 'diagnostic', question: 'What two things do you need to find velocity?', options: ['Distance and time', 'Mass and time', 'Distance and mass'], answer: 0, explanation: 'Velocity is distance in a given direction in unit time.', sourceQuote: 'Velocity is the distance covered in a given direction in unit time.' },
        { id: 'x2', kind: 'practice', question: 'When was the bus stopped?', options: ['0 to 10 minutes', '20 to 30 minutes', '30 to 40 minutes'], answer: 1, explanation: 'The distance stayed at 10 kilometres from 20 to 30 minutes.', sourceQuote: 'at 30 minutes the distance is still 10 kilometres' },
      ],
    },
  },
}

const pump: SampleLesson = {
  key: 'pump',
  reference: { subject: 'Science', chapterNumber: 3, chapterName: 'Force and Pressure', topic: 'How a hand pump works', textbook: C8, page: 'Sample 3' },
  passage:
    'A hand pump lifts water from under the ground. When the handle is pushed down, the piston inside the cylinder moves up. The pressure below the piston falls, and water rises through the pipe into the cylinder. The foot valve at the bottom stops the water from going back down. When the handle is lifted, water passes above the piston. On the next stroke it flows out of the spout.',
  content: {
    ...empty(),
    concepts: {
      items: [concept('c1', ['Piston', 'दट्ट्या', 'पिस्टन'], 'the piston inside the cylinder moves up',
        say('The piston moves up and down inside the cylinder.', 'When the piston moves up, the pressure below it falls and water rises through the pipe.', 'It is like pulling the plunger of a syringe to draw in water.'),
        say('दट्ट्या नळकांड्यात वर-खाली होतो.', 'दट्ट्या वर गेला की त्याच्या खालचा दाब कमी होतो आणि पाणी नळीतून वर येते.', 'पिचकारीचा दट्ट्या ओढून पाणी आत घेण्यासारखे हे आहे.'),
        say('पिस्टन सिलेंडर में ऊपर-नीचे चलता है।', 'पिस्टन ऊपर जाता है तो उसके नीचे दाब घटता है और पानी पाइप से ऊपर आता है।', 'यह पिचकारी में पानी खींचने जैसा है।'), { kind: 'part' })],
      relationships: [{ id: 'r1', from: 'Piston', relation: 'lowers the pressure in', to: 'Cylinder', kind: 'cause', direction: 'one-way', description: 'When the piston moves up, the pressure below it falls.', sourceQuote: 'The pressure below the piston falls' }],
    },
    diagrams: {
      items: [{ id: 'd1', title: 'Parts of a hand pump', type: 'scientific',
        introduction: 'The pump stands upright. The handle and spout are at the top, the cylinder is in the middle and the foot valve is at the bottom.',
        parts: [
          part('p1', 'Handle', 'दांडा', 'Moves the piston', 'Top right', [58, 6, 36, 16], 'short', 'When the handle is pushed down'),
          part('p2', 'Spout', 'तोटी', 'Lets the water out', 'Upper left', [6, 16, 30, 16], 'short', 'it flows out of the spout'),
          part('p3', 'Piston', 'दट्ट्या', 'Moves up to lower the pressure', 'Centre', [38, 36, 24, 16], 'double', 'the piston inside the cylinder moves up'),
          part('p4', 'Foot valve', 'तळझडप', 'Stops water from going back down', 'Bottom centre', [38, 76, 24, 16], 'long', 'The foot valve at the bottom stops the water from going back down.'),
        ],
        relationships: [{ id: 'dr1', from: 'Handle', relation: 'moves', to: 'Piston', kind: 'cause', direction: 'one-way', description: 'Pushing the handle down makes the piston move up.', sourceQuote: 'When the handle is pushed down, the piston inside the cylinder moves up.' }] }],
    },
    prerequisites: { items: [{ id: 'q1', concept: 'Pressure', neededFor: 'Piston', why: 'Water rises because the pressure below the piston falls.', sourceQuote: 'The pressure below the piston falls' }] },
    learning: {
      mistakes: [{ id: 'm1', mistake: 'Pushing the handle down pushes the water down.', why: 'The hand moves down, so the student expects everything to move down.', correction: 'The handle is a lever. When it goes down, the piston goes up.', teachingTip: 'Use a ruler balanced on a finger to feel the two ends move in opposite directions.', sourceQuote: 'When the handle is pushed down, the piston inside the cylinder moves up.' }],
      questions: [{ id: 'x1', kind: 'practice', question: 'What stops the water from going back down?', options: ['The spout', 'The foot valve', 'The handle'], answer: 1, explanation: 'The foot valve closes and holds the water.', sourceQuote: 'The foot valve at the bottom stops the water from going back down.' }],
    },
  },
}

const pressure: SampleLesson = {
  key: 'pressure',
  reference: { subject: 'Science', chapterNumber: 3, chapterName: 'Force and Pressure', topic: 'Pressure: P = F / A', textbook: C8, page: 'Sample 4' },
  passage:
    'Pressure is the force acting on a unit area. It is found by dividing force by area. Force is measured in newtons and area in square metres, so pressure is measured in pascals. A force of 100 newtons on an area of 2 square metres gives a pressure of 50 pascals. The same force on a smaller area gives a greater pressure.',
  content: {
    ...empty(),
    concepts: {
      items: [concept('c1', ['Pressure', 'दाब', 'दाब'], 'Pressure is the force acting on a unit area.',
        say('Pressure is the force on each unit of area.', 'The same force on a smaller area gives a greater pressure.', 'A sharp sickle cuts grass easily because its edge is very thin.'),
        say('एकक क्षेत्रफळावर लावलेले बल म्हणजे दाब.', 'तेच बल लहान क्षेत्रफळावर लावले तर दाब जास्त होतो.', 'धारदार विळ्याची कड पातळ असते, म्हणून गवत सहज कापले जाते.'),
        say('इकाई क्षेत्रफल पर लगने वाला बल दाब है।', 'वही बल छोटे क्षेत्रफल पर लगे तो दाब अधिक होता है।', 'तेज़ हँसिया की धार पतली होती है, इसलिए घास आसानी से कटती है।'))],
      relationships: [{ id: 'r1', from: 'Smaller area', relation: 'increases', to: 'Pressure', kind: 'cause', direction: 'one-way', description: 'The same force on a smaller area gives a greater pressure.', sourceQuote: 'The same force on a smaller area gives a greater pressure.' }],
    },
    equations: { items: [{ id: 'e1', title: 'Pressure formula', kind: 'formula', expression: 'P = F / A', spoken: 'Pressure equals force divided by area.', operators: 'The slash means divide force by area.',
      symbols: [{ symbol: 'P', meaning: 'Pressure', unit: 'pascal' }, { symbol: 'F', meaning: 'Force', unit: 'newton' }, { symbol: 'A', meaning: 'Area', unit: 'square metre' }],
      example: '100 newtons divided by 2 square metres is 50 pascals.', sourceQuote: 'It is found by dividing force by area.' }] },
    prerequisites: { items: [{ id: 'q1', concept: 'Force', neededFor: 'Pressure', why: 'Pressure is worked out from force.', sourceQuote: 'Force is measured in newtons' }] },
    learning: {
      mistakes: [{ id: 'm1', mistake: 'Force and pressure are the same thing.', why: 'Both are felt as a push.', correction: 'Pressure also depends on the area the force acts on.', teachingTip: 'Press a coin flat and then on its edge with the same push.', sourceQuote: 'Pressure is the force acting on a unit area.' }],
      questions: [{ id: 'x1', kind: 'diagnostic', question: 'If the area becomes smaller and the force stays the same, what happens to pressure?', options: ['It falls', 'It rises', 'It stays the same'], answer: 1, explanation: 'The same force on a smaller area gives a greater pressure.', sourceQuote: 'The same force on a smaller area gives a greater pressure.' }],
    },
  },
}

const rusting: SampleLesson = {
  key: 'rusting',
  reference: { subject: 'Science', chapterNumber: 7, chapterName: 'Metals and Nonmetals', topic: 'Rusting of iron', textbook: C8, page: 'Sample 5' },
  passage:
    'Iron rusts when it is in contact with both air and water. The oxygen in air combines with iron to form a reddish-brown layer called rust, which is mainly iron oxide. A simple equation for this is 4Fe + 3O2 gives 2Fe2O3. Paint or oil keeps air and water away from the iron and so prevents rusting.',
  content: {
    ...empty(),
    concepts: {
      items: [concept('c1', ['Rusting', 'गंजणे', 'जंग लगना'], 'Iron rusts when it is in contact with both air and water.',
        say('Iron rusts when both air and water touch it.', 'Oxygen from the air combines with iron. A reddish-brown layer called rust forms.', 'A plough left out in the rain feels rough because of rust.'),
        say('हवा आणि पाणी दोन्ही लागले की लोखंड गंजते.', 'हवेतील ऑक्सिजन लोखंडाशी संयोग पावतो आणि तांबूस तपकिरी थर तयार होतो.', 'पावसात राहिलेला नांगर गंजामुळे खरखरीत लागतो.'),
        say('हवा और पानी दोनों लगने पर लोहे में जंग लगता है।', 'हवा की ऑक्सीजन लोहे से मिलती है और लाल-भूरी परत बनती है।', 'बारिश में छोड़ा हल जंग के कारण खुरदरा लगता है।'))],
      relationships: [{ id: 'r1', from: 'Paint or oil', relation: 'prevents', to: 'Rusting', kind: 'cause', direction: 'one-way', description: 'Paint or oil keeps air and water away from the iron, so it does not rust.', sourceQuote: 'Paint or oil keeps air and water away from the iron' }],
    },
    // Deliberate error: the right-hand side should be 2Fe2O3.
    equations: { items: [{ id: 'e1', title: 'Iron and oxygen', kind: 'chemical', expression: '4Fe + 3O2 -> 3Fe2O3', spoken: 'Four iron plus three oxygen gives iron oxide.', operators: 'Plus means reacts with. The arrow means gives.',
      symbols: [{ symbol: 'Fe', meaning: 'Iron', unit: '' }, { symbol: 'O2', meaning: 'Oxygen', unit: '' }, { symbol: 'Fe2O3', meaning: 'Iron oxide, the main part of rust', unit: '' }],
      example: '', sourceQuote: 'A simple equation for this is 4Fe + 3O2 gives 2Fe2O3.' }] },
    prerequisites: { items: [{ id: 'q1', concept: 'Air contains oxygen', neededFor: 'Rusting', why: 'Oxygen is what combines with iron.', sourceQuote: 'The oxygen in air combines with iron' }] },
    learning: {
      mistakes: [{ id: 'm1', mistake: 'Water alone makes iron rust.', why: 'Rust is usually seen on wet things.', correction: 'Rusting needs both air and water.', teachingTip: 'Compare a nail in boiled water under oil with a nail in open water.', sourceQuote: 'both air and water' }],
      questions: [{ id: 'x1', kind: 'practice', question: 'What does iron need in order to rust?', options: ['Only water', 'Only air', 'Air and water'], answer: 2, explanation: 'Iron rusts when both air and water touch it.', sourceQuote: 'Iron rusts when it is in contact with both air and water.' }],
    },
  },
}

const well: SampleLesson = {
  key: 'well',
  reference: { subject: 'Science', chapterNumber: 5, chapterName: 'Water in Our Village', topic: 'Water level in a well', textbook: C9, page: 'Sample 6' },
  passage:
    'Villagers measured how deep the water was below the top of a well. In January the water was 4 metres down. In March it was 7 metres down, and in May it was 11 metres down. After the rains, in July, it was 5 metres down, and in September it was 2 metres down. The water is deepest before the rains and closest to the top after them.',
  content: {
    ...empty(),
    concepts: {
      items: [concept('c1', ['Groundwater level', 'भूजल पातळी', 'भूजल स्तर'], 'The water is deepest before the rains and closest to the top after them.',
        say('The water level in a well changes with the seasons.', 'The water goes down in summer and comes up after the rains.', 'In May the rope must be longer to fill the bucket.'),
        say('विहिरीतील पाण्याची पातळी ऋतूनुसार बदलते.', 'उन्हाळ्यात पाणी खाली जाते आणि पावसानंतर वर येते.', 'मे महिन्यात बादली भरायला लांब दोर लागतो.'),
        say('कुएँ का जल स्तर मौसम के साथ बदलता है।', 'गर्मी में पानी नीचे जाता है और बारिश के बाद ऊपर आता है।', 'मई में बाल्टी भरने के लिए लंबी रस्सी लगती है।'))],
      relationships: [{ id: 'r1', from: 'Rain', relation: 'raises', to: 'Groundwater level', kind: 'cause', direction: 'one-way', description: 'Rain brings the water closer to the top of the well.', sourceQuote: 'closest to the top after them' }],
    },
    // Deliberate error: the passage says 11 metres in May.
    tables: { items: [{ id: 't1', title: 'Depth of water below the top of the well', headings: ['Month', 'Depth (metres)'],
      rows: [['January', '4'], ['March', '7'], ['May', '12'], ['July', '5'], ['September', '2']],
      pattern: 'The depth grows until May, then falls after the rains.', sourceQuote: 'in May it was 11 metres down' }] },
    prerequisites: { items: [{ id: 'q1', concept: 'Measuring depth in metres', neededFor: 'Groundwater level', why: 'A larger number means the water is further down.', sourceQuote: 'In January the water was 4 metres down.' }] },
    learning: {
      mistakes: [{ id: 'm1', mistake: 'A bigger number means there is more water.', why: 'Bigger numbers often mean more.', correction: 'Here a bigger number means the water is further down, so there is less water.', teachingTip: 'Use two ropes of different lengths to compare May and September.', sourceQuote: 'The water is deepest before the rains' }],
      questions: [{ id: 'x1', kind: 'practice', question: 'In which month was the water closest to the top?', options: ['January', 'May', 'September'], answer: 2, explanation: 'In September the water was only 2 metres down.', sourceQuote: 'in September it was 2 metres down' }],
    },
  },
}

// The earlier ideas behind velocity. Approving it gives Concept Rescue something to teach.
const speed: SampleLesson = {
  key: 'speed',
  reference: { subject: 'Science', chapterNumber: 1, chapterName: 'Motion', topic: 'Speed', textbook: C9, page: 'Sample 7' },
  passage:
    'Distance is how far something has moved. It is measured in metres or kilometres. Time is how long the movement takes. It is measured in seconds, minutes or hours. Speed is the distance moved in each unit of time. It is found by dividing distance by time. A cart that moves 12 kilometres in 3 hours has a speed of 4 kilometres per hour.',
  content: {
    ...empty(),
    concepts: {
      items: [
        concept('c1', ['Distance', 'अंतर', 'दूरी'], 'Distance is how far something has moved.',
          say('Distance is how far something has moved.', 'We measure distance in metres or kilometres.', 'Counting your steps from home to the well tells you the distance.'),
          say('एखादी वस्तू किती दूर गेली ते म्हणजे अंतर.', 'अंतर मीटर किंवा किलोमीटरमध्ये मोजतात.', 'घरापासून विहिरीपर्यंतची पावले मोजली की अंतर कळते.'),
          say('कोई चीज़ कितनी दूर गई, वही दूरी है।', 'दूरी मीटर या किलोमीटर में नापते हैं।', 'घर से कुएँ तक के कदम गिनने से दूरी पता चलती है।')),
        concept('c2', ['Time', 'वेळ', 'समय'], 'Time is how long the movement takes.',
          say('Time is how long the movement takes.', 'We measure time in seconds, minutes or hours.', 'Two people walk to the same field. The one who arrives first took less time.'),
          say('हालचालीला किती वेळ लागतो ते म्हणजे वेळ.', 'वेळ सेकंद, मिनिटे किंवा तासांमध्ये मोजतात.', 'दोघे एकाच शेताकडे चालत जातात. जो आधी पोहोचतो त्याला कमी वेळ लागला.'),
          say('चलने में कितनी देर लगी, वही समय है।', 'समय सेकंड, मिनट या घंटों में नापते हैं।', 'दो लोग एक ही खेत तक चलते हैं। जो पहले पहुँचा, उसे कम समय लगा।')),
        concept('c3', ['Speed', 'चाल', 'चाल'], 'Speed is the distance moved in each unit of time.',
          say('Speed is the distance moved in each unit of time.', 'To find speed, divide distance by time.', 'A bicycle and a bullock cart leave together. The bicycle goes further in one hour, so its speed is greater.'),
          say('एकक वेळेत कापलेले अंतर म्हणजे चाल.', 'चाल काढण्यासाठी अंतराला वेळेने भागतात.', 'सायकल आणि बैलगाडी एकत्र निघतात. एका तासात सायकल जास्त दूर जाते, म्हणून तिची चाल जास्त.'),
          say('इकाई समय में तय की गई दूरी चाल है।', 'चाल निकालने के लिए दूरी को समय से भाग देते हैं।', 'साइकिल और बैलगाड़ी साथ निकलती हैं। एक घंटे में साइकिल ज़्यादा दूर जाती है, इसलिए उसकी चाल ज़्यादा है।')),
      ],
      relationships: [{ id: 'r1', from: 'Speed', relation: 'is found from', to: 'Distance', kind: 'dependency', direction: 'one-way', description: 'Speed is found by dividing distance by time.', sourceQuote: 'It is found by dividing distance by time.' }],
    },
    equations: { items: [{ id: 'e1', title: 'Speed formula', kind: 'formula', expression: 'v = d / t', spoken: 'Speed equals distance divided by time.', operators: 'The slash means divide distance by time.',
      symbols: [{ symbol: 'v', meaning: 'Speed', unit: 'kilometres per hour' }, { symbol: 'd', meaning: 'Distance', unit: 'kilometres' }, { symbol: 't', meaning: 'Time', unit: 'hours' }],
      example: '12 kilometres divided by 3 hours is 4 kilometres per hour.', sourceQuote: 'It is found by dividing distance by time.' }] },
    prerequisites: { items: [
      { id: 'q1', concept: 'Distance', neededFor: 'Speed', why: 'Speed is worked out from distance.', sourceQuote: 'dividing distance by time' },
      { id: 'q2', concept: 'Time', neededFor: 'Speed', why: 'Speed is worked out from time.', sourceQuote: 'dividing distance by time' },
    ] },
    learning: {
      mistakes: [{ id: 'm1', mistake: 'The thing that moved further is always faster.', why: 'The student looks at distance and forgets time.', correction: 'Speed also depends on how long the movement takes.', teachingTip: 'Let one student walk far slowly and another walk a short way quickly.', sourceQuote: 'Speed is the distance moved in each unit of time.' }],
      questions: [
        { id: 'x1', kind: 'diagnostic', question: 'Which of these is a distance?', options: ['12 kilometres', '3 hours', '4 kilometres per hour'], answer: 0, explanation: 'Kilometres tell how far something has moved.', sourceQuote: 'It is measured in metres or kilometres.' },
        { id: 'x2', kind: 'diagnostic', question: 'Which of these is a time?', options: ['12 kilometres', '3 hours', '4 kilometres per hour'], answer: 1, explanation: 'Hours tell how long the movement takes.', sourceQuote: 'It is measured in seconds, minutes or hours.' },
        { id: 'x3', kind: 'practice', question: 'A cart moves 12 kilometres in 3 hours. What is its speed?', options: ['4 kilometres per hour', '12 kilometres per hour', '3 kilometres per hour'], answer: 0, explanation: 'Divide 12 kilometres by 3 hours.', sourceQuote: 'A cart that moves 12 kilometres in 3 hours has a speed of 4 kilometres per hour.' },
      ],
    },
  },
}

export const samples: SampleLesson[] = [heart, bus, pump, pressure, rusting, well, speed]
