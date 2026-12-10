
import { useState, type FormEvent } from 'react'
import { FirebaseError } from 'firebase/app'
import { GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup, type UserCredential } from 'firebase/auth'
import { fireAuth } from '../../firebase'

type SignInMethod = 'email' | 'google'

function signInErrorMessage(error: unknown, method: SignInMethod) {
  const code = error instanceof FirebaseError ? error.code : ''
  switch (code) {
    case 'auth/network-request-failed':
      return '通信に失敗しました。接続を確認して、もう一度お試しください。'
    case 'auth/too-many-requests':
      return 'ログインの試行回数が上限に達しました。しばらく待ってからお試しください。'
    case 'auth/invalid-credential':
    case 'auth/invalid-email':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/user-disabled':
      if (method === 'email') return 'メールアドレスまたはパスワードを確認してください。'
  }

  return method === 'google'
    ? 'Googleログインを完了できませんでした。もう一度お試しください。'
    : 'ログインを完了できませんでした。もう一度お試しください。'
}

export function LoginForm() {
  const [pending, setPending] = useState<SignInMethod | null>(null)
  const [error, setError] = useState('')

  async function signIn(method: SignInMethod, authenticate: () => Promise<UserCredential>) {
    if (pending) return
    setPending(method)
    setError('')
    try {
      await authenticate()
    } catch (error) {
      setError(signInErrorMessage(error, method))
    } finally {
      setPending(null)
    }
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email')).trim()
    const password = String(fields.get('password'))
    void signIn('email', () => signInWithEmailAndPassword(fireAuth, email, password))
  }

  return (
    <div className="auth-form">
      <form onSubmit={submitEmail}>
        <label>
          メールアドレス
          <input type="email" name="email" autoComplete="username" required disabled={pending !== null} />
        </label>
        <label>
          パスワード
          <input type="password" name="password" autoComplete="current-password" required disabled={pending !== null} />
        </label>
        <button className="store-button store-button--accent" type="submit" disabled={pending !== null}>
          {pending === 'email' ? 'ログイン中…' : 'メールアドレスでログイン'}
        </button>
      </form>
      <button
        className="store-button"
        type="button"
        onClick={() => void signIn('google', () => signInWithPopup(fireAuth, new GoogleAuthProvider()))}
        disabled={pending !== null}
      >
        {pending === 'google' ? 'Googleログイン中…' : 'Googleでログイン'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
