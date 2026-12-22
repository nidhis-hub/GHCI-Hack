// Copied from the Teacher Portal, with a loading state added. Text turns navy on cyan,
// because white on that cyan is only about 2.9:1 and hard to read.
import { ArrowRight, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = { children: ReactNode; className?: string } & (
  | { to: string }
  | { to?: undefined; type?: 'button' | 'submit'; disabled?: boolean; loading?: boolean; onClick?: () => void }
)

const shell =
  'group relative isolate inline-flex min-h-12 items-center justify-center overflow-hidden rounded-[100px] bg-brand px-10 py-3 font-medium text-on-brand transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] hover:rounded-xl hover:text-navy focus-visible:rounded-xl focus-visible:text-navy active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60'
const arrow = 'absolute size-4 transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]'

export function FlowButton({ children, className = '', ...props }: Props) {
  const inner = (
    <>
      <span aria-hidden className="absolute top-1/2 left-1/2 -z-10 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-flow opacity-0 transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:size-[28rem] group-hover:opacity-100 group-focus-visible:size-[28rem] group-focus-visible:opacity-100" />
      <ArrowRight aria-hidden className={`${arrow} -left-6 group-hover:left-4 group-focus-visible:left-4`} />
      <span className="-translate-x-2 transition-transform duration-700 ease-out group-hover:translate-x-2 group-focus-visible:translate-x-2">{children}</span>
      <ArrowRight aria-hidden className={`${arrow} right-4 group-hover:-right-6 group-focus-visible:-right-6`} />
    </>
  )
  if (props.to !== undefined) return <Link to={props.to} className={`${shell} ${className}`}>{inner}</Link>
  const { type = 'button', disabled, loading, onClick } = props
  return <button type={type} disabled={disabled || loading} aria-busy={loading} onClick={onClick} className={`${shell} ${className}`}>{loading ? <><LoaderCircle aria-hidden className="mr-2 size-5 animate-spin" />{children}</> : inner}</button>
}
