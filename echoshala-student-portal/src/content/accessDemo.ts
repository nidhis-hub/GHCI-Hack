// The short demo on the first page and the Dashboard: how to use EchoShala without sight.
// The recordings are made from these words with `npm run demo:audio`, so what is heard and what is shown always match.
import { L, type Text } from './types.ts'

export const DEMO = {
  hello: L('Welcome to EchoShala. This short demo explains how to use it without looking at the screen.', 'इकोशालामध्ये स्वागत आहे. स्क्रीनकडे न पाहता इकोशाला कसे वापरायचे ते हा छोटा डेमो सांगतो.', 'इकोशाला में स्वागत है। स्क्रीन देखे बिना इकोशाला कैसे चलाएँ, यह छोटा डेमो बताता है।'),
  keysMove: L('Press the right arrow key to go to the next option, and the left arrow key to go back. Each option is spoken. Moving never opens anything.', 'पुढच्या पर्यायाकडे जाण्यासाठी उजवा बाण दाबा, मागे जाण्यासाठी डावा बाण दाबा. प्रत्येक पर्याय बोलला जातो. फक्त पुढे-मागे गेल्याने काहीही उघडत नाही.', 'अगले विकल्प पर जाने के लिए दायाँ तीर दबाओ, और पीछे जाने के लिए बायाँ तीर। हर विकल्प बोला जाता है। केवल आगे-पीछे जाने से कुछ नहीं खुलता।'),
  keysSelect: L('To choose the option you just heard, press Escape.', 'नुकताच ऐकलेला पर्याय निवडण्यासाठी एस्केप दाबा.', 'अभी सुना हुआ विकल्प चुनने के लिए एस्केप दबाओ।'),
  keysBar: L('Press Space to reach the buttons at the bottom: Repeat, Pause, Stop, Help and Speak. The arrow keys move between them, and Escape chooses. Press Space again to go back to the page.', 'तळाच्या बटणांकडे जाण्यासाठी स्पेस दाबा: पुन्हा, विराम, थांबवा, मदत आणि बोला. बाण त्यांच्यात पुढे-मागे नेतात, आणि एस्केपने निवडता येते. पानाकडे परत जाण्यासाठी पुन्हा स्पेस दाबा.', 'नीचे के बटनों पर जाने के लिए स्पेस दबाओ: दोहराएँ, रोकें, बंद करें, मदद और बोलो। तीर उनके बीच ले जाते हैं, और एस्केप से चुनते हैं। पृष्ठ पर लौटने के लिए फिर स्पेस दबाओ।'),
  keysType: L('To write in a text box, choose it with Escape and type. Press Escape again when you finish.', 'लिहिण्याच्या जागेत लिहिण्यासाठी ती एस्केपने निवडा आणि लिहा. झाल्यावर पुन्हा एस्केप दाबा.', 'लिखने की जगह में लिखने के लिए उसे एस्केप से चुनो और लिखो। पूरा होने पर फिर एस्केप दबाओ।'),
  touchMode: L('The finger movements in this demo work when Speak everything is chosen in Settings.', 'या डेमोमधील बोटांच्या हालचाली सेटिंग्जमध्ये सर्व काही बोला निवडल्यावर चालतात.', 'इस डेमो की उँगलियों की हरकतें तब चलती हैं जब सेटिंग्स में सब कुछ बोलो चुना हो।'),
  touchMove: L('Move one finger slowly over the screen. Each thing under your finger is spoken. Moving never opens anything.', 'स्क्रीनवर एक बोट हळू फिरवा. बोटाखाली जे येईल ते बोलले जाते. फक्त बोट फिरवल्याने काहीही उघडत नाही.', 'स्क्रीन पर एक उँगली धीरे घुमाओ। उँगली के नीचे जो आता है वह बोला जाता है। केवल उँगली घुमाने से कुछ नहीं खुलता।'),
  touchSelect: L('To choose the last thing you heard, tap twice quickly, anywhere on the screen.', 'शेवटचे ऐकलेले निवडण्यासाठी स्क्रीनवर कुठेही पटकन दोनदा टॅप करा.', 'आखिरी सुनी चीज़ चुनने के लिए स्क्रीन पर कहीं भी जल्दी से दो बार टैप करो।'),
  touchScroll: L('To scroll, slide two fingers up or down. You can also hold one finger near the top or the bottom edge, and the page moves slowly.', 'पान सरकवण्यासाठी दोन बोटे वर किंवा खाली सरकवा. वरच्या किंवा खालच्या कडेजवळ एक बोट धरून ठेवले तरी पान हळू सरकते.', 'पृष्ठ सरकाने के लिए दो उँगलियाँ ऊपर या नीचे सरकाओ। ऊपर या नीचे के किनारे के पास एक उँगली रोके रखने से भी पृष्ठ धीरे सरकता है।'),
  touchBar: L('At the bottom of every page are the same buttons: Repeat, Pause, Stop, Help and Speak. Find one with your finger, then tap twice.', 'प्रत्येक पानाच्या तळाशी तीच बटणे असतात: पुन्हा, विराम, थांबवा, मदत आणि बोला. बोटाने एक शोधा, मग दोनदा टॅप करा.', 'हर पृष्ठ के नीचे वही बटन होते हैं: दोहराएँ, रोकें, बंद करें, मदद और बोलो। उँगली से एक खोजो, फिर दो बार टैप करो।'),
  end: L('That is all. You can hear this demo again on the Dashboard at any time.', 'एवढेच. हा डेमो डॅशबोर्डवर कधीही पुन्हा ऐकता येतो.', 'बस इतना ही। यह डेमो डैशबोर्ड पर कभी भी फिर सुन सकते हो।'),
} satisfies Record<string, Text>
export type DemoStep = keyof typeof DEMO

export const demoSteps = (phone: boolean, explores: boolean): DemoStep[] =>
  phone ? ['hello', ...(explores ? [] : ['touchMode' as const]), 'touchMove', 'touchSelect', 'touchScroll', 'touchBar', 'end'] : ['hello', 'keysMove', 'keysSelect', 'keysBar', 'keysType', 'end']
