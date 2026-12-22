import type { ButtonHTMLAttributes } from 'react'
import { buttonStyles } from './buttonStyles.ts'
export function Button({ variant = 'secondary', className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return <button type={type} className={`${buttonStyles[variant]} ${className}`} {...props} />
}
