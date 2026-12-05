import { fireAuth } from '../firebase'
import { getApiBaseUrl } from './baseUrl'
import type { Category, ItemPage } from './catalog'

export type ItemCollection = 'history' | 'purchases' | 'listings'

export class AccountItemsError extends Error {}

async function requestAccountItems(
  path: string, method: 'GET' | 'POST', firebaseUid: string, signal?: AbortSignal,
) {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw new AccountItemsError('APIのURLが設定されていません。')

  const account = fireAuth.currentUser
  const authError = 'ログインを確認できませんでした。もう一度ログインしてください。'
  if (account?.uid !== firebaseUid) throw new AccountItemsError(authError)
  const token = await account.getIdToken().catch(() => null)
  signal?.throwIfAborted()
  if (!token || fireAuth.currentUser !== account) throw new AccountItemsError(authError)

  const response = await fetch(`${baseUrl}/users/me${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal,
  })
  if (fireAuth.currentUser !== account || response.status === 401) throw new AccountItemsError(authError)
  if (!response.ok) {
    const body: { error?: { message?: string } } | null = await response.json().catch(() => null)
    const fallback = method === 'GET' ? '商品一覧を取得できませんでした。' : '閲覧履歴を保存できませんでした。'
    throw new AccountItemsError(body?.error?.message ?? fallback)
  }
  return response
}

export async function getAccountItems(
  collection: ItemCollection, firebaseUid: string, cursor: string | null, signal: AbortSignal,
): Promise<ItemPage> {
  const query = new URLSearchParams({ limit: '12' })
  if (cursor !== null) query.set('cursor', cursor)
  const response = await requestAccountItems(`/items/${collection}?${query}`, 'GET', firebaseUid, signal)
  return response.json()
}

export async function getRecommendedCategory(firebaseUid: string, signal: AbortSignal): Promise<Category | null> {
  const response = await requestAccountItems('/recommendations', 'GET', firebaseUid, signal)
  const { category }: { category: Category | null } = await response.json()
  return category
}

export async function recordItemView(itemId: string, firebaseUid: string) {
  await requestAccountItems(`/item-views/${encodeURIComponent(itemId)}`, 'POST', firebaseUid)
}
