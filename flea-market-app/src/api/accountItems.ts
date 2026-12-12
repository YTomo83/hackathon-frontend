import type { Category, ItemPage } from './catalog'
import { fetchAuthenticated } from './fetchAuthenticated'

export type ItemCollection = 'history' | 'purchases' | 'listings'

export class AccountItemsError extends Error {}

async function requestAccountItems(
  path: string, method: 'GET' | 'POST', firebaseUid: string, signal?: AbortSignal,
) {
  const response = await fetchAuthenticated(`/users/me${path}`, {
    method,
    firebaseUid,
    createError: (message) => new AccountItemsError(message),
    cache: 'no-store',
    signal,
  })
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
