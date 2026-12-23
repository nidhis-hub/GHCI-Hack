// Marathi and Hindi for the names of subjects, chapters and topics. The server keeps these names in
// English only. A name that is not listed here is shown in English.
import { E, L, type Text } from './types.ts'

const known = [
  L('Science', 'विज्ञान', 'विज्ञान'), L('Mathematics', 'गणित', 'गणित'),
  L('Life Processes', 'जीवन प्रक्रिया', 'जैव प्रक्रम'), L('Metals and Nonmetals', 'धातू आणि अधातू', 'धातु और अधातु'), L('Matter Around Us', 'आपल्या सभोवतालचे पदार्थ', 'हमारे आस-पास के पदार्थ'), L('Pressure: P = F / A', 'दाब: P = F / A', 'दाब: P = F / A'),
  L('Motion', 'गती', 'गति'), L('Laws of Motion', 'गतीचे नियम', 'गति के नियम'), L('Force and Pressure', 'बल आणि दाब', 'बल और दाब'), L('Water in Our Village', 'आपल्या गावातील पाणी', 'हमारे गाँव का पानी'),
  L('Distance-time graph of a bus', 'बसचा अंतर-काल आलेख', 'बस का दूरी-समय आलेख'), L('How a hand pump works', 'हातपंप कसा चालतो', 'हैंडपंप कैसे काम करता है'), L('Rusting of iron', 'लोखंडाचे गंजणे', 'लोहे में जंग लगना'),
  L('Structure of the heart', 'हृदयाची रचना', 'हृदय की संरचना'), L('Water level in a well', 'विहिरीतील पाण्याची पातळी', 'कुएँ का जल स्तर'), L('Speed', 'चाल', 'चाल'),
]
const byName = new Map(known.map((t) => [t.en, t]))
export const titleOf = (english: string): Text => byName.get(english) ?? E(english)
