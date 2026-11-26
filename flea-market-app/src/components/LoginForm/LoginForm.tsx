
import { useState } from 'react'
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { fireAuth } from '../../firebase'

export function LoginForm() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function signInWithGoogle() {
    setPending(true)
    setError('')
    try {
      await signInWithPopup(fireAuth, new GoogleAuthProvider())
    } catch {
      setError('Googleログインを完了できませんでした。もう一度お試しください。')
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      <button type="button" onClick={signInWithGoogle} disabled={pending}>
        {pending ? 'Googleログイン中…' : 'Googleでログイン'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
