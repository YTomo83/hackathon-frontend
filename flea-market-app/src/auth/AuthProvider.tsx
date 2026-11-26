import { useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { putCurrentUser, UserRegistrationError } from '../api/users'
import { fireAuth } from '../firebase'
import { AuthContext, type AuthState } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'restoring' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let registration: AbortController | undefined
    const unsubscribe = onAuthStateChanged(fireAuth, async (firebaseUser) => {
      // ログアウトやアカウントの変更後に、古い登録結果を反映しない。
      registration?.abort()
      if (!firebaseUser) {
        setState({ status: 'signedOut' })
        return
      }

      registration = new AbortController()
      const { signal } = registration
      setState({ status: 'registering' })
      try {
        const token = await firebaseUser.getIdToken()
        if (signal.aborted) return
        const user = await putCurrentUser(token, signal)
        if (!signal.aborted) setState({ status: 'ready', user })
      } catch (error) {
        if (signal.aborted) return
        setState({
          status: 'registrationFailed',
          message: error instanceof UserRegistrationError
            ? error.message
            : '通信またはログインの確認に失敗しました。もう一度お試しください。',
        })
      }
    })

    return () => {
      unsubscribe()
      registration?.abort()
    }
  }, [attempt])

  function retryRegistration() {
    setState({ status: 'registering' })
    setAttempt((previous) => previous + 1)
  }

  return <AuthContext.Provider value={{ state, retryRegistration }}>{children}</AuthContext.Provider>
}
