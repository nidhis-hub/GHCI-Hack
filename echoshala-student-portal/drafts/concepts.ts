// What each question tests, and which earlier idea it rests on. Part of the app,
// so Concept Rescue also works offline.
import { L, type Concept, type Question, type Text } from './types.ts'

const q = (id: string, conceptId: string, question: Text, options: Text[], answer: number, explain: Text): Question => ({ id, conceptId, question, options, answer, explain })
const n = (s: string) => L(s, s, s)

export const concepts: Concept[] = [
  { id: 'reading-graph', mapId: 'bus', name: L('Reading a distance-time graph', 'अंतर-काल आलेख वाचणे', 'दूरी-समय आलेख पढ़ना'), needs: ['value-pairs'] },
  { id: 'velocity', mapId: 'bus', name: L('Velocity', 'वेग', 'वेग'), needs: ['speed'] },
  { id: 'speed', mapId: 'bus', name: L('Speed', 'चाल', 'चाल'), needs: ['distance-time'], rescue: {
    why: L('Velocity is speed with a direction, so speed comes first.', 'वेग म्हणजे दिशेसह चाल, म्हणून आधी चाल समजली पाहिजे.', 'वेग यानी दिशा के साथ चाल, इसलिए पहले चाल समझनी चाहिए।'),
    explain: L('Speed tells you how much distance is covered in each unit of time. Divide the distance by the time.', 'प्रत्येक एकक वेळेत किती अंतर कापले हे चाल सांगते. अंतराला वेळेने भागा.', 'हर इकाई समय में कितनी दूरी तय हुई, यह चाल बताती है। दूरी को समय से भाग दो।'),
    example: L('You walk 4 kilometres to the market in 1 hour. Your speed is 4 kilometres per hour.', 'तुम्ही 1 तासात 4 किलोमीटर चालत बाजारात जाता. तुमची चाल ताशी 4 किलोमीटर आहे.', 'तुम 1 घंटे में 4 किलोमीटर चलकर बाज़ार जाते हो। तुम्हारी चाल 4 किलोमीटर प्रति घंटा है।'),
    practice: [
      q('r-speed-1', 'speed', L('A cart goes 6 kilometres in 2 hours. What is its speed?', 'एक गाडी 2 तासांत 6 किलोमीटर जाते. तिची चाल किती?', 'एक गाड़ी 2 घंटे में 6 किलोमीटर जाती है। उसकी चाल क्या है?'), [L('12 kilometres per hour', 'ताशी 12 किलोमीटर', '12 किलोमीटर प्रति घंटा'), L('3 kilometres per hour', 'ताशी 3 किलोमीटर', '3 किलोमीटर प्रति घंटा'), L('8 kilometres per hour', 'ताशी 8 किलोमीटर', '8 किलोमीटर प्रति घंटा')], 1, L('6 divided by 2 is 3.', '6 भागिले 2 म्हणजे 3.', '6 भाग 2 यानी 3।')),
      q('r-speed-2', 'speed', L('Two buses each go 10 kilometres. Which one is faster?', 'दोन बस प्रत्येकी 10 किलोमीटर जातात. कोणती जास्त वेगवान?', 'दो बसें 10-10 किलोमीटर जाती हैं। कौन सी ज़्यादा तेज़ है?'), [L('The one that takes 10 minutes', '10 मिनिटे घेणारी', 'जो 10 मिनट लेती है'), L('The one that takes 20 minutes', '20 मिनिटे घेणारी', 'जो 20 मिनट लेती है'), L('Both are the same', 'दोन्ही सारख्या', 'दोनों बराबर')], 0, L('The same distance in less time means a greater speed.', 'तेच अंतर कमी वेळात म्हणजे जास्त चाल.', 'वही दूरी कम समय में यानी अधिक चाल।')),
    ] } },
  { id: 'distance-time', mapId: 'bus', name: L('Distance and time', 'अंतर आणि वेळ', 'दूरी और समय'), needs: [], rescue: {
    why: L('Speed compares distance with time, so you need both ideas.', 'चाल अंतराची वेळेशी तुलना करते, म्हणून दोन्ही कल्पना लागतात.', 'चाल दूरी की समय से तुलना है, इसलिए दोनों बातें ज़रूरी हैं।'),
    explain: L('Distance is how far you go. It is measured in metres or kilometres. Time is how long it takes. It is measured in seconds, minutes or hours.', 'अंतर म्हणजे किती लांब गेलो. ते मीटर किंवा किलोमीटरमध्ये मोजतात. वेळ म्हणजे किती काळ लागला. ती सेकंद, मिनिटे किंवा तासांत मोजतात.', 'दूरी यानी कितनी दूर गए। इसे मीटर या किलोमीटर में नापते हैं। समय यानी कितनी देर लगी। इसे सेकंड, मिनट या घंटे में नापते हैं।'),
    example: L('Your school may be 2 kilometres away. That is the distance. The walk takes 30 minutes. That is the time.', 'शाळा 2 किलोमीटर लांब आहे, हे अंतर. चालत जायला 30 मिनिटे लागतात, ही वेळ.', 'स्कूल 2 किलोमीटर दूर है, यह दूरी है। चलकर 30 मिनट लगते हैं, यह समय है।'),
    practice: [
      q('r-dt-1', 'distance-time', L('Which of these is a distance?', 'यांपैकी अंतर कोणते?', 'इनमें से दूरी कौन सी है?'), [L('15 minutes', '15 मिनिटे', '15 मिनट'), L('3 kilometres', '3 किलोमीटर', '3 किलोमीटर'), L('2 hours', '2 तास', '2 घंटे')], 1, L('Kilometres measure how far.', 'किलोमीटर किती लांब हे सांगतात.', 'किलोमीटर बताता है कि कितनी दूर।')),
      q('r-dt-2', 'distance-time', L('Which question asks about time?', 'कोणता प्रश्न वेळेबद्दल आहे?', 'कौन सा प्रश्न समय के बारे में है?'), [L('How long did it take?', 'किती वेळ लागला?', 'कितनी देर लगी?'), L('How far did it go?', 'किती लांब गेली?', 'कितनी दूर गई?'), L('How heavy is it?', 'किती जड आहे?', 'कितना भारी है?')], 0, L('How long means time here.', 'किती वेळ हा प्रश्न काळाबद्दल आहे.', 'कितनी देर, यह समय के बारे में है।')),
    ] } },
  { id: 'value-pairs', mapId: 'bus', name: L('Reading two values together', 'दोन किमती एकत्र वाचणे', 'दो मान एक साथ पढ़ना'), needs: [], rescue: {
    why: L('Each point on a graph, and each row of a table, joins two values.', 'आलेखातील प्रत्येक बिंदू आणि तक्त्यातील प्रत्येक ओळ दोन किमती जोडते.', 'आलेख का हर बिंदु और तालिका की हर पंक्ति दो मानों को जोड़ती है।'),
    explain: L('Read the first value, then the value that goes with it. When the first value changes, check whether the second one changes too.', 'पहिली किंमत वाचा, मग तिच्या जोडीची किंमत वाचा. पहिली बदलली की दुसरी बदलते का ते पाहा.', 'पहला मान पढ़ो, फिर उसके साथ का मान पढ़ो। पहला बदले तो देखो कि दूसरा भी बदलता है या नहीं।'),
    example: L('At 8 o’clock there are 5 people at the pump. At 9 o’clock there are still 5. Time changed, but the number of people did not.', '8 वाजता पंपावर 5 माणसे आहेत. 9 वाजताही 5 आहेत. वेळ बदलली, पण माणसांची संख्या बदलली नाही.', '8 बजे पंप पर 5 लोग हैं। 9 बजे भी 5 हैं। समय बदला, पर लोगों की संख्या नहीं बदली।'),
    practice: [
      q('r-vp-1', 'value-pairs', L('At 1 minute a tank holds 10 litres. At 2 minutes it holds 10 litres. What happened to the water?', '1 मिनिटाला टाकीत 10 लिटर आहे. 2 मिनिटांनाही 10 लिटर आहे. पाण्याचे काय झाले?', '1 मिनट पर टंकी में 10 लीटर है। 2 मिनट पर भी 10 लीटर है। पानी का क्या हुआ?'), [L('It increased', 'वाढले', 'बढ़ा'), L('It decreased', 'कमी झाले', 'घटा'), L('It did not change', 'बदलले नाही', 'नहीं बदला')], 2, L('Both values are 10 litres, so nothing changed.', 'दोन्ही वेळी 10 लिटर, म्हणजे बदल नाही.', 'दोनों बार 10 लीटर, यानी कोई बदलाव नहीं।')),
      q('r-vp-2', 'value-pairs', L('Monday: 3 eggs. Tuesday: 6 eggs. How many eggs on Tuesday?', 'सोमवार: 3 अंडी. मंगळवार: 6 अंडी. मंगळवारी किती अंडी?', 'सोमवार: 3 अंडे। मंगलवार: 6 अंडे। मंगलवार को कितने अंडे?'), [n('3'), n('6'), n('9')], 1, L('The value joined to Tuesday is 6.', 'मंगळवारच्या जोडीची किंमत 6 आहे.', 'मंगलवार के साथ का मान 6 है।')),
    ] } },
  { id: 'pump-parts', mapId: 'pump', name: L('Parts of a hand pump', 'हातपंपाचे भाग', 'हैंडपंप के भाग'), needs: [] },
  { id: 'pump-rise', mapId: 'pump', name: L('Why water rises in a pump', 'पंपात पाणी वर का येते', 'पंप में पानी ऊपर क्यों आता है'), needs: ['pressure'] },
  { id: 'pressure', mapId: 'pressure', name: L('Pressure', 'दाब', 'दाब'), needs: ['force', 'area'], rescue: {
    why: L('Water rises in a pump because the pressure changes.', 'दाब बदलतो म्हणून पंपात पाणी वर येते.', 'दाब बदलने से पंप में पानी ऊपर आता है।'),
    explain: L('Pressure is force divided by area. Liquids and gases move from where the pressure is high to where it is low.', 'दाब म्हणजे बल भागिले क्षेत्रफळ. द्रव आणि वायू जास्त दाबाकडून कमी दाबाकडे जातात.', 'दाब यानी बल भाग क्षेत्रफल। द्रव और गैस अधिक दाब से कम दाब की ओर जाते हैं।'),
    example: L('When you drink through a straw, you lower the pressure inside it. The air outside pushes the drink up.', 'नळीने पिताना तुम्ही नळीतील दाब कमी करता. बाहेरची हवा पेयाला वर ढकलते.', 'नली से पीते समय तुम नली के अंदर दाब घटाते हो। बाहर की हवा पेय को ऊपर धकेलती है।'),
    explore: 'pressure',
    practice: [
      q('r-pr-1', 'pressure', L('Which way does water move?', 'पाणी कोणत्या दिशेने जाते?', 'पानी किस ओर जाता है?'), [L('From low pressure to high pressure', 'कमी दाबाकडून जास्त दाबाकडे', 'कम दाब से अधिक दाब की ओर'), L('From high pressure to low pressure', 'जास्त दाबाकडून कमी दाबाकडे', 'अधिक दाब से कम दाब की ओर'), L('Pressure makes no difference', 'दाबाचा काही संबंध नाही', 'दाब से कोई फ़र्क नहीं')], 1, L('High pressure pushes it towards low pressure.', 'जास्त दाब त्याला कमी दाबाकडे ढकलतो.', 'अधिक दाब उसे कम दाब की ओर धकेलता है।')),
      q('r-pr-2', 'pressure', L('A force of 20 newtons acts on 2 square metres. What is the pressure?', '20 न्यूटन बल 2 चौरस मीटरवर लागते. दाब किती?', '20 न्यूटन बल 2 वर्ग मीटर पर लगता है। दाब कितना है?'), [L('10 pascals', '10 पास्कल', '10 पास्कल'), L('22 pascals', '22 पास्कल', '22 पास्कल'), L('40 pascals', '40 पास्कल', '40 पास्कल')], 0, L('20 divided by 2 is 10.', '20 भागिले 2 म्हणजे 10.', '20 भाग 2 यानी 10।')),
    ] } },
  { id: 'force', mapId: 'pressure', name: L('Force', 'बल', 'बल'), needs: [], rescue: {
    why: L('Pressure is worked out from force.', 'दाब बलावरून काढतात.', 'दाब बल से निकाला जाता है।'),
    explain: L('A force is a push or a pull. It is measured in newtons. A stronger push is a bigger force.', 'बल म्हणजे ढकलणे किंवा ओढणे. ते न्यूटनमध्ये मोजतात. जास्त जोर म्हणजे जास्त बल.', 'बल यानी धकेलना या खींचना। इसे न्यूटन में नापते हैं। ज़्यादा ज़ोर यानी अधिक बल।'),
    example: L('Pulling a bucket from the well and pushing a cart both need force.', 'विहिरीतून बादली ओढणे आणि गाडी ढकलणे, दोन्हीला बल लागते.', 'कुएँ से बाल्टी खींचना और गाड़ी धकेलना, दोनों में बल लगता है।'),
    practice: [q('r-fo-1', 'force', L('Which of these is a force?', 'यांपैकी बल कोणते?', 'इनमें से बल कौन सा है?'), [L('The length of a rope', 'दोराची लांबी', 'रस्सी की लंबाई'), L('The colour of a cart', 'गाडीचा रंग', 'गाड़ी का रंग'), L('A push on a door', 'दाराला दिलेला धक्का', 'दरवाज़े को दिया धक्का')], 2, L('A push is a force.', 'धक्का म्हणजे बल.', 'धक्का बल है।'))] } },
  { id: 'area', mapId: 'pressure', name: L('Area', 'क्षेत्रफळ', 'क्षेत्रफल'), needs: [], rescue: {
    why: L('Pressure depends on how much surface the force presses.', 'बल किती पृष्ठभागावर पडते यावर दाब ठरतो.', 'बल कितनी सतह पर लगता है, इस पर दाब निर्भर है।'),
    explain: L('Area is the size of a surface. For a rectangle, multiply length by width. It is measured in square metres.', 'क्षेत्रफळ म्हणजे पृष्ठभागाचा आकार. आयतासाठी लांबी गुणिले रुंदी करा. ते चौरस मीटरमध्ये मोजतात.', 'क्षेत्रफल यानी सतह का आकार। आयत के लिए लंबाई को चौड़ाई से गुणा करो। इसे वर्ग मीटर में नापते हैं।'),
    example: L('A mat 2 metres long and 1 metre wide covers 2 square metres.', '2 मीटर लांब आणि 1 मीटर रुंद चटई 2 चौरस मीटर जागा घेते.', '2 मीटर लंबी और 1 मीटर चौड़ी चटाई 2 वर्ग मीटर जगह घेरती है।'),
    practice: [q('r-ar-1', 'area', L('A field is 5 metres long and 3 metres wide. What is its area?', 'एक शेत 5 मीटर लांब आणि 3 मीटर रुंद आहे. क्षेत्रफळ किती?', 'एक खेत 5 मीटर लंबा और 3 मीटर चौड़ा है। क्षेत्रफल कितना है?'), [L('8 square metres', '8 चौरस मीटर', '8 वर्ग मीटर'), L('15 square metres', '15 चौरस मीटर', '15 वर्ग मीटर'), L('2 square metres', '2 चौरस मीटर', '2 वर्ग मीटर')], 1, L('5 times 3 is 15.', '5 गुणिले 3 म्हणजे 15.', '5 गुणा 3 यानी 15।'))] } },
  { id: 'rusting', mapId: 'rusting', name: L('Rusting', 'गंजणे', 'जंग लगना'), needs: ['air-oxygen'] },
  { id: 'air-oxygen', mapId: 'rusting', name: L('Air contains oxygen', 'हवेत ऑक्सिजन असतो', 'हवा में ऑक्सीजन होती है'), needs: [], rescue: {
    why: L('Oxygen from the air is what joins with iron to make rust.', 'हवेतील ऑक्सिजन लोखंडाशी जोडला जाऊन गंज होतो.', 'हवा की ऑक्सीजन लोहे से जुड़कर जंग बनाती है।'),
    explain: L('Air is a mixture of gases. About one fifth of it is oxygen. Most of the rest is nitrogen.', 'हवा हे वायूंचे मिश्रण आहे. तिचा सुमारे पाचवा भाग ऑक्सिजन आहे. उरलेला बहुतेक भाग नायट्रोजन आहे.', 'हवा गैसों का मिश्रण है। उसका लगभग पाँचवाँ भाग ऑक्सीजन है। बाकी ज़्यादातर नाइट्रोजन है।'),
    example: L('A cooking fire needs oxygen. Cover it completely and it goes out.', 'चुलीच्या आगीला ऑक्सिजन लागतो. ती पूर्ण झाकली की विझते.', 'चूल्हे की आग को ऑक्सीजन चाहिए। उसे पूरा ढक दो तो बुझ जाती है।'),
    practice: [q('r-ao-1', 'air-oxygen', L('Which gas in air makes iron rust?', 'हवेतील कोणत्या वायूमुळे लोखंड गंजते?', 'हवा की किस गैस से लोहे में जंग लगता है?'), [L('Oxygen', 'ऑक्सिजन', 'ऑक्सीजन'), L('Nitrogen', 'नायट्रोजन', 'नाइट्रोजन'), L('Helium', 'हेलियम', 'हीलियम')], 0, L('Oxygen joins with iron.', 'ऑक्सिजन लोखंडाशी जोडला जातो.', 'ऑक्सीजन लोहे से जुड़ती है।'))] } },
  { id: 'balancing', mapId: 'rusting', name: L('Counting atoms in an equation', 'समीकरणातील अणू मोजणे', 'समीकरण में परमाणु गिनना'), needs: ['atoms'] },
  { id: 'atoms', mapId: 'rusting', name: L('Atoms and molecules', 'अणू आणि रेणू', 'परमाणु और अणु'), needs: [], rescue: {
    why: L('To balance an equation, you must know what the numbers count.', 'समीकरण संतुलित करण्यासाठी आकडे काय मोजतात हे माहीत हवे.', 'समीकरण संतुलित करने के लिए जानना होगा कि संख्याएँ क्या गिनती हैं।'),
    explain: L('An atom is a tiny particle. Atoms join to make molecules. A small number after a symbol counts atoms inside one molecule. A big number in front counts whole molecules.', 'अणू हा अतिशय लहान कण असतो. अणू जोडले की रेणू होतो. चिन्हानंतरचा छोटा आकडा एका रेणूतील अणू मोजतो. पुढचा मोठा आकडा पूर्ण रेणू मोजतो.', 'परमाणु बहुत छोटा कण है। परमाणु जुड़कर अणु बनाते हैं। चिह्न के बाद की छोटी संख्या एक अणु के परमाणु गिनती है। आगे की बड़ी संख्या पूरे अणु गिनती है।'),
    example: L('One pair of sandals has 2 sandals. Three pairs have 6. In the same way, three O 2 molecules have 6 oxygen atoms.', 'चपलांच्या एका जोडीत 2 चपला. तीन जोड्यांत 6. तसेच तीन O 2 रेणूंत 6 ऑक्सिजन अणू.', 'चप्पल की एक जोड़ी में 2 चप्पलें। तीन जोड़ियों में 6। वैसे ही तीन O 2 अणुओं में 6 ऑक्सीजन परमाणु।'),
    practice: [
      q('r-at-1', 'atoms', L('How many oxygen atoms are in one O 2 molecule?', 'एका O 2 रेणूत ऑक्सिजनचे किती अणू असतात?', 'एक O 2 अणु में ऑक्सीजन के कितने परमाणु हैं?'), [n('1'), n('4'), n('2')], 2, L('The small 2 counts the atoms.', 'छोटा 2 अणू मोजतो.', 'छोटा 2 परमाणु गिनता है।')),
      q('r-at-2', 'atoms', L('How many iron atoms are in two Fe 2 O 3?', 'दोन Fe 2 O 3 मध्ये लोहाचे किती अणू असतात?', 'दो Fe 2 O 3 में लोहे के कितने परमाणु हैं?'), [n('4'), n('2'), n('6')], 0, L('Each has 2 iron atoms. 2 times 2 is 4.', 'प्रत्येकात 2 लोह अणू. 2 गुणिले 2 म्हणजे 4.', 'हर एक में 2 लोहे के परमाणु। 2 गुणा 2 यानी 4।')),
    ] } },
  { id: 'heart-chambers', mapId: 'heart', name: L('Chambers of the heart', 'हृदयाचे कप्पे', 'हृदय के कक्ष'), needs: [] },
  { id: 'heart-journey', mapId: 'heart', name: L('The journey of blood', 'रक्ताचा प्रवास', 'रक्त की यात्रा'), needs: ['blood-oxygen'] },
  { id: 'blood-oxygen', mapId: 'heart', name: L('Blood carries oxygen', 'रक्त ऑक्सिजन वाहून नेते', 'रक्त ऑक्सीजन ले जाता है'), needs: [], rescue: {
    why: L('It explains why blood visits the lungs before the body.', 'रक्त शरीराआधी फुप्फुसांत का जाते हे यावरून कळते.', 'इससे पता चलता है कि रक्त शरीर से पहले फेफड़ों में क्यों जाता है।'),
    explain: L('Every part of the body needs oxygen. You breathe it into your lungs. Blood picks it up there and carries it everywhere.', 'शरीराच्या प्रत्येक भागाला ऑक्सिजन लागतो. श्वासाने तो फुप्फुसांत येतो. तिथून रक्त तो सगळीकडे नेते.', 'शरीर के हर भाग को ऑक्सीजन चाहिए। साँस से वह फेफड़ों में आती है। वहाँ से रक्त उसे हर जगह ले जाता है।'),
    example: L('Blood is like the milk van that collects from the dairy and delivers to each home.', 'डेअरीतून दूध घेऊन घरोघरी पोहोचवणाऱ्या गाडीसारखे रक्त काम करते.', 'रक्त उस दूध गाड़ी जैसा है जो डेयरी से दूध लेकर घर-घर पहुँचाती है।'),
    explore: 'heart',
    practice: [q('r-bo-1', 'blood-oxygen', L('Where does blood pick up oxygen?', 'रक्त ऑक्सिजन कुठे घेते?', 'रक्त ऑक्सीजन कहाँ लेता है?'), [L('In the stomach', 'पोटात', 'पेट में'), L('In the lungs', 'फुप्फुसांत', 'फेफड़ों में'), L('In the bones', 'हाडांत', 'हड्डियों में')], 1, L('Breathing brings oxygen into the lungs.', 'श्वासामुळे ऑक्सिजन फुप्फुसांत येतो.', 'साँस से ऑक्सीजन फेफड़ों में आती है।'))] } },
  { id: 'table-reading', mapId: 'well', name: L('Reading a table', 'तक्ता वाचणे', 'तालिका पढ़ना'), needs: ['value-pairs'] },
  { id: 'depth', mapId: 'well', name: L('Comparing depths', 'खोलीची तुलना', 'गहराई की तुलना'), needs: ['depth-measure'] },
  { id: 'depth-measure', mapId: 'well', name: L('Measuring depth', 'खोली मोजणे', 'गहराई नापना'), needs: [], rescue: {
    why: L('A bigger depth means less water near the top. That is easy to mix up.', 'खोली जास्त म्हणजे पाणी काठापासून दूर. यात गोंधळ सहज होतो.', 'गहराई ज़्यादा यानी पानी मुँह से दूर। इसमें उलझन आसानी से होती है।'),
    explain: L('Depth counts metres going down from the top. 2 metres is near the top. 11 metres is far below.', 'खोली वरून खाली जाताना मीटर मोजते. 2 मीटर म्हणजे काठाजवळ. 11 मीटर म्हणजे खूप खाली.', 'गहराई ऊपर से नीचे जाते हुए मीटर गिनती है। 2 मीटर यानी मुँह के पास। 11 मीटर यानी बहुत नीचे।'),
    example: L('A short rope reaches water at 2 metres. You need a long rope for 11 metres.', '2 मीटरवरच्या पाण्याला छोटा दोर पुरतो. 11 मीटरसाठी लांब दोर लागतो.', '2 मीटर के पानी तक छोटी रस्सी पहुँचती है। 11 मीटर के लिए लंबी रस्सी चाहिए।'),
    practice: [q('r-dm-1', 'depth-measure', L('Which well needs the longest rope?', 'कोणत्या विहिरीला सर्वांत लांब दोर लागेल?', 'किस कुएँ के लिए सबसे लंबी रस्सी चाहिए?'), [L('Water 3 metres down', 'पाणी 3 मीटर खाली', 'पानी 3 मीटर नीचे'), L('Water 6 metres down', 'पाणी 6 मीटर खाली', 'पानी 6 मीटर नीचे'), L('Water 9 metres down', 'पाणी 9 मीटर खाली', 'पानी 9 मीटर नीचे')], 2, L('9 metres is the furthest down.', '9 मीटर सर्वांत खाली आहे.', '9 मीटर सबसे नीचे है।'))] } },
]
export const conceptById = (id: string) => concepts.find((c) => c.id === id)
