/** Voices misread the name, so it is spelled for them as it sounds: Echo-sha-laa. What is shown on the screen does not change. */
export const pronounce = (text: string) => text.replace(/EchoShala/g, 'Echo shah-lah').replace(/इकोशाला/g, 'एको शाला')
