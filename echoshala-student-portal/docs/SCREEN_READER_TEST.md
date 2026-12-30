# Screen reader test

This checks whether a blind student can use the portal alone. Allow about 30 minutes for each phone. A blind tester should lead it. Do not help unless they ask, and write down where help was needed.

## Set up an Android phone

The phone must open the site as `localhost`. Otherwise the browser blocks the microphone and offline use.

1. On the phone, turn on Developer options and USB debugging. Connect it to the computer with a cable.
2. On the computer, run `npm run build` and then `npm run preview`.
3. In Chrome on the computer, open `chrome://inspect/#devices`. Choose **Port forwarding** and add port `4174` with address `localhost:4174`.
4. On the phone, open `http://localhost:4174` in Chrome.
5. For Marathi speech, install the Marathi voice in the phone's text-to-speech settings.

An iPhone cannot be connected this way. It needs the site on a secure (https) address.

## Test A: with TalkBack or VoiceOver

Turn the screen reader on before opening the site.

| Step | It passes if |
|---|---|
| 1. Choose a language, then "I use TalkBack, VoiceOver…" | Both choices can be made without sight. EchoShala may speak on these first two screens only. |
| 2. Sign in with a wrong PIN, then the right one (ES-01, 1234 on the local test database) | The error is read once and says how to fix it |
| 3. Reach the Dashboard | The heading and introduction are read once. Two voices never talk together. |
| 4. Open Sensory Learning, Science, Motion, then the bus graph | Each page's name is read on arrival |
| 5. Play the lesson. Pause, resume and stop it. | The lesson stops at once |
| 6. In Explore, hear the whole graph | The rise, flat part and steep rise can be told apart |
| 7. In Check yourself, answer the question about velocity wrongly twice | The result is read, and Concept Rescue is offered |
| 8. Finish Concept Rescue and return | The same question is waiting |
| 9. Open the heart lesson. Go through its four layers with Next part and Go on to Layer, then follow the blood | Every part can be reached without finger exploring. The tester can say what each layer added, and retell the blood's journey |
| 10. Open My Learning Twin and hear the summary | It matches what the student did |
| 11. Save a lesson, turn on airplane mode, and open it | The saved lesson opens. An unsaved one explains why it cannot. |

## Test B: without a screen reader

Turn TalkBack off. In Settings, choose "Speak everything".

| Step | It passes if |
|---|---|
| 1. On the Dashboard, find "How to use EchoShala" with one finger and tap twice | The demo plays, and the tester can say how to move and choose |
| 2. Move one finger slowly around a page, then keep it still | Each thing is named once, and nothing opens |
| 3. Find a button, lift the finger, then tap twice somewhere else | The button that was heard is used, once |
| 4. Slide two fingers, then hold one finger near the bottom edge | The page scrolls both ways, and nothing is selected |
| 5. Find Stop at the bottom while a lesson plays, and tap twice | The sound stops |
| 6. Touch something while a lesson plays | The lesson pauses, and Resume continues it |
| 7. Press Speak and say "open Science" in each language | It listens only after the button is pressed, and opens Science |
| 8. Refuse the microphone | The app says that buttons can do everything |
| 9. Explore a diagram with a finger | Each part is spoken, and the phone vibrates where it can |

## Test B2: with a laptop keyboard

Turn the screen reader off and choose "Speak everything". Do not touch the mouse.

| Step | It passes if |
|---|---|
| 1. Press Right and Left through the Dashboard | Each option is spoken with its purpose. The first and last are announced. Nothing opens. |
| 2. Press Escape on a subject | It opens, and the new page says its name and first option |
| 3. Press Space, go through the bottom buttons, choose Help, then close it | The tester always knows where they are |
| 4. Press Space again | The tester is back at the same option on the page |
| 5. Sign out and sign in again | Space and the arrows work normally while typing, and the PIN is never read out |

## Test C: the heart lesson

Open *Structure of the heart* and go to Explore. Do steps 1 to 8 with TalkBack on Android, and again with VoiceOver on an iPhone. An iPhone needs the site on a secure (https) address. Do steps 9 to 14 with the screen reader off and "Speak everything" chosen.

| Step | It passes if |
|---|---|
| 1. Start the tutorial, go through it, then replay it | Each step is read once, and it can be skipped |
| 2. In the tutorial, press Play beside each sound | The tester can tell the sounds apart |
| 3. In Layer 1, under Parts of the heart, choose a part | Focus moves to the part, and its name is read once |
| 4. Press "What connects here?" and follow the blood from part to part | The tester can say where the blood goes next |
| 5. Go on through the layers to Layer 4, and use Next step to the end | Each layer introduces itself. All 12 steps are read, and the lungs are explained |
| 6. Open a layer's short check and give one wrong answer | The reason is read, and focus goes to the result |
| 7. Leave a part | The tester knows where they are |
| 8. Listen through the whole lesson | Two voices never speak at once |
| 9. Move one finger slowly over the picture | Names match the finger, do not flicker on borders, and the page does not scroll |
| 10. In Extra, cross the wall of each ventricle | The tester can say which wall is thicker |
| 11. In Layer 3, cross the superior vena cava near the top | "Passing behind" is heard, and is understood |
| 12. In Layer 4, follow the path with a finger | The directions lead back to the path, and from the lungs to the pulmonary veins |
| 13. In the short check on Layer 1, answer "Find the left ventricle" with two taps on the picture | The answer is accepted |
| 14. Turn exploring sounds off, then lock the phone during speech | Sounds stop. Write down what happens to speech on the locked phone |

Then ask the tester to describe the heart in their own words: which chamber is where, and the way the blood goes.

## Write down

Phone, Android or iOS version, browser, screen reader version, language, each step's result, and the tester's own words about what was confusing.
