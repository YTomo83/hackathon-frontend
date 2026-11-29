import { useEffect, useRef, useState, type ReactNode } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { patchCurrentUser, ProfileUpdateError, putCurrentUser, UserRegistrationError, type ProfileChanges } from '../api/users'
import { fireAuth } from '../firebase'
import { AuthContext, type AuthState } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'restoring' })
  const [attempt, setAttempt] = useState(0)
  const [savingProfile, setSavingProfile] = useState(false)
  const profileRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    let registration: AbortController | undefined
    const unsubscribe = onAuthStateChanged(fireAuth, async (firebaseUser) => {
      // ログアウトやアカウントの変更後に、古い登録結果を反映しない。
      registration?.abort()
      if (profileRequest.current) {
        profileRequest.current.abort()
        profileRequest.current = null
        setSavingProfile(false)
      }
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
        if (!signal.aborted) setState({ status: 'ready', user, firebaseUid: firebaseUser.uid })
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
      profileRequest.current?.abort()
    }
  }, [attempt])

  function retryRegistration() {
    setState({ status: 'registering' })
    setAttempt((previous) => previous + 1)
  }

  async function saveProfile(changes: ProfileChanges) {
    const account = fireAuth.currentUser
    const unauthenticated = 'ログインを確認できませんでした。もう一度ログインしてください。'
    if (!account || state.status !== 'ready' || state.firebaseUid !== account.uid) {
      throw new ProfileUpdateError(unauthenticated)
    }
    if (profileRequest.current) throw new ProfileUpdateError('プロフィールを保存中です。')

    const controller = new AbortController()
    const { signal } = controller
    profileRequest.current = controller
    setSavingProfile(true)

    try {
      const token = await account.getIdToken().catch(() => { throw new ProfileUpdateError(unauthenticated) })
      signal.throwIfAborted()
      if (fireAuth.currentUser !== account) throw new ProfileUpdateError(unauthenticated)

      const user = await patchCurrentUser(token, changes, signal)
      signal.throwIfAborted()
      if (fireAuth.currentUser !== account || user.id !== state.user.id) throw new ProfileUpdateError(unauthenticated)

      setState((previous) => previous.status === 'ready' && previous.firebaseUid === account.uid
        ? { ...previous, user }
        : previous)
    } finally {
      if (profileRequest.current === controller) {
        profileRequest.current = null
        setSavingProfile(false)
      }
    }
  }

  return <AuthContext.Provider value={{ state, retryRegistration, saveProfile, savingProfile }}>{children}</AuthContext.Provider>
}
