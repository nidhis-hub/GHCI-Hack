# The heart lesson: how it works, and what has been checked

The full requirements are in [the specification](HEART_DIAGRAM_SPEC.md).

## The four layers

The chapter teaches one drawing in stages. Later parts are not drawn, named in the list or mentioned until their layer.

| Layer | New in the picture | The student learns |
|---|---|---|
| 1. The four chambers | Chambers and their walls | 4 chambers |
| 2. The valves | Valves, and faint tube ends where two of them lead | 4 valves, from left to right |
| 3. The major blood vessels | Vessels | 7 vessels. The main pulmonary artery is named, but not counted |
| 4. The whole heart | Everything | The blood's journey in 12 steps, and all 15 structures together |

- Each layer introduces itself aloud and ends with a short check. Nothing is locked.
- Only the parts of the chosen layer answer to touch. Parts of earlier layers stay in the picture, pale and silent. The layer switch is just above the picture.
- The walls, the septa and the full quiz are under **Extra**, outside the layers.
- The step is complete once all 15 structures have been met. Following the blood to its end meets them all.
- The audio lesson has the same four sections, made from the same words, and then the heartbeat.

## Where things are

| Part | File |
|---|---|
| The four layers and the twelve steps | `echoshala-teacher-portal/shared/heartLayers.ts` |
| All facts, shapes, connections and questions | `echoshala-teacher-portal/shared/heart.ts` |
| Marathi and Hindi descriptions | `echoshala-teacher-portal/shared/heartWords.ts` |
| Tactile pages | `echoshala-teacher-portal/shared/heartTactile.ts`, saved in [`docs/heart`](../../echoshala-teacher-portal/docs/heart) |
| Screens | `src/explore/heart/` |
| Rules for keys, fingers and paths | `src/explore/heart/logic.ts` |
| Buttons and instructions | `src/explore/heart/words.ts` |
| [Translations to review](HEART_TRANSLATIONS_REVIEW.md) | Made by `npm run heart:files` |

The layers open only when an approved lesson has all 22 parts. A lesson approved earlier, with four chambers or with 24 parts, keeps its content and gets the drawing. To get everything, a teacher must approve a new version. A new practice database already has it.

## Simplifications in the drawing

A real heart is not flat, so no single slice shows all of this. A science teacher should check these choices:

1. The top of the right ventricle and the pulmonary valve cover much of the aorta's root, along with the base of the main pulmonary artery.
2. In the picture, the pulmonary valve is slightly to the left of the aortic valve. In a real heart it is usually to the right.
3. The aorta's branches to the head and arms, and the heart's own coronary arteries, are left out.
4. Vessels are straightened, and front and back parts are shown in one flat picture.

The tactile picture also leaves out the part of the aorta that goes down behind the heart.

## Checked

- Automated tests cover the path of the blood, the wall thickness, all three languages, reaching every part by keyboard, finger tracking, sounds, the quiz and the tactile pages.
- The lesson was run in desktop Chrome with simulated keys, mouse and touch, at 360, 390 and 1280 pixels wide. The checks covered light and dark themes, large text, reduced motion, and the three languages.
- The built app was used with its server switched off, after the lesson had been downloaded.
- In screen reader mode, EchoShala's own voice stayed silent and the text went to the live region.
- The hand pump, speed and bus lessons, and a four-part heart lesson, still work.

## Not checked

- TalkBack, VoiceOver, or any real phone. Use [the test script](SCREEN_READER_TEST.md).
- Whether blind students understand it, or find the sounds clear.
- The Marathi and Hindi text. No fluent speaker has read it.
- The science. A science teacher should review the parts list, the simplifications and the questions.
- The tactile pages. They have not been printed on swell paper or embossed, and no tactile graphics specialist has seen them. Large solid areas can swell unevenly, so make a test print first.

## Known limits

| Limit | What to do |
|---|---|
| Screen readers use the touches themselves, so finger exploring may not work while they are on | Everything is also in the list, the buttons and the arrow keys |
| Some screen readers keep the arrow keys for themselves | "What connects here?" and the Next buttons do the same |
| On a phone 360 pixels wide, the thick wall is about 19 pixels across in the whole picture | The larger side views make it about 48 pixels. Valves and thin walls stay below 48 |
| With the phone locked, the browser may stop speech and sounds. This has not been tested | Keep the screen on. The app never needs the student to look at it |
| iPhones do not vibrate from a web page | Vibration only repeats what is spoken |
| Older browsers may not place sounds left and right | The sounds still play, and names are always spoken |
| Speech uses the device's own voices, and some need the internet | Install a voice for the language on the device |
| Finger tracking takes well under 1 ms for each movement on a laptop | Not measured on a low-cost phone |
