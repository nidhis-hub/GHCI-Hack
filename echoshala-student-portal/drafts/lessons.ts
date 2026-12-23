// Lesson text for the build script and tests only. The app loads the generated
// files, so a lesson that was not downloaded is truly unavailable offline.
// Written for this project. NOT textbook excerpts, and not yet checked by a teacher.
import { L, type DiagramPart, type Lesson, type Question, type Section, type Text } from './types.ts'

const section = (id: string, title: Text, term: string, short: Text, detailed: Text, example: Text): Section => ({ id, title, term, short, detailed, example })
const q = (id: string, conceptId: string, question: Text, options: Text[], answer: number, explain: Text): Question => ({ id, conceptId, question, options, answer, explain })
const part = (id: string, name: Text, position: Text, job: Text, importance: Text, detailed: Text, vibration: DiagramPart['vibration']): DiagramPart => ({ id, name, position, job, importance, detailed, vibration })

const minutes = L('minutes', 'मिनिटे', 'मिनट')
const same = (s: string) => L(s, s, s)

const bus: Lesson = {
  id: 'bus', version: 1,
  sections: [
    section('s1', L('What the graph tells you', 'आलेख काय सांगतो', 'आलेख क्या बताता है'), 'Distance-time graph',
      L('The graph shows how far the bus has gone at each moment.', 'बसने प्रत्येक क्षणी किती अंतर कापले हे आलेख दाखवतो.', 'आलेख बताता है कि बस हर क्षण कितनी दूर पहुँची।'),
      L('A bus leaves the village. After 10 minutes it has gone 5 kilometres, and after 20 minutes 10 kilometres. A rising line means the bus is moving.', 'बस गावातून निघते. 10 मिनिटांनी तिने 5 किलोमीटर आणि 20 मिनिटांनी 10 किलोमीटर अंतर कापले आहे. चढती रेषा म्हणजे बस चालत आहे.', 'बस गाँव से निकलती है। 10 मिनट बाद वह 5 किलोमीटर और 20 मिनट बाद 10 किलोमीटर दूर है। चढ़ती रेखा का अर्थ है कि बस चल रही है।'),
      L('As the bus goes towards the market, the sound rises.', 'बस बाजाराकडे जाताना आवाज चढत जातो.', 'बस बाज़ार की ओर जाती है तो ध्वनि चढ़ती जाती है।')),
    section('s2', L('When the bus stops', 'बस थांबते तेव्हा', 'जब बस रुकती है'), 'Flat line',
      L('A flat line means the bus has stopped.', 'सपाट रेषा म्हणजे बस थांबली आहे.', 'सपाट रेखा का अर्थ है कि बस रुकी है।'),
      L('From 20 to 30 minutes the distance stays at 10 kilometres. Time passes but the distance does not change, so the bus is standing still.', '20 ते 30 मिनिटांमध्ये अंतर 10 किलोमीटरच राहते. वेळ पुढे जाते पण अंतर बदलत नाही, म्हणून बस उभी आहे.', '20 से 30 मिनट के बीच दूरी 10 किलोमीटर ही रहती है। समय बीतता है पर दूरी नहीं बदलती, इसलिए बस खड़ी है।'),
      L('At the bus stop the sound stays the same.', 'थांब्यावर आवाज तसाच राहतो.', 'बस स्टॉप पर ध्वनि वैसी ही रहती है।')),
    section('s3', L('Steep means fast', 'जास्त चढ म्हणजे जास्त चाल', 'ज़्यादा चढ़ाई यानी तेज़ चाल'), 'Speed',
      L('A steeper line means a greater speed.', 'रेषा जितकी जास्त चढती, तितकी चाल जास्त.', 'रेखा जितनी ज़्यादा चढ़ती है, चाल उतनी अधिक है।'),
      L('From 30 to 40 minutes the bus covers 10 kilometres. At the start it needed 20 minutes for the same distance, so now it is faster.', '30 ते 40 मिनिटांमध्ये बस 10 किलोमीटर जाते. सुरुवातीला तेवढ्याच अंतराला 20 मिनिटे लागली होती, म्हणून आता चाल जास्त आहे.', '30 से 40 मिनट में बस 10 किलोमीटर जाती है। शुरू में इतनी ही दूरी में 20 मिनट लगे थे, इसलिए अब चाल तेज़ है।'),
      L('The sound climbs more quickly when the bus is faster.', 'बस वेगाने जाते तेव्हा आवाज पटकन चढतो.', 'बस तेज़ चलती है तो ध्वनि जल्दी चढ़ती है।')),
    section('s4', L('Speed and velocity', 'चाल आणि वेग', 'चाल और वेग'), 'Velocity',
      L('Velocity is distance in a given direction in unit time.', 'एकक काळात ठराविक दिशेने कापलेले अंतर म्हणजे वेग.', 'इकाई समय में निश्चित दिशा में तय की गई दूरी वेग है।'),
      L('To find velocity you need distance and time, and you must also know the direction. Speed does not need a direction.', 'वेग काढण्यासाठी अंतर आणि काळ लागतात, आणि दिशाही माहीत हवी. चाल सांगताना दिशा लागत नाही.', 'वेग निकालने के लिए दूरी और समय चाहिए, और दिशा भी पता होनी चाहिए। चाल बताने में दिशा नहीं लगती।'),
      L('Two children walk from the well at the same speed to different villages. Their velocities are different.', 'दोन मुले विहिरीपासून सारख्याच चालीने वेगवेगळ्या गावांकडे जातात. त्यांचे वेग वेगळे आहेत.', 'दो बच्चे कुएँ से समान चाल से अलग-अलग गाँवों की ओर जाते हैं। उनके वेग अलग हैं।')),
  ],
  activity: {
    kind: 'graph', title: L('Journey of the bus', 'बसचा प्रवास', 'बस की यात्रा'),
    intro: L('This line graph follows one bus for 40 minutes. It has 5 points.', 'हा रेषा आलेख एका बसचा 40 मिनिटांचा प्रवास दाखवतो. त्यात 5 बिंदू आहेत.', 'यह रेखा आलेख एक बस की 40 मिनट की यात्रा दिखाता है। इसमें 5 बिंदु हैं।'),
    pattern: L('The line rises, stays flat from 20 to 30 minutes while the bus stops, then rises more steeply.', 'रेषा चढते, 20 ते 30 मिनिटे बस थांबल्यामुळे सपाट राहते, आणि मग जास्त वेगाने चढते.', 'रेखा चढ़ती है, 20 से 30 मिनट तक बस रुकने से सपाट रहती है, फिर और तेज़ी से चढ़ती है।'),
    x: { label: L('Time', 'वेळ', 'समय'), unit: minutes }, y: { label: L('Distance', 'अंतर', 'दूरी'), unit: L('kilometres', 'किलोमीटर', 'किलोमीटर'), max: 20, step: 5 },
    points: [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 10 }, { x: 30, y: 10 }, { x: 40, y: 20 }], minHz: 200, maxHz: 1000,
  },
  questions: [
    q('bus-1', 'reading-graph', L('When was the bus stopped?', 'बस केव्हा थांबली होती?', 'बस कब रुकी थी?'),
      [L('0 to 10 minutes', '0 ते 10 मिनिटे', '0 से 10 मिनट'), L('20 to 30 minutes', '20 ते 30 मिनिटे', '20 से 30 मिनट'), L('30 to 40 minutes', '30 ते 40 मिनिटे', '30 से 40 मिनट')], 1,
      L('The distance stayed at 10 kilometres from 20 to 30 minutes.', '20 ते 30 मिनिटांमध्ये अंतर 10 किलोमीटरच राहिले.', '20 से 30 मिनट के बीच दूरी 10 किलोमीटर ही रही।')),
    q('bus-2', 'velocity', L('Which two things do you need to work out how fast the bus moves?', 'बस किती वेगाने जाते हे काढण्यासाठी कोणत्या दोन गोष्टी लागतात?', 'बस कितनी तेज़ चलती है, यह निकालने के लिए कौन सी दो चीज़ें चाहिए?'),
      [L('Mass and time', 'वस्तुमान आणि वेळ', 'द्रव्यमान और समय'), L('Distance and mass', 'अंतर आणि वस्तुमान', 'दूरी और द्रव्यमान'), L('Distance and time', 'अंतर आणि वेळ', 'दूरी और समय')], 2,
      L('Divide the distance by the time. For velocity, also say the direction.', 'अंतराला वेळेने भागा. वेगासाठी दिशाही सांगा.', 'दूरी को समय से भाग दो। वेग के लिए दिशा भी बताओ।')),
    q('bus-3', 'speed', L('In which part was the bus fastest?', 'कोणत्या भागात बस सर्वांत वेगाने गेली?', 'किस भाग में बस सबसे तेज़ थी?'),
      [L('30 to 40 minutes', '30 ते 40 मिनिटे', '30 से 40 मिनट'), L('10 to 20 minutes', '10 ते 20 मिनिटे', '10 से 20 मिनट'), L('20 to 30 minutes', '20 ते 30 मिनिटे', '20 से 30 मिनट')], 0,
      L('It covered 10 kilometres in those 10 minutes, which is the most in any 10 minutes.', 'त्या 10 मिनिटांत ती 10 किलोमीटर गेली. इतर कोणत्याही 10 मिनिटांपेक्षा हे जास्त आहे.', 'उन 10 मिनट में वह 10 किलोमीटर गई। यह किसी भी दूसरे 10 मिनट से अधिक है।')),
  ],
}

const pump: Lesson = {
  id: 'pump', version: 1,
  sections: [
    section('s1', L('What a hand pump does', 'हातपंप काय करतो', 'हैंडपंप क्या करता है'), 'Hand pump',
      L('A hand pump lifts water from under the ground.', 'हातपंप जमिनीखालचे पाणी वर आणतो.', 'हैंडपंप ज़मीन के नीचे से पानी ऊपर लाता है।'),
      L('The handle and spout are at the top. Below them is a long tube called the cylinder. A pipe goes down to the water.', 'दांडा आणि तोटी वर असतात. त्यांच्या खाली नळकांडे असते. एक नळी खाली पाण्यापर्यंत जाते.', 'हत्था और टोंटी ऊपर होते हैं। उनके नीचे सिलेंडर नाम की नली होती है। एक पाइप नीचे पानी तक जाता है।'),
      L('You may have used one in the village square.', 'गावाच्या चौकात तुम्ही तो वापरला असेल.', 'शायद तुमने गाँव के चौक में इसे चलाया हो।')),
    section('s2', L('The piston moves up', 'दट्ट्या वर जातो', 'पिस्टन ऊपर जाता है'), 'Piston',
      L('Pushing the handle down pulls the piston up.', 'दांडा खाली दाबला की दट्ट्या वर जातो.', 'हत्था नीचे दबाने पर पिस्टन ऊपर जाता है।'),
      L('When the piston moves up, the pressure below it falls. Air pressing on the water underground then pushes water up the pipe.', 'दट्ट्या वर गेला की त्याच्या खालचा दाब कमी होतो. मग जमिनीखालच्या पाण्यावरचा हवेचा दाब पाण्याला नळीतून वर ढकलतो.', 'पिस्टन ऊपर जाता है तो उसके नीचे दाब घटता है। तब ज़मीन के नीचे के पानी पर हवा का दाब पानी को पाइप में ऊपर धकेलता है।'),
      L('It is like pulling back the plunger of a syringe to draw in water.', 'पिचकारीचा दट्ट्या ओढून पाणी आत घेण्यासारखे हे आहे.', 'यह पिचकारी में पानी खींचने जैसा है।')),
    section('s3', L('The valve holds the water', 'झडप पाणी धरून ठेवते', 'वाल्व पानी को रोकता है'), 'Foot valve',
      L('The foot valve stops water from going back down.', 'तळझडप पाण्याला परत खाली जाऊ देत नाही.', 'फुट वाल्व पानी को वापस नीचे नहीं जाने देता।'),
      L('When you lift the handle, the piston comes down and water passes above it. On the next stroke that water flows out of the spout.', 'दांडा वर उचलला की दट्ट्या खाली येतो आणि पाणी त्याच्या वर जाते. पुढच्या वेळी ते पाणी तोटीतून बाहेर येते.', 'हत्था उठाने पर पिस्टन नीचे आता है और पानी उसके ऊपर चला जाता है। अगली बार वही पानी टोंटी से निकलता है।'),
      L('The valve works like a door that opens only one way.', 'झडप एकाच बाजूला उघडणाऱ्या दारासारखी काम करते.', 'वाल्व एक ही ओर खुलने वाले दरवाज़े जैसा है।')),
  ],
  activity: {
    kind: 'diagram', art: 'pump', title: L('Parts of a hand pump', 'हातपंपाचे भाग', 'हैंडपंप के भाग'),
    intro: L('The pump stands upright. The handle and the spout are at the top, the piston is inside the cylinder in the middle, and the foot valve is at the bottom. There are 4 parts to explore.', 'पंप उभा आहे. दांडा आणि तोटी वर आहेत, दट्ट्या मध्ये नळकांड्यात आहे आणि तळझडप सर्वांत खाली आहे. एकूण 4 भाग आहेत.', 'पंप सीधा खड़ा है। हत्था और टोंटी ऊपर हैं, पिस्टन बीच में सिलेंडर के अंदर है और फुट वाल्व सबसे नीचे है। कुल 4 भाग हैं।'),
    parts: [
      part('handle', L('Handle', 'दांडा', 'हत्था'), L('top right', 'वर उजवीकडे', 'ऊपर दाईं ओर'), L('moves the piston', 'दट्ट्याला हलवतो', 'पिस्टन को चलाता है'),
        L('Your push on it does the work.', 'तुमच्या जोरामुळे सर्व काम होते.', 'तुम्हारे ज़ोर से सारा काम होता है।'),
        L('The handle is a lever. When you push it down, its other end goes up and lifts the piston.', 'दांडा म्हणजे तरफ आहे. तो खाली दाबला की त्याचे दुसरे टोक वर जाते आणि दट्ट्याला उचलते.', 'हत्था एक उत्तोलक है। इसे नीचे दबाने पर दूसरा सिरा ऊपर जाता है और पिस्टन को उठाता है।'), 'short'),
      part('spout', L('Spout', 'तोटी', 'टोंटी'), L('upper left', 'वर डावीकडे', 'ऊपर बाईं ओर'), L('lets the water out', 'पाणी बाहेर सोडते', 'पानी बाहर निकालती है'),
        L('This is where you hold your pot.', 'इथे तुम्ही भांडे धरता.', 'यहीं तुम बर्तन रखते हो।'),
        L('Water lifted above the piston reaches the spout and flows out into your pot.', 'दट्ट्याच्या वर आलेले पाणी तोटीपर्यंत पोहोचते आणि भांड्यात पडते.', 'पिस्टन के ऊपर उठा पानी टोंटी तक पहुँचता है और बर्तन में गिरता है।'), 'short'),
      part('piston', L('Piston', 'दट्ट्या', 'पिस्टन'), L('centre, inside the cylinder', 'मध्यभागी, नळकांड्यात', 'बीच में, सिलेंडर के अंदर'), L('lowers the pressure below it by moving up', 'वर जाऊन खालचा दाब कमी करतो', 'ऊपर जाकर नीचे का दाब घटाता है'),
        L('Without it, no water would rise.', 'तो नसेल तर पाणी वर येणार नाही.', 'इसके बिना पानी ऊपर नहीं आएगा।'),
        L('The piston fits tightly in the cylinder. As it moves up, the pressure below it falls and water rises to fill the space.', 'दट्ट्या नळकांड्यात घट्ट बसतो. तो वर जाताना खालचा दाब कमी होतो आणि ती जागा भरायला पाणी वर येते.', 'पिस्टन सिलेंडर में कसकर बैठता है। उसके ऊपर जाने पर नीचे दाब घटता है और खाली जगह भरने पानी ऊपर आता है।'), 'double'),
      part('valve', L('Foot valve', 'तळझडप', 'फुट वाल्व'), L('bottom centre', 'खाली मध्यभागी', 'नीचे बीच में'), L('stops water from going back down', 'पाण्याला परत खाली जाण्यापासून रोखते', 'पानी को वापस नीचे जाने से रोकता है'),
        L('It keeps the lifted water in the pump.', 'वर आलेले पाणी ती पंपात धरून ठेवते.', 'यह ऊपर आए पानी को पंप में रोककर रखता है।'),
        L('The foot valve opens when water rises and closes when water tries to fall back.', 'पाणी वर येताना तळझडप उघडते आणि पाणी खाली जाऊ लागले की बंद होते.', 'पानी ऊपर आते समय फुट वाल्व खुलता है और पानी लौटने लगे तो बंद हो जाता है।'), 'long'),
    ],
    links: [
      L('The handle moves the piston.', 'दांडा दट्ट्याला हलवतो.', 'हत्था पिस्टन को चलाता है।'),
      L('The piston draws water up through the foot valve.', 'दट्ट्या तळझडपेतून पाणी वर ओढतो.', 'पिस्टन फुट वाल्व से पानी ऊपर खींचता है।'),
      L('Water above the piston flows out of the spout.', 'दट्ट्याच्या वरचे पाणी तोटीतून बाहेर येते.', 'पिस्टन के ऊपर का पानी टोंटी से निकलता है।'),
    ],
    overview: L('In short: the handle lifts the piston, the pressure below falls, water rises through the foot valve, and then it leaves by the spout.', 'थोडक्यात: दांडा दट्ट्याला उचलतो, खालचा दाब कमी होतो, पाणी तळझडपेतून वर येते आणि तोटीतून बाहेर पडते.', 'संक्षेप में: हत्था पिस्टन को उठाता है, नीचे दाब घटता है, पानी फुट वाल्व से ऊपर आता है और टोंटी से निकलता है।'),
  },
  questions: [
    q('pump-1', 'pump-parts', L('What stops the water from going back down?', 'पाण्याला परत खाली जाण्यापासून कोण रोखते?', 'पानी को वापस नीचे जाने से कौन रोकता है?'),
      [L('The spout', 'तोटी', 'टोंटी'), L('The foot valve', 'तळझडप', 'फुट वाल्व'), L('The handle', 'दांडा', 'हत्था')], 1,
      L('The foot valve closes and holds the water.', 'तळझडप बंद होते आणि पाणी धरून ठेवते.', 'फुट वाल्व बंद होकर पानी को रोकता है।')),
    q('pump-2', 'pump-rise', L('Why does water rise when the piston moves up?', 'दट्ट्या वर गेल्यावर पाणी वर का येते?', 'पिस्टन के ऊपर जाने पर पानी ऊपर क्यों आता है?'),
      [L('The pressure below the piston falls', 'दट्ट्याच्या खालचा दाब कमी होतो', 'पिस्टन के नीचे दाब घटता है'), L('The water becomes lighter', 'पाणी हलके होते', 'पानी हल्का हो जाता है'), L('The spout pulls the water', 'तोटी पाणी ओढते', 'टोंटी पानी खींचती है')], 0,
      L('Lower pressure below the piston lets the air outside push water up.', 'दट्ट्याखाली दाब कमी झाल्यामुळे बाहेरची हवा पाण्याला वर ढकलते.', 'पिस्टन के नीचे दाब घटने से बाहर की हवा पानी को ऊपर धकेलती है।')),
    q('pump-3', 'pump-parts', L('You push the handle down. Which way does the piston move?', 'तुम्ही दांडा खाली दाबता. दट्ट्या कोणत्या दिशेने जातो?', 'तुम हत्था नीचे दबाते हो। पिस्टन किस ओर जाता है?'),
      [L('Down', 'खाली', 'नीचे'), L('It does not move', 'तो हलत नाही', 'वह नहीं हिलता'), L('Up', 'वर', 'ऊपर')], 2,
      L('The handle is a lever, so its two ends move in opposite directions.', 'दांडा तरफ आहे, म्हणून त्याची दोन टोके विरुद्ध दिशांना जातात.', 'हत्था उत्तोलक है, इसलिए उसके दोनों सिरे उल्टी दिशाओं में चलते हैं।')),
  ],
}

const heart: Lesson = {
  id: 'heart', version: 1,
  sections: [
    section('s1', L('Four chambers', 'चार कप्पे', 'चार कक्ष'), 'Heart chambers',
      L('The human heart has four chambers.', 'मानवी हृदयाला चार कप्पे असतात.', 'मानव हृदय में चार कक्ष होते हैं।'),
      L('The two upper chambers are called atria. The two lower chambers are called ventricles. Blood enters the atria and leaves from the ventricles.', 'वरच्या दोन कप्प्यांना अलिंद आणि खालच्या दोन कप्प्यांना निलय म्हणतात. रक्त अलिंदात येते आणि निलयातून बाहेर जाते.', 'ऊपर के दो कक्ष अलिंद और नीचे के दो कक्ष निलय कहलाते हैं। रक्त अलिंद में आता है और निलय से बाहर जाता है।'),
      L('Think of a house with two rooms upstairs and two rooms downstairs.', 'वर दोन आणि खाली दोन खोल्या असलेल्या घराची कल्पना करा.', 'ऐसे घर की कल्पना करो जिसमें दो कमरे ऊपर और दो नीचे हों।')),
    section('s2', L('Two journeys of the blood', 'रक्ताचे दोन प्रवास', 'रक्त की दो यात्राएँ'), 'Oxygen',
      L('The right side sends blood to the lungs. The left side sends it to the body.', 'उजवी बाजू रक्त फुप्फुसांकडे पाठवते. डावी बाजू ते शरीराकडे पाठवते.', 'दायाँ भाग रक्त को फेफड़ों में भेजता है। बायाँ भाग उसे शरीर में भेजता है।'),
      L('In the lungs, blood takes in oxygen. It returns to the left side, which pumps it to the whole body.', 'फुप्फुसांत रक्त ऑक्सिजन घेते. मग ते डाव्या बाजूला परत येते आणि तिथून सर्व शरीराला जाते.', 'फेफड़ों में रक्त ऑक्सीजन लेता है। फिर वह बाएँ भाग में लौटता है, जो उसे पूरे शरीर में भेजता है।'),
      L('It is like a cart that loads at the store first and then delivers to every house.', 'आधी दुकानात माल भरून मग घरोघरी पोहोचवणाऱ्या गाडीसारखे हे आहे.', 'यह उस गाड़ी जैसा है जो पहले दुकान से माल भरती है और फिर घर-घर पहुँचाती है।')),
    section('s3', L('One-way doors', 'एकाच दिशेची दारे', 'एक ही ओर के दरवाज़े'), 'Heart valve',
      L('Valves let blood move one way only.', 'झडपा रक्ताला एकाच दिशेने जाऊ देतात.', 'वाल्व रक्त को एक ही दिशा में जाने देते हैं।'),
      L('Valves sit between the atria and the ventricles. They close to stop blood from flowing backwards.', 'अलिंद आणि निलय यांच्यामध्ये झडपा असतात. त्या बंद होऊन रक्त मागे जाऊ देत नाहीत.', 'अलिंद और निलय के बीच वाल्व होते हैं। वे बंद होकर रक्त को पीछे जाने से रोकते हैं।'),
      L('The foot valve of a hand pump does the same job for water.', 'हातपंपाची तळझडप पाण्यासाठी हेच काम करते.', 'हैंडपंप का फुट वाल्व पानी के लिए यही काम करता है।')),
  ],
  activity: {
    kind: 'diagram', art: 'heart', title: L('The four chambers', 'हृदयाचे चार कप्पे', 'हृदय के चार कक्ष'),
    intro: L('The heart is shown from the front, as if you face another person. So its right side is on your left. There are 4 parts: two at the top and two at the bottom.', 'हृदय समोरून दाखवले आहे, जणू समोर दुसरी व्यक्ती आहे. म्हणून त्याची उजवी बाजू तुमच्या डावीकडे आहे. एकूण 4 भाग आहेत: दोन वर आणि दोन खाली.', 'हृदय सामने से दिखाया गया है, जैसे सामने कोई दूसरा व्यक्ति हो। इसलिए उसका दायाँ भाग तुम्हारी बाईं ओर है। कुल 4 भाग हैं: दो ऊपर और दो नीचे।'),
    parts: [
      part('ra', L('Right atrium', 'उजवे अलिंद', 'दायाँ अलिंद'), L('upper left of the picture', 'चित्रात वर डावीकडे', 'चित्र में ऊपर बाईं ओर'), L('receives blood from the body', 'शरीराकडून रक्त घेते', 'शरीर से रक्त लेता है'),
        L('It is the first stop for blood coming back.', 'परत येणाऱ्या रक्ताचा हा पहिला थांबा आहे.', 'लौटने वाले रक्त का यह पहला पड़ाव है।'),
        L('Blood that has given its oxygen to the body arrives here. It then passes down to the right ventricle.', 'शरीराला ऑक्सिजन देऊन आलेले रक्त इथे येते. मग ते खाली उजव्या निलयात जाते.', 'शरीर को ऑक्सीजन देकर आया रक्त यहाँ आता है। फिर वह नीचे दाएँ निलय में जाता है।'), 'short'),
      part('la', L('Left atrium', 'डावे अलिंद', 'बायाँ अलिंद'), L('upper right of the picture', 'चित्रात वर उजवीकडे', 'चित्र में ऊपर दाईं ओर'), L('receives oxygen-rich blood from the lungs', 'फुप्फुसांकडून ऑक्सिजनयुक्त रक्त घेते', 'फेफड़ों से ऑक्सीजन वाला रक्त लेता है'),
        L('It collects the fresh blood.', 'ते ताजे रक्त गोळा करते.', 'यह ताज़ा रक्त इकट्ठा करता है।'),
        L('Blood that has picked up oxygen in the lungs arrives here. It then passes down to the left ventricle.', 'फुप्फुसांत ऑक्सिजन घेतलेले रक्त इथे येते. मग ते खाली डाव्या निलयात जाते.', 'फेफड़ों में ऑक्सीजन लेकर रक्त यहाँ आता है। फिर वह नीचे बाएँ निलय में जाता है।'), 'short'),
      part('rv', L('Right ventricle', 'उजवे निलय', 'दायाँ निलय'), L('lower left of the picture', 'चित्रात खाली डावीकडे', 'चित्र में नीचे बाईं ओर'), L('pumps blood to the lungs', 'रक्त फुप्फुसांकडे ढकलते', 'रक्त को फेफड़ों में भेजता है'),
        L('It sends blood to collect oxygen.', 'ते रक्ताला ऑक्सिजन घेण्यासाठी पाठवते.', 'यह रक्त को ऑक्सीजन लेने भेजता है।'),
        L('The lungs are close to the heart, so this chamber needs only a gentle push. Its wall is thinner than the left one.', 'फुप्फुसे हृदयाच्या जवळ असतात, म्हणून इथे कमी जोर पुरतो. याची भिंत डाव्या निलयापेक्षा पातळ असते.', 'फेफड़े हृदय के पास हैं, इसलिए यहाँ कम ज़ोर काफ़ी है। इसकी दीवार बाएँ निलय से पतली होती है।'), 'double'),
      part('lv', L('Left ventricle', 'डावे निलय', 'बायाँ निलय'), L('lower right of the picture', 'चित्रात खाली उजवीकडे', 'चित्र में नीचे दाईं ओर'), L('pumps blood to the whole body', 'संपूर्ण शरीराला रक्त पुरवते', 'पूरे शरीर में रक्त भेजता है'),
        L('It has the hardest job and the thickest wall.', 'याचे काम सर्वांत जड आहे आणि भिंत सर्वांत जाड आहे.', 'इसका काम सबसे कठिन है और दीवार सबसे मोटी।'),
        L('This chamber must push blood all the way to your toes and fingers, so its muscle is the strongest.', 'याला हातापायांच्या बोटांपर्यंत रक्त ढकलावे लागते, म्हणून याचे स्नायू सर्वांत मजबूत असतात.', 'इसे हाथ-पैर की उँगलियों तक रक्त भेजना होता है, इसलिए इसकी पेशी सबसे मज़बूत है।'), 'long'),
    ],
    links: [
      L('The right atrium passes blood down to the right ventricle.', 'उजवे अलिंद रक्त खाली उजव्या निलयात सोडते.', 'दायाँ अलिंद रक्त को नीचे दाएँ निलय में भेजता है।'),
      L('The left atrium passes blood down to the left ventricle.', 'डावे अलिंद रक्त खाली डाव्या निलयात सोडते.', 'बायाँ अलिंद रक्त को नीचे बाएँ निलय में भेजता है।'),
    ],
    overview: L('In short: blood comes from the body to the right side, goes to the lungs for oxygen, returns to the left side, and is pumped to the whole body.', 'थोडक्यात: रक्त शरीरातून उजव्या बाजूला येते, ऑक्सिजनसाठी फुप्फुसांत जाते, डाव्या बाजूला परत येते आणि सर्व शरीराला जाते.', 'संक्षेप में: रक्त शरीर से दाएँ भाग में आता है, ऑक्सीजन के लिए फेफड़ों में जाता है, बाएँ भाग में लौटता है और पूरे शरीर में जाता है।'),
  },
  questions: [
    q('heart-1', 'heart-chambers', L('Which chamber has the thickest wall?', 'कोणत्या कप्प्याची भिंत सर्वांत जाड असते?', 'किस कक्ष की दीवार सबसे मोटी होती है?'),
      [L('Right atrium', 'उजवे अलिंद', 'दायाँ अलिंद'), L('Left atrium', 'डावे अलिंद', 'बायाँ अलिंद'), L('Left ventricle', 'डावे निलय', 'बायाँ निलय')], 2,
      L('The left ventricle pumps blood to the whole body, so it needs the thickest wall.', 'डावे निलय सर्व शरीराला रक्त पुरवते, म्हणून त्याला सर्वांत जाड भिंत लागते.', 'बायाँ निलय पूरे शरीर में रक्त भेजता है, इसलिए उसे सबसे मोटी दीवार चाहिए।')),
    q('heart-2', 'heart-journey', L('Why does blood go to the lungs?', 'रक्त फुप्फुसांकडे का जाते?', 'रक्त फेफड़ों में क्यों जाता है?'),
      [L('To take in oxygen', 'ऑक्सिजन घेण्यासाठी', 'ऑक्सीजन लेने के लिए'), L('To rest', 'विश्रांती घेण्यासाठी', 'आराम करने के लिए'), L('To become water', 'पाणी होण्यासाठी', 'पानी बनने के लिए')], 0,
      L('Blood takes in oxygen in the lungs and carries it to the body.', 'रक्त फुप्फुसांत ऑक्सिजन घेते आणि शरीराला पोहोचवते.', 'रक्त फेफड़ों में ऑक्सीजन लेता है और शरीर तक पहुँचाता है।')),
    q('heart-3', 'heart-chambers', L('What do the valves do?', 'झडपा काय करतात?', 'वाल्व क्या करते हैं?'),
      [L('Make blood', 'रक्त तयार करतात', 'रक्त बनाते हैं'), L('Stop blood flowing backwards', 'रक्त मागे जाऊ देत नाहीत', 'रक्त को पीछे जाने से रोकते हैं'), L('Warm the blood', 'रक्त गरम करतात', 'रक्त गरम करते हैं')], 1,
      L('Valves are one-way doors for blood.', 'झडपा म्हणजे रक्तासाठी एकाच दिशेची दारे.', 'वाल्व रक्त के लिए एक ही ओर के दरवाज़े हैं।')),
  ],
}

const pressure: Lesson = {
  id: 'pressure', version: 1,
  sections: [
    section('s1', L('What pressure is', 'दाब म्हणजे काय', 'दाब क्या है'), 'Pressure',
      L('Pressure is the force on each unit of area.', 'एकक क्षेत्रफळावर लावलेले बल म्हणजे दाब.', 'इकाई क्षेत्रफल पर लगने वाला बल दाब है।'),
      L('Force is a push or a pull. Area is how much surface it presses on. Pressure tells you how closely packed the push is.', 'बल म्हणजे ढकलणे किंवा ओढणे. क्षेत्रफळ म्हणजे ते किती पृष्ठभागावर पडते. बल किती एकवटले आहे हे दाब सांगतो.', 'बल यानी धकेलना या खींचना। क्षेत्रफल यानी वह कितनी सतह पर लगता है। दाब बताता है कि बल कितना सिमटा हुआ है।'),
      L('A school bag with thin straps hurts your shoulder more than one with wide straps.', 'पातळ पट्ट्यांचे दप्तर रुंद पट्ट्यांच्या दप्तरापेक्षा खांद्याला जास्त दुखते.', 'पतली पट्टी वाला बस्ता चौड़ी पट्टी वाले बस्ते से कंधे को ज़्यादा दुखाता है।')),
    section('s2', L('Small area, big pressure', 'लहान क्षेत्रफळ, जास्त दाब', 'कम क्षेत्रफल, ज़्यादा दाब'), 'Area',
      L('The same force on a smaller area gives a greater pressure.', 'तेच बल लहान क्षेत्रफळावर लावले तर दाब जास्त होतो.', 'वही बल कम क्षेत्रफल पर लगे तो दाब अधिक होता है।'),
      L('If the area becomes half, the pressure becomes double. If the area grows, the pressure falls.', 'क्षेत्रफळ निम्मे झाले तर दाब दुप्पट होतो. क्षेत्रफळ वाढले तर दाब कमी होतो.', 'क्षेत्रफल आधा हो तो दाब दुगुना होता है। क्षेत्रफल बढ़े तो दाब घटता है।'),
      L('A sharp sickle cuts grass easily because its edge is very thin.', 'धारदार विळ्याची कड पातळ असते, म्हणून गवत सहज कापले जाते.', 'तेज़ हँसिया की धार पतली होती है, इसलिए घास आसानी से कटती है।')),
  ],
  activity: {
    kind: 'formula', title: L('The pressure equation', 'दाबाचे समीकरण', 'दाब का समीकरण'), expression: 'P = F / A',
    short: L('Pressure equals force divided by area.', 'दाब बरोबर बल भागिले क्षेत्रफळ.', 'दाब बराबर बल भाग क्षेत्रफल।'),
    symbols: [
      { symbol: 'P', name: L('Pressure', 'दाब', 'दाब'), meaning: L('how strongly the push is packed', 'बल किती एकवटले आहे', 'बल कितना सिमटा है'), unit: L('pascal. One pascal is one newton on one square metre.', 'पास्कल. एका चौरस मीटरवर एक न्यूटन बल म्हणजे एक पास्कल.', 'पास्कल। एक वर्ग मीटर पर एक न्यूटन बल एक पास्कल है।') },
      { symbol: 'F', name: L('Force', 'बल', 'बल'), meaning: L('the push or pull', 'ढकलणे किंवा ओढणे', 'धकेलना या खींचना'), unit: L('newton. Holding a small apple needs about one newton.', 'न्यूटन. एक लहान सफरचंद धरायला सुमारे एक न्यूटन बल लागते.', 'न्यूटन। एक छोटा सेब थामने में लगभग एक न्यूटन बल लगता है।') },
      { symbol: 'A', name: L('Area', 'क्षेत्रफळ', 'क्षेत्रफल'), meaning: L('the surface being pressed', 'दाबला जाणारा पृष्ठभाग', 'जिस सतह पर दबाव है'), unit: L('square metre', 'चौरस मीटर', 'वर्ग मीटर') },
    ],
    steps: [
      L('First, find the force in newtons.', 'आधी बल न्यूटनमध्ये घ्या.', 'पहले बल न्यूटन में लो।'),
      L('Next, find the area in square metres.', 'मग क्षेत्रफळ चौरस मीटरमध्ये घ्या.', 'फिर क्षेत्रफल वर्ग मीटर में लो।'),
      L('Then divide the force by the area. The answer is in pascals.', 'नंतर बलाला क्षेत्रफळाने भागा. उत्तर पास्कलमध्ये येते.', 'अब बल को क्षेत्रफल से भाग दो। उत्तर पास्कल में आएगा।'),
    ],
    order: L('There is only one operation here: division. The slash means divide the force above by the area below.', 'इथे एकच क्रिया आहे: भागाकार. तिरकी रेघ म्हणजे वरच्या बलाला खालच्या क्षेत्रफळाने भागा.', 'यहाँ एक ही क्रिया है: भाग। तिरछी रेखा का अर्थ है ऊपर के बल को नीचे के क्षेत्रफल से भाग दो।'),
    example: L('A force of 100 newtons acts on 2 square metres. 100 divided by 2 is 50. The pressure is 50 pascals.', '100 न्यूटन बल 2 चौरस मीटरवर लागते. 100 भागिले 2 म्हणजे 50. दाब 50 पास्कल आहे.', '100 न्यूटन बल 2 वर्ग मीटर पर लगता है। 100 भाग 2 यानी 50। दाब 50 पास्कल है।'),
  },
  questions: [
    q('pressure-1', 'pressure', L('The area becomes smaller and the force stays the same. What happens to the pressure?', 'क्षेत्रफळ कमी झाले आणि बल तेच राहिले. दाबाचे काय होते?', 'क्षेत्रफल घटा और बल वही रहा। दाब का क्या होता है?'),
      [L('It falls', 'कमी होतो', 'घटता है'), L('It rises', 'वाढतो', 'बढ़ता है'), L('It stays the same', 'तोच राहतो', 'वही रहता है')], 1,
      L('The same push on less surface is packed more tightly.', 'तेच बल कमी जागेवर जास्त एकवटते.', 'वही बल कम जगह पर ज़्यादा सिमटता है।')),
    q('pressure-2', 'pressure', L('A force of 100 newtons acts on 4 square metres. What is the pressure?', '100 न्यूटन बल 4 चौरस मीटरवर लागते. दाब किती?', '100 न्यूटन बल 4 वर्ग मीटर पर लगता है। दाब कितना है?'),
      [L('400 pascals', '400 पास्कल', '400 पास्कल'), L('104 pascals', '104 पास्कल', '104 पास्कल'), L('25 pascals', '25 पास्कल', '25 पास्कल')], 2,
      L('100 divided by 4 is 25.', '100 भागिले 4 म्हणजे 25.', '100 भाग 4 यानी 25।')),
  ],
}

const rusting: Lesson = {
  id: 'rusting', version: 1,
  sections: [
    section('s1', L('How rust forms', 'गंज कसा तयार होतो', 'जंग कैसे बनता है'), 'Rust',
      L('Iron rusts when both air and water touch it.', 'हवा आणि पाणी दोन्ही लागले की लोखंड गंजते.', 'हवा और पानी दोनों लगने पर लोहे में जंग लगता है।'),
      L('Oxygen from the air combines with iron when water is present. A rough, reddish-brown layer called rust forms. It is mainly iron oxide.', 'पाणी असताना हवेतील ऑक्सिजन लोखंडाशी संयोग पावतो. गंज नावाचा खरखरीत, तांबूस तपकिरी थर तयार होतो. तो मुख्यतः आयर्न ऑक्साइड असतो.', 'पानी होने पर हवा की ऑक्सीजन लोहे से मिलती है। जंग नाम की खुरदरी, लाल-भूरी परत बनती है। यह मुख्य रूप से आयरन ऑक्साइड है।'),
      L('A plough left out in the rain feels rough because of rust.', 'पावसात राहिलेला नांगर गंजामुळे खरखरीत लागतो.', 'बारिश में छोड़ा हल जंग के कारण खुरदरा लगता है।')),
    section('s2', L('How to stop rust', 'गंज कसा रोखायचा', 'जंग कैसे रोकें'), 'Prevention',
      L('Paint or oil keeps air and water away from iron.', 'रंग किंवा तेल हवा आणि पाण्याला लोखंडापासून दूर ठेवते.', 'रंग या तेल हवा और पानी को लोहे से दूर रखता है।'),
      L('If either air or water cannot reach the iron, it does not rust.', 'हवा किंवा पाणी यांपैकी एकही लोखंडापर्यंत पोहोचले नाही, तर ते गंजत नाही.', 'हवा या पानी में से एक भी लोहे तक न पहुँचे तो जंग नहीं लगता।'),
      L('Farmers oil their tools before storing them for the rainy season.', 'पावसाळ्यापूर्वी शेतकरी अवजारांना तेल लावून ठेवतात.', 'बरसात से पहले किसान औज़ारों पर तेल लगाकर रखते हैं।')),
  ],
  activity: {
    kind: 'chemical', title: L('Iron and oxygen', 'लोह आणि ऑक्सिजन', 'लोहा और ऑक्सीजन'), left: ['Fe', 'O2'], right: ['Fe2O3'], coefficients: [4, 3, 2],
    short: L('Four iron plus three oxygen gives two iron oxide. This is a simple form of the reaction. Real rust also contains water.', 'चार लोह अधिक तीन ऑक्सिजन यांपासून दोन आयर्न ऑक्साइड मिळतात. ही अभिक्रियेची सोपी मांडणी आहे. खऱ्या गंजात पाणीही असते.', 'चार लोहा और तीन ऑक्सीजन से दो आयरन ऑक्साइड बनते हैं। यह अभिक्रिया का सरल रूप है। असली जंग में पानी भी होता है।'),
    symbols: [
      { symbol: 'Fe', name: L('Iron', 'लोह', 'लोहा'), meaning: L('one atom of iron. The letters come from ferrum, the Latin word for iron', 'लोहाचा एक अणू. ही अक्षरे फेरम या लॅटिन शब्दातून आली आहेत', 'लोहे का एक परमाणु। ये अक्षर लैटिन शब्द फ़ेरम से आए हैं'), unit: null },
      { symbol: 'O2', name: L('Oxygen', 'ऑक्सिजन', 'ऑक्सीजन'), meaning: L('two oxygen atoms joined together. This is the oxygen in air', 'जोडलेले दोन ऑक्सिजन अणू. हवेतील ऑक्सिजन असाच असतो', 'जुड़े हुए दो ऑक्सीजन परमाणु। हवा की ऑक्सीजन ऐसी ही होती है'), unit: null },
      { symbol: 'Fe2O3', name: L('Iron oxide', 'आयर्न ऑक्साइड', 'आयरन ऑक्साइड'), meaning: L('two iron atoms and three oxygen atoms joined together. It is the main part of rust', 'जोडलेले दोन लोह अणू आणि तीन ऑक्सिजन अणू. गंजाचा हा मुख्य भाग आहे', 'जुड़े हुए दो लोहे के और तीन ऑक्सीजन के परमाणु। यह जंग का मुख्य भाग है'), unit: null },
    ],
    conservation: L('Atoms are never made or lost in a reaction. They only change partners. So each side must have the same number of every kind of atom.', 'अभिक्रियेत अणू नव्याने तयार होत नाहीत किंवा नाहीसे होत नाहीत. ते फक्त जोडीदार बदलतात. म्हणून दोन्ही बाजूंना प्रत्येक प्रकारचे अणू समान असावे लागतात.', 'अभिक्रिया में परमाणु न बनते हैं, न मिटते हैं। वे केवल साथी बदलते हैं। इसलिए दोनों ओर हर तरह के परमाणु बराबर होने चाहिए।'),
  },
  questions: [
    q('rusting-1', 'rusting', L('What does iron need in order to rust?', 'लोखंड गंजण्यासाठी काय लागते?', 'लोहे में जंग लगने के लिए क्या चाहिए?'),
      [L('Only water', 'फक्त पाणी', 'केवल पानी'), L('Only air', 'फक्त हवा', 'केवल हवा'), L('Air and water', 'हवा आणि पाणी', 'हवा और पानी')], 2,
      L('Rusting needs both air and water.', 'गंजण्यासाठी हवा आणि पाणी दोन्ही लागतात.', 'जंग लगने के लिए हवा और पानी दोनों चाहिए।')),
    q('rusting-2', 'balancing', L('How many oxygen atoms are there in three O 2 molecules?', 'तीन O 2 रेणूंमध्ये ऑक्सिजनचे किती अणू असतात?', 'तीन O 2 अणुओं में ऑक्सीजन के कितने परमाणु हैं?'),
      [same('5'), same('6'), same('3')], 1,
      L('Each O 2 has 2 atoms. 3 times 2 is 6.', 'प्रत्येक O 2 मध्ये 2 अणू असतात. 3 गुणिले 2 म्हणजे 6.', 'हर O 2 में 2 परमाणु हैं। 3 गुणा 2 यानी 6।')),
    q('rusting-3', 'rusting', L('Why does paint protect an iron gate?', 'रंगामुळे लोखंडी फाटकाचे संरक्षण का होते?', 'रंग लोहे के फाटक को क्यों बचाता है?'),
      [L('It keeps air and water away', 'तो हवा आणि पाणी दूर ठेवतो', 'वह हवा और पानी को दूर रखता है'), L('It makes the iron heavier', 'तो लोखंड जड करतो', 'वह लोहे को भारी करता है'), L('It removes the iron', 'तो लोखंड काढून टाकतो', 'वह लोहा हटा देता है')], 0,
      L('Without air and water touching the iron, rust cannot form.', 'हवा आणि पाणी लोखंडाला लागले नाही, तर गंज तयार होत नाही.', 'हवा और पानी लोहे को न छुएँ तो जंग नहीं बनता।')),
  ],
}

const well: Lesson = {
  id: 'well', version: 1,
  sections: [
    section('s1', L('Measuring the well', 'विहिरीचे मोजमाप', 'कुएँ की नाप'), 'Depth',
      L('Villagers measured how far down the water was.', 'पाणी किती खाली आहे हे गावकऱ्यांनी मोजले.', 'गाँव वालों ने नापा कि पानी कितना नीचे है।'),
      L('Depth is measured from the top of the well down to the water. A bigger number means the water is further down, so it is harder to reach.', 'विहिरीच्या काठापासून पाण्यापर्यंतचे अंतर म्हणजे खोली. आकडा मोठा असेल तर पाणी जास्त खाली आहे आणि काढायला अवघड आहे.', 'कुएँ के मुँह से पानी तक की दूरी गहराई है। संख्या बड़ी हो तो पानी ज़्यादा नीचे है और निकालना कठिन है।'),
      L('In May the rope must be longer to fill the bucket.', 'मे महिन्यात बादली भरायला लांब दोर लागतो.', 'मई में बाल्टी भरने के लिए लंबी रस्सी लगती है।')),
    section('s2', L('How a table works', 'तक्ता कसा असतो', 'तालिका कैसी होती है'), 'Row and column',
      L('Each row is one month. Each column is one kind of information.', 'प्रत्येक ओळ एका महिन्याची आहे. प्रत्येक स्तंभात एका प्रकारची माहिती आहे.', 'हर पंक्ति एक महीने की है। हर स्तंभ में एक तरह की जानकारी है।'),
      L('Rows go across from left to right. Columns go from top to bottom. To find a value, choose the month and read across to the depth.', 'ओळी डावीकडून उजवीकडे जातात. स्तंभ वरून खाली जातात. किंमत शोधण्यासाठी महिना निवडा आणि त्याच ओळीत खोली वाचा.', 'पंक्तियाँ बाएँ से दाएँ जाती हैं। स्तंभ ऊपर से नीचे जाते हैं। मान खोजने के लिए महीना चुनो और उसी पंक्ति में गहराई पढ़ो।'),
      L('It is like a shopkeeper’s book: the name first, then the amount.', 'दुकानदाराच्या वहीसारखे: आधी नाव, मग रक्कम.', 'यह दुकानदार की बही जैसा है: पहले नाम, फिर रकम।')),
  ],
  activity: {
    kind: 'table', title: L('Depth of water below the top of the well', 'विहिरीच्या काठापासून पाण्याची खोली', 'कुएँ के मुँह से पानी की गहराई'),
    summary: L('This table has 2 columns and 5 rows. The first column is the month. The second column is the depth in metres.', 'या तक्त्यात 2 स्तंभ आणि 5 ओळी आहेत. पहिला स्तंभ महिना आहे. दुसरा स्तंभ मीटरमधील खोली आहे.', 'इस तालिका में 2 स्तंभ और 5 पंक्तियाँ हैं। पहला स्तंभ महीना है। दूसरा स्तंभ मीटर में गहराई है।'),
    pattern: L('The depth grows until May, then falls after the rains.', 'मे महिन्यापर्यंत खोली वाढते आणि पावसानंतर कमी होते.', 'मई तक गहराई बढ़ती है और बारिश के बाद घटती है।'),
    rowHeading: L('Month', 'महिना', 'महीना'), valueHeading: L('Depth', 'खोली', 'गहराई'), unit: L('metres', 'मीटर', 'मीटर'),
    rows: [
      { name: L('January', 'जानेवारी', 'जनवरी'), value: 4 }, { name: L('March', 'मार्च', 'मार्च'), value: 7 }, { name: L('May', 'मे', 'मई'), value: 11 },
      { name: L('July', 'जुलै', 'जुलाई'), value: 5 }, { name: L('September', 'सप्टेंबर', 'सितंबर'), value: 2 },
    ],
  },
  questions: [
    q('well-1', 'table-reading', L('In which month was the water 5 metres down?', 'कोणत्या महिन्यात पाणी 5 मीटर खाली होते?', 'किस महीने में पानी 5 मीटर नीचे था?'),
      [L('March', 'मार्च', 'मार्च'), L('July', 'जुलै', 'जुलाई'), L('January', 'जानेवारी', 'जनवरी')], 1,
      L('Read down the depth column to 5, then across to July.', 'खोलीच्या स्तंभात 5 शोधा, मग त्या ओळीत जुलै मिळेल.', 'गहराई के स्तंभ में 5 खोजो, फिर उसी पंक्ति में जुलाई मिलेगा।')),
    q('well-2', 'depth', L('In which month was the water closest to the top?', 'कोणत्या महिन्यात पाणी काठाच्या सर्वांत जवळ होते?', 'किस महीने में पानी मुँह के सबसे पास था?'),
      [L('May', 'मे', 'मई'), L('January', 'जानेवारी', 'जनवरी'), L('September', 'सप्टेंबर', 'सितंबर')], 2,
      L('In September the water was only 2 metres down. The smallest number is the closest.', 'सप्टेंबरमध्ये पाणी फक्त 2 मीटर खाली होते. सर्वांत लहान आकडा म्हणजे सर्वांत जवळ.', 'सितंबर में पानी केवल 2 मीटर नीचे था। सबसे छोटी संख्या यानी सबसे पास।')),
  ],
}

export const lessons: Lesson[] = [bus, pump, heart, pressure, rusting, well]
