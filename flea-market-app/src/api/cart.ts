import type { ItemSummary } from './catalog'
import { fetchAuthenticated } from './fetchAuthenticated'

type CartEntry = {
  item: ItemSummary
  added_at: string
}

export class CartRequestError extends Error {}

const errorMessages = {
  GET: 'カートを読み込めませんでした。',
  PUT: 'カートに追加できませんでした。',
  DELETE: '商品をカートから削除できませんでした。',
}

async function requestCart(path: string, method: keyof typeof errorMessages, firebaseUid: string, signal: AbortSignal) {
  const response = await fetchAuthenticated(path, {
    method,
    firebaseUid,
    createError: (message) => new CartRequestError(message),
    cache: 'no-store',
    signal,
  })
  if (!response.ok) {
    const body: { error?: { message?: string } } | null = await response.json().catch(() => null)
    throw new CartRequestError(body?.error?.message ?? errorMessages[method])
  }
  return response
}

export async function getCart(firebaseUid: string, signal: AbortSignal): Promise<CartEntry[]> {
  const response = await requestCart('/cart', 'GET', firebaseUid, signal)
  const { items }: { items: CartEntry[] } = await response.json()
  return items
}

export async function addCartItem(itemId: string, firebaseUid: string, signal: AbortSignal) {
  await requestCart(`/cart/items/${encodeURIComponent(itemId)}`, 'PUT', firebaseUid, signal)
}

export async function removeCartItem(itemId: string, firebaseUid: string, signal: AbortSignal) {
  await requestCart(`/cart/items/${encodeURIComponent(itemId)}`, 'DELETE', firebaseUid, signal)
}
