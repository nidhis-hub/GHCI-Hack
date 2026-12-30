// What the heart's screens say about themselves. What they say about the heart comes from shared/heart.ts.
import { L } from '../../content/types.ts'

export const W = {
  title: L('The heart from the front', 'समोरून दिसणारे हृदय', 'सामने से दिखने वाला हृदय'),
  view: L('What do you want to do?', 'काय करायचे आहे?', 'क्या करना है?'),
  explore: L('Explore the parts', 'भाग शोधा', 'भाग खोजो'), follow: L('Follow the blood', 'रक्ताचा मार्ग', 'रक्त के साथ चलो'), check: L('Quiz on the heart', 'हृदयावरील प्रश्न', 'हृदय पर प्रश्न'),
  how: L('How do you want to explore?', 'कसे शोधायचे आहे?', 'कैसे खोजना है?'), guided: L('Guide me', 'मला मार्गदर्शन करा', 'मुझे रास्ता दिखाओ'), free: L('On my own', 'मी स्वतः', 'मैं खुद'),
  intro: L('Hear the introduction', 'ओळख ऐका', 'परिचय सुनो'), whole: L('Describe the whole heart', 'संपूर्ण हृदयाचे वर्णन करा', 'पूरे हृदय का वर्णन करो'),
  next: L('Next part', 'पुढचा भाग', 'अगला भाग'), prev: L('Previous part', 'मागचा भाग', 'पिछला भाग'),
  short: L('Short explanation', 'थोडक्यात', 'संक्षेप में'), long: L('Longer explanation', 'सविस्तर', 'विस्तार से'),
  again: L('Repeat the instruction', 'सूचना पुन्हा ऐका', 'निर्देश फिर सुनो'),
  letter: L('Letter {x} on the tactile picture.', 'स्पर्शचित्रावरील अक्षर {x}.', 'स्पर्श-चित्र पर अक्षर {x}।'),
  term: L('In English: {x}.', 'इंग्रजीत: {x}.', 'अंग्रेज़ी में: {x}।'),
  count: L('Part {n} of {all}', 'भाग {n}, एकूण {all}', 'भाग {n}, कुल {all}'),
  end: L('You have met every part. Now try Follow the blood.', 'सर्व भाग झाले. आता रक्ताचा मार्ग करून पाहा.', 'सब भाग हो गए। अब रक्त के साथ चलो, यह करके देखो।'),
  poor: L('This blood is oxygen-poor.', 'या रक्तात ऑक्सिजन कमी आहे.', 'इस रक्त में ऑक्सीजन कम है।'), rich: L('This blood is oxygen-rich.', 'हे रक्त ऑक्सिजनयुक्त आहे.', 'यह रक्त ऑक्सीजन युक्त है।'),

  // Keyboard and screen reader
  parts: L('Parts of the heart', 'हृदयाचे भाग', 'हृदय के भाग'), side: L('Which side of the heart?', 'हृदयाची कोणती बाजू?', 'हृदय का कौन सा भाग?'),
  right: L('Heart’s right side', 'हृदयाची उजवी बाजू', 'हृदय का दायाँ भाग'), left: L('Heart’s left side', 'हृदयाची डावी बाजू', 'हृदय का बायाँ भाग'), middle: L('Middle', 'मध्य', 'बीच'),
  sideHint: L('The heart’s right side is on your left in the picture.', 'चित्रात हृदयाची उजवी बाजू तुमच्या डावीकडे आहे.', 'चित्र में हृदय का दायाँ भाग तुम्हारे बाईं ओर है।'),
  keys: L('With a keyboard: right arrow follows the blood, left arrow goes back, up and down go through all the parts, Enter tells you more, and Escape leaves. Every key also has a button.', 'कीबोर्डने: उजवा बाण रक्ताबरोबर पुढे जातो, डावा बाण मागे जातो, वर आणि खालचा बाण सर्व भागांतून नेतात, एंटर अधिक सांगते आणि एस्केपने बाहेर पडता येते. प्रत्येक कीसाठी बटणही आहे.', 'कीबोर्ड से: दायाँ तीर रक्त के साथ आगे जाता है, बायाँ तीर पीछे जाता है, ऊपर और नीचे के तीर सब भागों से ले जाते हैं, एंटर और बताता है, और एस्केप से बाहर निकलते हैं। हर कुंजी के लिए बटन भी है।'),
  connects: L('What connects here?', 'इथे काय जोडलेले आहे?', 'यहाँ क्या जुड़ा है?'), from: L('Blood comes from', 'रक्त येते ते', 'रक्त यहाँ से आता है'), to: L('Blood goes to', 'रक्त जाते ते', 'रक्त यहाँ जाता है'),
  leave: L('Leave this part', 'या भागातून बाहेर पडा', 'इस भाग से बाहर निकलो'), left_: L('You left the part. The list of parts is here.', 'तुम्ही भागातून बाहेर आलात. भागांची यादी इथे आहे.', 'तुम भाग से बाहर आ गए। भागों की सूची यहाँ है।'),
  lungs: L('Through the lungs, where the blood collects oxygen.', 'फुप्फुसांमधून, जिथे रक्त ऑक्सिजन घेते.', 'फेफड़ों से होकर, जहाँ रक्त ऑक्सीजन लेता है।'), body: L('Through the body, which uses the oxygen.', 'शरीरातून, जे ऑक्सिजन वापरते.', 'शरीर से होकर, जो ऑक्सीजन इस्तेमाल करता है।'),

  // Finger
  finger: L('Explore with your finger', 'बोटाने शोधा', 'उँगली से खोजो'), fingerOff: L('Leave finger exploring', 'बोटाने शोधणे बंद करा', 'उँगली से खोजना बंद करो'),
  fingerHow: L('Finger exploring is on. Move one finger slowly over the picture. Tap to hear a name again, and tap twice for more. To leave, press the button just below the picture, or Escape.', 'बोटाने शोधणे सुरू आहे. चित्रावर एक बोट हळू फिरवा. नाव पुन्हा ऐकण्यासाठी टॅप करा, अधिक ऐकण्यासाठी दोनदा टॅप करा. बाहेर पडण्यासाठी चित्राच्या लगेच खालचे बटण किंवा एस्केप दाबा.', 'उँगली से खोजना चालू है। चित्र पर एक उँगली धीरे घुमाओ। नाम फिर सुनने के लिए टैप करो, और जानने के लिए दो बार टैप करो। बाहर निकलने के लिए चित्र के ठीक नीचे वाला बटन या एस्केप दबाओ।'),
  fingerLeft: L('You left finger exploring.', 'बोटाने शोधणे बंद झाले.', 'उँगली से खोजना बंद हुआ।'),
  reader: L('TalkBack and VoiceOver use your touches themselves, so finger exploring may not work while they are on. The list of parts gives you everything.', 'टॉकबॅक आणि व्हॉइसओव्हर तुमचे स्पर्श स्वतः वापरतात, म्हणून ते सुरू असताना बोटाने शोधणे कदाचित चालणार नाही. भागांच्या यादीतून सर्व काही मिळते.', 'टॉकबैक और वॉइसओवर तुम्हारे स्पर्श खुद इस्तेमाल करते हैं, इसलिए उनके चालू रहते उँगली से खोजना शायद न चले। भागों की सूची से सब कुछ मिलता है।'),
  outside: L('Outside the heart.', 'हृदयाच्या बाहेर.', 'हृदय के बाहर।'),
  behind: L('Crossing. Passing behind here: {x}.', 'इथे वाहिन्या एकमेकींना ओलांडतात. मागून जाते: {x}.', 'यहाँ वाहिकाएँ एक-दूसरे को पार करती हैं। पीछे से जाती है: {x}।'),
  zoom: L('Which view?', 'कोणते दृश्य?', 'कौन सा दृश्य?'), zoomed: L('View: {x}.', 'दृश्य: {x}.', 'दृश्य: {x}।'),
  views: {
    whole: L('Whole heart', 'संपूर्ण हृदय', 'पूरा हृदय'), right: L('Right side, larger', 'उजवी बाजू, मोठी', 'दायाँ भाग, बड़ा'), left: L('Left side, larger', 'डावी बाजू, मोठी', 'बायाँ भाग, बड़ा'),
    vesselsRight: L('Vessels on the heart’s right, larger', 'हृदयाच्या उजवीकडील वाहिन्या, मोठ्या', 'हृदय के दाईं ओर की वाहिकाएँ, बड़ी'), vesselsLeft: L('Vessels on the heart’s left, larger', 'हृदयाच्या डावीकडील वाहिन्या, मोठ्या', 'हृदय के बाईं ओर की वाहिकाएँ, बड़ी'),
  },

  // Sounds
  sounds: L('Exploring sounds', 'शोधण्याचे आवाज', 'खोजने की आवाज़ें'), learnSounds: L('Learn the sounds', 'आवाज ओळखा', 'आवाज़ें पहचानो'),
  soundsHow: L('Sounds on your left come from the left of the picture, and high sounds from the top. Each kind of part has its own sound.', 'डावीकडून येणारा आवाज चित्राच्या डाव्या बाजूचा असतो, आणि उंच आवाज वरच्या बाजूचा. प्रत्येक प्रकारच्या भागाचा वेगळा आवाज आहे.', 'बाईं ओर से आने वाली आवाज़ चित्र के बाएँ भाग की होती है, और ऊँची आवाज़ ऊपर की। हर तरह के भाग की अपनी आवाज़ है।'),
  cues: {
    chamber: L('Inside a chamber: a soft note', 'कप्प्याच्या आत: मऊ सूर', 'कक्ष के भीतर: एक कोमल सुर'), wall: L('A wall: short knocks. The thick wall knocks three times as you cross it, and the thin one once', 'भिंत: छोटे ठोके. जाड भिंत ओलांडताना तीन ठोके ऐकू येतात, पातळ भिंतीचा एक', 'भित्ति: छोटी ठक। मोटी भित्ति पार करते समय तीन ठक सुनाई देती हैं, पतली की एक'),
    valve: L('A valve: two quick clicks', 'झडप: दोन जलद टिक', 'वाल्व: दो तेज़ क्लिक'), vessel: L('A blood vessel: a rising note', 'रक्तवाहिनी: चढता सूर', 'रक्त वाहिका: चढ़ता सुर'), outside: L('Outside the heart: a low note', 'हृदयाच्या बाहेर: खालचा सूर', 'हृदय के बाहर: नीचा सुर'),
    off: L('Off the path of the blood: a buzz', 'रक्ताच्या मार्गाबाहेर: घरघर', 'रक्त के रास्ते से बाहर: घरघराहट'),
  },
  play: L('Play', 'वाजवा', 'बजाओ'), playAll: L('Hear all the sounds', 'सर्व आवाज ऐका', 'सब आवाज़ें सुनो'),

  // Follow the blood
  followHow: L('Follow the blood through the heart. Use Next step, or follow it with your finger. Directions such as up and left mean the screen, not the heart.', 'हृदयातून रक्ताच्या मार्गाने चला. पुढची पायरी वापरा, किंवा बोटाने मार्गाचा माग घ्या. वर, डावीकडे अशा दिशा स्क्रीनच्या आहेत, हृदयाच्या नाहीत.', 'हृदय में रक्त के साथ चलो। अगला कदम दबाओ, या उँगली से रास्ते पर चलो। ऊपर, बाएँ जैसी दिशाएँ स्क्रीन की हैं, हृदय की नहीं।'),
  start: L('Start the journey', 'प्रवास सुरू करा', 'यात्रा शुरू करो'), restart: L('Start again', 'पुन्हा सुरुवातीपासून', 'फिर से शुरू करो'), nextStep: L('Next step', 'पुढची पायरी', 'अगला कदम'), prevStep: L('Previous step', 'मागची पायरी', 'पिछला कदम'),
  step: L('Step {n} of {all}: {x}', 'पायरी {n}, एकूण {all}: {x}', 'कदम {n}, कुल {all}: {x}'),
  trace: L('Follow with your finger', 'बोटाने माग घ्या', 'उँगली से रास्ते पर चलो'), traceOff: L('Stop following with your finger', 'बोटाने माग घेणे थांबवा', 'उँगली से चलना बंद करो'),
  traceHow: L('A soft steady tone means you are on the path. A buzz means you left it, and I will tell you which way to move.', 'मऊ, सलग सूर म्हणजे तुम्ही मार्गावर आहात. घरघर म्हणजे मार्ग सुटला, आणि कुठे जायचे ते मी सांगेन.', 'कोमल, लगातार सुर का मतलब है कि तुम रास्ते पर हो। घरघराहट का मतलब है कि रास्ता छूट गया, और मैं बताऊँगा कि किधर जाना है।'),
  also: L('Blood also takes this way at the same time: {x}.', 'त्याच वेळी रक्त या मार्गानेही जाते: {x}.', 'उसी समय रक्त इस रास्ते से भी जाता है: {x}।'),
  gap: L('Now find the pulmonary veins, on your right, at the edge of the picture.', 'आता चित्राच्या उजव्या कडेला फुप्फुसीय शिरा शोधा.', 'अब चित्र के दाएँ किनारे पर फुफ्फुसीय शिराएँ खोजो।'),
  journeyDone: L('You followed the blood all the way round.', 'तुम्ही रक्ताच्या संपूर्ण मार्गाचा माग घेतला.', 'तुम रक्त के पूरे रास्ते पर चले।'),
  way: { up: L('up', 'वर', 'ऊपर'), down: L('down', 'खाली', 'नीचे'), left: L('left', 'डावीकडे', 'बाईं ओर'), right: L('right', 'उजवीकडे', 'दाईं ओर') },
  move: L('Move {a}.', '{a} जा.', '{a} जाओ।'), moveBoth: L('Move {a} and {b}.', '{a} आणि {b} जा.', '{a} और {b} जाओ।'), moveSlight: L('Move {a} and slightly {b}.', '{a} आणि थोडे {b} जा.', '{a} और थोड़ा {b} जाओ।'),

  // Quiz
  touchAnswer: L('You can also answer on the picture. Move a finger to hear the parts, and tap twice on your answer.', 'चित्रावरही उत्तर देता येते. भाग ऐकण्यासाठी बोट फिरवा आणि उत्तरावर दोनदा टॅप करा.', 'चित्र पर भी उत्तर दे सकते हो। भाग सुनने के लिए उँगली घुमाओ और अपने उत्तर पर दो बार टैप करो।'),
  notOption: L('{x} is not one of the options.', '{x} हा पर्याय नाही.', '{x} विकल्पों में नहीं है।'),
  quizDone: L('You answered every question. Well done!', 'सर्व प्रश्नांची उत्तरे दिली. छान!', 'सब प्रश्नों के उत्तर दे दिए। शाबाश!'), quizAgain: L('Answer again', 'पुन्हा उत्तरे द्या', 'फिर से उत्तर दो'),

  // Tutorial
  stepOf: L('Step {n} of {all}', 'पायरी {n}, एकूण {all}', 'कदम {n}, कुल {all}'),
  tour: L('How to explore the heart', 'हृदय कसे शोधायचे', 'हृदय कैसे खोजें'), tourOffer: L('First time here? A short tutorial explains how this works. You can skip it, and hear it again at any time.', 'पहिल्यांदाच आला आहात? हे कसे चालते ते एक छोटा परिचय सांगतो. तो वगळता येतो, आणि कधीही पुन्हा ऐकता येतो.', 'पहली बार आए हो? एक छोटा परिचय बताता है कि यह कैसे चलता है। इसे छोड़ सकते हो, और कभी भी फिर सुन सकते हो।'),
  tourStart: L('Start the tutorial', 'परिचय सुरू करा', 'परिचय शुरू करो'), tourSkip: L('Skip the tutorial', 'परिचय वगळा', 'परिचय छोड़ो'), tourNext: L('Next', 'पुढे', 'आगे'), tourBack: L('Back', 'मागे', 'पीछे'), tourDone: L('Finish the tutorial', 'परिचय पूर्ण करा', 'परिचय पूरा करो'),
  tourSteps: [
    L('This is a picture of the heart, with 24 parts. The Next part and Previous part buttons take you through them one by one. You can also choose any part from the list.', 'हे हृदयाचे चित्र आहे. त्यात २४ भाग आहेत. पुढचा भाग आणि मागचा भाग ही बटणे तुम्हाला एकेका भागाकडे नेतात. यादीतून कोणताही भाग निवडता येतो.', 'यह हृदय का चित्र है, जिसमें 24 भाग हैं। अगला भाग और पिछला भाग बटन तुम्हें एक-एक भाग पर ले जाते हैं। सूची से कोई भी भाग चुन सकते हो।'),
    L('There are two ways to explore. Guide me explains each part and what is around it. On my own says only the name, so you can move quickly.', 'शोधण्याच्या दोन पद्धती आहेत. मला मार्गदर्शन करा यात प्रत्येक भाग आणि त्याच्या आजूबाजूचे सांगितले जाते. मी स्वतः यात फक्त नाव सांगितले जाते, म्हणून पटकन पुढे जाता येते.', 'खोजने के दो तरीके हैं। मुझे रास्ता दिखाओ हर भाग और उसके आसपास के बारे में बताता है। मैं खुद में केवल नाम बोला जाता है, ताकि तुम जल्दी आगे बढ़ सको।'),
    L('When you explore with a finger, short sounds tell you what is under it. Listen to them now, or press Play beside each one.', 'बोटाने शोधताना छोटे आवाज सांगतात की बोटाखाली काय आहे. ते आता ऐका, किंवा प्रत्येकाशेजारचे वाजवा दाबा.', 'उँगली से खोजते समय छोटी आवाज़ें बताती हैं कि उसके नीचे क्या है। उन्हें अभी सुनो, या हर एक के पास बजाओ दबाओ।'),
    L('To hear a part again, tap it once, or press Short explanation. Repeat, at the bottom of the screen, says the last thing again. Repeat the instruction tells you again what to do.', 'भाग पुन्हा ऐकण्यासाठी त्यावर एकदा टॅप करा, किंवा थोडक्यात दाबा. स्क्रीनच्या तळाशी असलेले पुन्हा हे बटण शेवटचे बोललेले परत सांगते. सूचना पुन्हा ऐका हे बटण काय करायचे ते पुन्हा सांगते.', 'किसी भाग को फिर सुनने के लिए उस पर एक बार टैप करो, या संक्षेप में दबाओ। स्क्रीन के नीचे दोहराएँ बटन आखिरी बात फिर कहता है। निर्देश फिर सुनो बटन फिर बताता है कि क्या करना है।'),
    L('For more about a part, tap it twice, or press Longer explanation. What connects here tells you what is next to it.', 'भागाबद्दल अधिक ऐकण्यासाठी त्यावर दोनदा टॅप करा, किंवा सविस्तर दाबा. इथे काय जोडलेले आहे हे बटण त्याच्या शेजारी काय आहे ते सांगते.', 'किसी भाग के बारे में और जानने के लिए उस पर दो बार टैप करो, या विस्तार से दबाओ। यहाँ क्या जुड़ा है बटन बताता है कि उसके पास क्या है।'),
    L('To leave finger exploring, press the button just below the picture, or the Escape key. Stop, at the bottom of the screen, ends all sound.', 'बोटाने शोधणे बंद करण्यासाठी चित्राच्या लगेच खालचे बटण किंवा एस्केप की दाबा. स्क्रीनच्या तळाशी असलेले थांबवा हे बटण सर्व आवाज बंद करते.', 'उँगली से खोजना बंद करने के लिए चित्र के ठीक नीचे वाला बटन या एस्केप कुंजी दबाओ। स्क्रीन के नीचे बंद करें बटन सारी आवाज़ बंद कर देता है।'),
    L('You never have to use the picture. The list called Parts of the heart does everything with a keyboard or a screen reader. If you use TalkBack or VoiceOver, choose that in Settings, so that only one voice speaks.', 'चित्र वापरणे कधीही बंधनकारक नाही. हृदयाचे भाग या यादीतून कीबोर्ड किंवा स्क्रीन रीडरने सर्व काही करता येते. तुम्ही टॉकबॅक किंवा व्हॉइसओव्हर वापरत असाल तर सेटिंग्जमध्ये ते निवडा, म्हणजे एकच आवाज बोलेल.', 'चित्र का इस्तेमाल कभी ज़रूरी नहीं है। हृदय के भाग नाम की सूची से कीबोर्ड या स्क्रीन रीडर से सब कुछ हो जाता है। अगर तुम टॉकबैक या वॉइसओवर चलाते हो, तो सेटिंग्स में वह चुनो, ताकि एक ही आवाज़ बोले।'),
  ],
  a: [
    L('Press Next part, or choose a part from the list.', 'पुढचा भाग दाबा, किंवा यादीतून भाग निवडा.', 'अगला भाग दबाओ, या सूची से भाग चुनो।'),
    L('Say or press: Next, Previous, Longer, Shorter, or Describe the whole heart.', 'बोला किंवा दाबा: पुढचा, मागचा, सविस्तर, थोडक्यात, किंवा संपूर्ण वर्णन.', 'बोलो या दबाओ: अगला, पिछला, विस्तार, संक्षेप, या पूरा वर्णन।'),
    L('Follow the blood, or check yourself.', 'रक्ताच्या मार्गाने चला, किंवा स्वतःला तपासा.', 'रक्त के साथ चलो, या खुद को जाँचो।'),
  ],
}
