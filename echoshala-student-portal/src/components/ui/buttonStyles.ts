const base = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-center font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55'
export const buttonStyles = {
  primary: `${base} bg-brand text-on-brand not-disabled:hover:bg-brand-soft`,
  secondary: `${base} border border-control bg-surface text-heading not-disabled:hover:bg-sky`,
  quiet: `${base} text-link not-disabled:hover:bg-sky`,
  danger: `${base} border border-bad bg-surface text-bad not-disabled:hover:bg-bad-soft`,
}
