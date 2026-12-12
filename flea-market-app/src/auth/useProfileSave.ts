import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { patchCurrentUser, ProfileUpdateError, type ProfileChanges } from '../api/users'
import { fireAuth } from '../firebase'
import type { AuthState } from './authContext'

export function useProfileSave(state: AuthState, setState: Dispatch<SetStateAction<AuthState>>) {
  const [savingProfile, setSavingProfile] = useState(false)
  const profileRequest = useRef<AbortController | null>(null)

  useEffect(() => () => profileRequest.current?.abort(), [])

  const cancelProfileSave = useCallback(() => {
    if (!profileRequest.current) return
    profileRequest.current.abort()
    profileRequest.current = null
    setSavingProfile(false)
  }, [])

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

  return { saveProfile, savingProfile, cancelProfileSave }
}
