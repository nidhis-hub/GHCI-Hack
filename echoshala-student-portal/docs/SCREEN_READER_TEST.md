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
| 9. Open the heart or hand pump diagram and use Next part | Every part can be reached without finger exploring |
| 10. Open My Learning Twin and hear the summary | It matches what the student did |
| 11. Save a lesson, turn on airplane mode, and open it | The saved lesson opens. An unsaved one explains why it cannot. |

## Test B: without a screen reader

Turn TalkBack off. In Settings, choose "Speak everything".

| Step | It passes if |
|---|---|
| 1. Tap around a page | The first tap names the item and the second uses it |
| 2. Tap something while a lesson plays | The lesson pauses, and Resume continues it |
| 3. Press Speak and say "open Science" in each language | It listens only after the button is pressed, and opens Science |
| 4. Refuse the microphone | The app says that buttons can do everything |
| 5. Explore a diagram with a finger | Each part is spoken, and the phone vibrates where it can |

## Write down

Phone, Android or iOS version, browser, screen reader version, language, each step's result, and the tester's own words about what was confusing.
