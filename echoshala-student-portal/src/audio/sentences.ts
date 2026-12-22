/** Short pieces keep pause and resume precise, and avoid a Chrome fault with long speech. */
export const sentences = (text: string): string[] => (text.match(/(?:[^.!?।]|\.(?=\d))+[.!?।]*/g) ?? []).map((s) => s.trim()).filter(Boolean)
