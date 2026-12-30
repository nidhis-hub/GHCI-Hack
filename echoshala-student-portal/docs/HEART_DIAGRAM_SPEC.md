# Heart diagram: implementation specification

> The chapter was later reorganised into four layers, taught from the project owner's reference chapter. Where this document differs, for example on listing parts by side, on 24 parts or on the pulmonary trunk's name, [the lesson's description](HEART_LESSON.md) is current.

This combines the original heart diagram brief with the later refinements. Nothing from the original has been removed. Where a refinement touches an original requirement, section 16 says how the two fit together.

## 1. Purpose

EchoShala turns textbook passages into lessons students can hear and explore. The Explore step of the heart lesson ("The four chambers") shows a symmetrical valentine shape split into four equal quadrants, with two unnamed tubes on top. It has "Guide me" and "On my own" modes, finger and mouse exploration, a parts list, short and longer explanations, and spoken output.

It is anatomically wrong. Chambers and walls are equal, the great vessels are not represented, there are no valves, and the shape and tilt are unrealistic.

Replace it with an accurate front cross-section designed for students who cannot see it.

- Accuracy and non-visual usability matter more than visual realism, symmetry or appearance.
- Do not build a 3D model.
- Do not copy images or models from other websites.
- This extends a working project. It is not a new one.

## 2. Anatomy

### 2.1 Orientation

- The view is from the front. **The heart's right side is on the viewer's left.**
- All names refer to the heart's (body's) side.
- Every description that mentions position must make clear which side it means: the heart's or the viewer's.

### 2.2 Shape

A tilted cone. The broad base is at the top. The apex points down and to the heart's left (viewer's right), and is formed by the left ventricle.

### 2.3 Chambers and septa

| Structure | Place | Notes |
|---|---|---|
| Right atrium | Upper, viewer's left | Thin wall |
| Right ventricle | Lower, viewer's left | Wraps partly in front of the left ventricle |
| Left atrium | Upper, viewer's right | Lies mostly towards the back. Thin wall |
| Left ventricle | Lower, viewer's right | Muscular wall about three times as thick as the right ventricle's |
| Interatrial septum | Between the atria | Separates the two sides |
| Interventricular septum | Between the ventricles | Separates the two sides |

The difference between the ventricle walls must be perceptible by touch and by sound. Show it as actual wall thickness, not as a larger chamber.

### 2.4 Valves

| Valve | Junction | Flaps |
|---|---|---|
| Tricuspid | Right atrium to right ventricle | 3 |
| Bicuspid (mitral) | Left atrium to left ventricle | 2 |
| Pulmonary semilunar | Right ventricle to pulmonary artery | |
| Aortic semilunar | Left ventricle to aorta | |

Each valve sits exactly at its junction.

### 2.5 Vessels

- The superior vena cava enters the right atrium from above, and the inferior vena cava from below.
- The pulmonary trunk leaves the right ventricle, passes **in front of** the root of the aorta, and divides into the left and right pulmonary arteries.
- The aorta leaves the left ventricle, rises, and arches over the pulmonary artery branches towards the heart's left. The arch and the branches must be clearly distinguishable.
- Four pulmonary veins, two from each lung, enter the left atrium **from behind**.

### 2.6 Blood path

body → venae cavae → right atrium → tricuspid valve → right ventricle → pulmonary valve → pulmonary artery → lungs → pulmonary veins → left atrium → mitral valve → left ventricle → aortic valve → aorta → body

### 2.7 Teaching points

- Pulmonary arteries carry oxygen-poor blood. Pulmonary veins carry oxygen-rich blood.
- Both atria contract together, then both ventricles. The path is a route, not a sequence of separate beats.

### 2.8 Crossings

Vessels cross in a real heart. In the flat diagram:

- define which vessel is in front;
- never merge their touch regions;
- say "passes behind" when the finger reaches a crossing, and explain which vessel is in front of which.

### 2.9 Anatomical validation checklist

Complete this and submit it for review before any work beyond the SVG.

- [ ] Every name uses the heart's side, and every position says whose side it means.
- [ ] The heart's right side is on the viewer's left throughout.
- [ ] The base is at the top, and the apex points down and to the heart's left.
- [ ] The apex is formed by the left ventricle.
- [ ] The left ventricle's wall measures about three times the right ventricle's. The measurements are given.
- [ ] That difference is in the wall, not in the size of the chamber.
- [ ] Both atria have thin walls.
- [ ] The right ventricle lies partly in front of the left ventricle.
- [ ] The left atrium lies mostly towards the back.
- [ ] Both septa separate the two sides.
- [ ] All four valves sit at the right junctions, with the right number of flaps where specified.
- [ ] The superior vena cava enters from above and the inferior vena cava from below.
- [ ] The pulmonary trunk passes in front of the root of the aorta, then divides in two.
- [ ] The aortic arch passes over the pulmonary artery branches and can be told apart from them.
- [ ] Four pulmonary veins enter the left atrium from behind, two from each lung.
- [ ] Every crossing states which vessel is in front, and no touch regions are merged.
- [ ] The connections in the data form the path in 2.6.
- [ ] The oxygen state is right for every part, including the pulmonary arteries and veins.
- [ ] Every departure from a real heart made to flatten the picture is listed.

## 3. Central data model

Keep one structured source of truth, for example JSON. The SVG, diagram regions, touch exploration, parts list, guided tours, narration, quiz and tactile export all read from it. No anatomical text is hard-coded in components.

| Field | Holds |
|---|---|
| ID | Stable identifier |
| Names | English, Hindi and Marathi, with the English scientific term kept |
| Position description | Where it is, stating whose side is meant |
| Short explanation | |
| Long explanation | |
| Connections | What flows in and what flows out |
| Oxygen state | |
| Layer order | What is in front of what |
| Anatomical orientation | The heart's side, the viewer's side, and front or back |
| Spatial relationships | Above, below, in front of, behind, inside, connected to |
| Touch exploration description | What is said when a finger arrives |
| Audio cue category | Chamber, wall, valve, vessel or outside |
| Quiz questions | The questions associated with the part |
| Accessibility navigation label | The label for keyboard and screen-reader use |
| Tactile identifier | The letter used on the tactile version |

## 4. Finger and mouse exploration

- Use pointer events on an SVG with one region for each chamber, wall, septum, valve and vessel.
- Speak a part's name on entry. Add hysteresis, so a finger on a border does not chatter between names. Cancel stale speech.
- Use distinct short sounds for: inside a chamber, wall, valve, vessel, and outside the heart.
- Stereo pan follows horizontal position. Pitch follows vertical position, higher at the top.
- Include a short lesson that teaches these sounds, and a mute setting.
- Vibration is optional and feature-detected. Nothing may depend on it.
- A single tap repeats. A double tap gives more detail.
- Touch targets and channels are at least about 48 CSS px where possible. On a small screen, offer zoomed views (right side, left side, vessels) instead of shrinking parts.
- Set `touch-action` so that exploring does not scroll the page, with an obvious spoken way to leave.

### 4.1 Understanding space, not only names

Naming a structure does not mean the student knows where it is. When a student explores a structure, the system must:

- say whether it is above, below, in front of, behind, inside or connected to another structure;
- describe the boundaries of chambers and what surrounds them;
- explain the transition between neighbouring structures;
- clearly distinguish structures that overlap in the picture but lie in different layers;
- explain when one vessel passes behind or in front of another.

All spatial descriptions follow the orientation in 2.1.

## 5. Screen-reader and keyboard mode

This mode is complete without touch exploration.

- TalkBack and VoiceOver intercept touch gestures, so free dragging is never the only way.
- Provide semantic, focusable controls: Heart → side → part → "What connects here?"
- Arrow keys move along anatomical connections, Enter gives detail, and Escape leaves.
- EchoShala's voice and the screen reader must not talk over each other. Follow the student's existing preference.

## 6. Follow the blood

- A guided trace through the full path in 2.6, one segment at a time.
- A soft continuous tone plays while the finger is on the path. Off the path there is a different cue and a spoken direction, such as "move down and slightly left". Directions refer to the screen, and the app says so once.
- Step-by-step buttons give the same journey without dragging.
- At the lungs, narrate the gap clearly and guide the finger to the pulmonary veins.

## 7. Check yourself

Keep these questions:

- "Find the left ventricle."
- "Where does blood go after the right atrium?"
- "Which wall is thickest, and why?"

Include every type below:

| Type | Example |
|---|---|
| Identification | Find the left ventricle. |
| Connections | What connects the right atrium to the right ventricle? |
| Blood circulation | Where does blood travel after leaving the right ventricle? |
| Understanding | Why is the left ventricular wall thicker? |
| Misconception | Do pulmonary arteries carry oxygen-rich or oxygen-poor blood? |

- Every question can be answered by touch or by keyboard.
- Spoken feedback explains why an answer is right or wrong.
- Never rely on colour or on recognising something by sight.
- Questions use the central data model.
- Questions and answers are in English, Hindi and Marathi.

## 8. First-time tutorial

When a student first opens the heart exploration, offer an optional voice-guided tutorial. It demonstrates:

1. how to navigate the diagram;
2. how to use "Guide me" and "On my own";
3. what each audio cue means;
4. how to repeat a structure's name and explanation;
5. how to hear longer explanations;
6. how to leave the exploration;
7. how to switch to keyboard and screen-reader navigation.

Students can skip or replay it. It never depends on visual instructions, and it follows the student's language preference.

## 9. Speech and audio

Reuse EchoShala's speech queue, audio infrastructure and preferences. Do not build an independent speech system.

- Prevent overlapping narration.
- Cancel outdated narration when the student moves to another structure.
- Exploration sounds must not interrupt important instructions.
- Provide a way to repeat the last spoken instruction.
- Narration can be paused and resumed.
- Respect the existing language, voice and accessibility preferences.
- Audio stays predictable when switching between modes.
- Distinguish instructional narration from navigational cues.

## 10. Languages

- Provide English, Hindi and Marathi for every name, instruction and explanation, using the existing translation system.
- Keep the English scientific term available in Hindi and Marathi.
- List all new Hindi and Marathi strings in one file, for review by a native-speaking science teacher.

## 11. Tactile version

Export a separate, simplified black-and-white SVG for swell paper or embossing.

- A4, with thick outlines, clearly separated parts and a few distinct textures.
- No overlapping lines.
- An orientation mark at the top.
- A letter key instead of long labels. The app's narration uses the same letters.
- Leave marked places for braille. Do not invent braille.

## 12. Display, mobile and offline

- Keep high contrast and zoom for low-vision students, reduced-motion support, and offline use.
- Test different mobile screen sizes, touch target sizes, and audio performance and responsiveness.
- Test that the anatomical information and supported audio are available offline.
- Test reduced motion, high contrast and zoom.
- Fall back gracefully when vibration or spatial audio is unavailable.

### Screen-off use

Support this only as far as the platform, browser and operating system allow. Do not promise universal background audio or screen-reader behaviour. Document anything unsupported or unverified.

## 13. Protecting the rest of EchoShala

- Inspect the architecture first, and identify reusable components and the speech, translation, accessibility and offline systems.
- Preserve everything outside the heart lesson. Do not break existing EchoMaps or other lessons.
- Reuse the existing stack, settings, design language and navigation conventions.
- Add no dependency without explaining why it is needed.
- Add regression tests for existing functionality affected by the changes.

## 14. Stages and approvals

Do not start a stage without explicit approval of the one before. After each stage, run the tests and report what changed.

| Stage | Work | Ends with |
|---|---|---|
| 0. Inspection | Inspect the repository. Present the architecture, files to change, data model and risks. Modify no files. | **Stop for approval** |
| 1. Data model and SVG | Build the central data model and the accurate 2D SVG, with correct spatial relationships. | Screenshots and the checklist in 2.9. **Stop for anatomy review** |
| 2. Accessible navigation | Keyboard navigation and screen-reader compatibility. Test semantic controls and navigation paths. | **Stop for approval** |
| 3. Touch exploration | Finger and mouse exploration, audio cues, speech, optional vibration and the tutorial. | **Stop for approval** |
| 4. Follow the blood | The full guided journey, spoken directions and step-by-step alternative. It must work without free touch. | **Stop for approval** |
| 5. Quiz, languages, tactile | The expanded quiz, all translations, the tactile SVG and the translation review file. | **Stop for approval** |
| 6. Final audit | All automated and regression tests, the manual checklists, and the documented limits. | Verified results kept apart from assumptions |

## 15. Done when

**Automated tests check that:**

- the connections form the blood path in 2.6;
- every part has all three languages;
- every part is reachable by keyboard;
- existing functionality still works.

**Also:**

- Spatial relationships can be understood from the spoken explanations.
- Every supported interaction works without sight.
- Every feature except free-touch exploration works with the screen off, within the limits in section 12.
- The tactile export meets section 11.
- There is a manual test checklist for Android with TalkBack and for iPhone with VoiceOver.
- Performance, offline and compatibility limits are documented.

**Reporting:** state what was tested, what was not, and what needs a blind student or a science teacher. Do not claim successful real-device accessibility testing, accurate translations or student understanding without actual testing.

## 16. How the refinements fit the original

| Topic | Original | Refinement | Reading used here |
|---|---|---|---|
| Build order | Five steps, stopping after the plan and the SVG | Seven stages, stopping after each | Same order, with more approval points. The tutorial joins touch exploration |
| Screen off | Everything except free touch works with the screen off | Only as far as the platform allows | The original goal stands. Platform limits are documented, not hidden |
| Quiz | Three questions | Five types | All three original questions stay |
| Data model | Eight kinds of field | Seven more | All fifteen are required |
