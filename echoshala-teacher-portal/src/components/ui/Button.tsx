import type { ButtonHTMLAttributes } from 'react'
import { buttonStyles } from './buttonStyles.ts'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }

export function Button({ variant = 'secondary', className = '', type = 'button', ...props }: Props) {
  return <button type={type} className={`${buttonStyles[variant]} ${className}`} {...props} />
}
