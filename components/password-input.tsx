'use client'

import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'>

export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return <span className="password-visibility-wrap">
    <input {...props} type={visible ? 'text' : 'password'} className={['password-visibility-input', className].filter(Boolean).join(' ')}/>
    <button
      type="button"
      className="password-visibility-toggle"
      aria-label={visible ? 'Hide password' : 'Show password'}
      aria-pressed={visible}
      onClick={() => setVisible(current => !current)}
    >
      {visible ? <EyeOff size={16} aria-hidden="true"/> : <Eye size={16} aria-hidden="true"/>}
    </button>
  </span>
}
