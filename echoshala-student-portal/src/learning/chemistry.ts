// Exact atom counting in plain code, the same rules as the Teacher Portal checker. No AI is used.
export type Atoms = Record<string, number>
/** Counts the atoms in one formula such as Fe2O3 or Ca(OH)2. */
export function countFormula(formula: string): Atoms {
  const tokens = formula.match(/[A-Z][a-z]?\d*|\(|\)\d*/g)
  if (!tokens || tokens.join('') !== formula) throw new Error(`Cannot read the formula ${formula}`)
  const stack: Atoms[] = [{}]
  for (const token of tokens) {
    if (token === '(') { stack.push({}); continue }
    if (token.startsWith(')')) {
      const group = stack.pop()!
      const parent = stack.at(-1)
      if (!parent) throw new Error(`Cannot read the formula ${formula}`)
      for (const [el, n] of Object.entries(group)) parent[el] = (parent[el] ?? 0) + n * Number(token.slice(1) || 1)
      continue
    }
    const [, el, n] = /^([A-Z][a-z]?)(\d*)$/.exec(token)!
    const top = stack.at(-1)!
    top[el] = (top[el] ?? 0) + Number(n || 1)
  }
  if (stack.length !== 1) throw new Error(`Cannot read the formula ${formula}`)
  return stack[0]
}
export function countSide(formulas: string[], coefficients: number[]): Atoms {
  const total: Atoms = {}
  formulas.forEach((f, i) => { for (const [el, n] of Object.entries(countFormula(f))) total[el] = (total[el] ?? 0) + n * coefficients[i] })
  return total
}
export function balance(left: string[], right: string[], coefficients: number[]) {
  const l = countSide(left, coefficients.slice(0, left.length))
  const r = countSide(right, coefficients.slice(left.length))
  const rows = [...new Set([...Object.keys(l), ...Object.keys(r)])].map((element) => ({ element, left: l[element] ?? 0, right: r[element] ?? 0 }))
  return { rows, balanced: rows.every((row) => row.left === row.right) }
}
