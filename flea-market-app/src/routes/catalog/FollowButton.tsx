import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { FollowRequestError, getFollowStatus, setFollow } from '../../api/follows'
import { useAuth } from '../../auth/authContext'
import { paths } from '../paths'
import { useCatalogRequest } from './useCatalogRequest'

function SignedInFollowButton({ userId, firebaseUid }: { userId: string; firebaseUid: string }) {
  const load = useCallback((signal: AbortSignal) => getFollowStatus(userId, firebaseUid, signal), [userId, firebaseUid])
  const { state, retry } = useCatalogRequest(load)
  const submission = useRef<AbortController | null>(null)
  const [updatedFollowing, setUpdatedFollowing] = useState<boolean | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => submission.current?.abort(), [])

  async function update(following: boolean) {
    if (submission.current) return
    const controller = new AbortController()
    const { signal } = controller
    submission.current = controller
    setPending(true)
    setError('')
    try {
      await setFollow(userId, following, firebaseUid, signal)
      if (!signal.aborted) setUpdatedFollowing(following)
    } catch (cause) {
      if (!signal.aborted) {
        setError(cause instanceof FollowRequestError ? cause.message : 'フォロー状態を更新できませんでした。')
      }
    } finally {
      submission.current = null
      if (!signal.aborted) setPending(false)
    }
  }

  if (state.status === 'loading') return <p role="status">フォロー状態を確認中…</p>
  if (state.status === 'failed') {
    const message = state.error instanceof FollowRequestError ? state.error.message : 'フォロー状態を取得できませんでした。'
    return (
      <>
        <p role="alert">{message}</p>
        <button className="store-button" type="button" onClick={retry}>再試行</button>
      </>
    )
  }

  const following = updatedFollowing ?? state.data
  return (
    <>
      <button className={`store-button${following ? '' : ' store-button--accent'}`} type="button"
        aria-label="フォロー" aria-pressed={following} aria-busy={pending} disabled={pending}
        onClick={() => void update(!following)}>
        {pending ? '更新中…' : following ? 'フォロー中' : 'フォロー'}
      </button>
      {error && <p role="alert">{error} もう一度お試しください。</p>}
    </>
  )
}

export function FollowButton({ userId }: { userId: string }) {
  const { state } = useAuth()
  const { pathname, search, hash } = useLocation()

  if (state.status === 'signedOut') {
    const query = new URLSearchParams({ next: pathname + search + hash })
    return (
      <div className="follow-control">
        <Link className="store-button store-button--accent" to={`${paths.login}?${query}`}>フォロー</Link>
      </div>
    )
  }
  if (state.status !== 'ready' || state.user.id === userId) return null

  return (
    <div className="follow-control">
      <SignedInFollowButton key={`${state.firebaseUid}:${userId}`} userId={userId} firebaseUid={state.firebaseUid} />
    </div>
  )
}
