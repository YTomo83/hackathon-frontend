import { fireAuth } from '../firebase'
import { getApiBaseUrl } from './baseUrl'
import type { ItemPage } from './catalog'

export type FollowedUser = {
  id: string
  nickname: string | null
  followed_at: string
}

export class FollowRequestError extends Error {}

async function requestFollow(
  path: string, method: 'GET' | 'PUT' | 'DELETE', firebaseUid: string, signal: AbortSignal, fallback: string,
) {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw new FollowRequestError('APIのURLが設定されていません。')

  const account = fireAuth.currentUser
  const authError = 'ログインを確認できませんでした。もう一度ログインしてください。'
  if (account?.uid !== firebaseUid) throw new FollowRequestError(authError)
  const token = await account.getIdToken().catch(() => null)
  signal.throwIfAborted()
  if (!token || fireAuth.currentUser !== account) throw new FollowRequestError(authError)

  const response = await fetch(`${baseUrl}/users/me${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal,
  })
  if (fireAuth.currentUser !== account || response.status === 401) throw new FollowRequestError(authError)
  if (!response.ok) {
    const body: { error?: { message?: string } } | null = await response.json().catch(() => null)
    throw new FollowRequestError(body?.error?.message ?? fallback)
  }
  return response
}

export async function getFollowStatus(userId: string, firebaseUid: string, signal: AbortSignal): Promise<boolean> {
  const response = await requestFollow(
    `/following/${encodeURIComponent(userId)}`, 'GET', firebaseUid, signal, 'フォロー状態を取得できませんでした。',
  )
  const { following }: { following: boolean } = await response.json()
  return following
}

export async function setFollow(
  userId: string, following: boolean, firebaseUid: string, signal: AbortSignal,
) {
  await requestFollow(
    `/following/${encodeURIComponent(userId)}`, following ? 'PUT' : 'DELETE', firebaseUid, signal,
    following ? 'フォローできませんでした。' : 'フォローを解除できませんでした。',
  )
}

function pageQuery(cursor: string | null, limit = 12) {
  const query = new URLSearchParams({ limit: String(limit) })
  if (cursor !== null) query.set('cursor', cursor)
  return query
}

export async function getFollowingItems(
  firebaseUid: string, cursor: string | null, signal: AbortSignal, limit = 12,
): Promise<ItemPage> {
  const response = await requestFollow(
    `/following-items?${pageQuery(cursor, limit)}`, 'GET', firebaseUid, signal, '新着出品を取得できませんでした。',
  )
  return response.json()
}

export async function getFollowingUsers(firebaseUid: string, cursor: string | null, signal: AbortSignal) {
  const response = await requestFollow(
    `/following?${pageQuery(cursor)}`, 'GET', firebaseUid, signal, 'フォロー先の一覧を取得できませんでした。',
  )
  const { users, next_cursor }: { users: FollowedUser[]; next_cursor: string | null } = await response.json()
  return { items: users, next_cursor }
}
