import { useState, type FormEvent } from 'react'
import { FirebaseError } from 'firebase/app'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { fireAuth } from '../../firebase'

function signupErrorMessage(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : ''
  switch (code) {
    case 'auth/email-already-in-use':
      return 'このメールアドレスで登録できませんでした。アカウントをお持ちの場合はログインしてください。'
    case 'auth/invalid-email':
      return 'メールアドレスの形式を確認してください。'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'パスワードが登録条件を満たしていません。より長いパスワードや英数字・記号の組み合わせをお試しください。'
    case 'auth/network-request-failed':
      return '通信に失敗しました。接続を確認して、もう一度お試しください。'
    case 'auth/too-many-requests':
      return 'しばらく待ってから、もう一度お試しください。'
    default:
      return 'アカウントを作成できませんでした。もう一度お試しください。'
  }
}

export function SignupForm() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submitSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email')).trim()
    const password = String(fields.get('password'))

    setPending(true)
    setError('')
    try {
      await createUserWithEmailAndPassword(fireAuth, email, password)
    } catch (error) {
      setError(signupErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-form">
      <form onSubmit={submitSignup}>
        <label>
          メールアドレス
          <input type="email" name="email" autoComplete="username" required disabled={pending} />
        </label>
        <label>
          パスワード（6文字以上）
          <input type="password" name="password" autoComplete="new-password" minLength={6} required disabled={pending} />
        </label>
        <button className="store-button store-button--accent" type="submit" disabled={pending}>
          {pending ? '作成中…' : 'アカウントを作成'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
