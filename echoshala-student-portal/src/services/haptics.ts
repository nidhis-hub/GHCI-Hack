import { settingsStore } from '../state/settings.ts'
const patterns = { short: 40, double: [40, 60, 40], long: 160, done: [60, 60, 60, 60, 160] }
export const canVibrate = 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches
/** An extra only. Everything it signals is also spoken and shown. */
export const vibrate = (pattern: keyof typeof patterns) => { if (settingsStore.get().haptics && canVibrate) navigator.vibrate(patterns[pattern]) }
