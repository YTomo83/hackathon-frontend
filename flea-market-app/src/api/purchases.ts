import type { ItemSummary } from './catalog'
import { fetchAuthenticated } from './fetchAuthenticated'

export type Purchase = {
  id: string
  item_id: string
  item_title: string
  price_at_purchase: number
  purchased_at: string
  shipping_fee_payer: ItemSummary['shipping_fee_payer']
  cover_image_url?: string | null
}

export class PurchaseRequestError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

async function requestPurchase(
  path: string, method: 'GET' | 'POST', firebaseUid: string, signal: AbortSignal,
): Promise<Purchase> {
  const response = await fetchAuthenticated(path, {
    method,
    firebaseUid,
    createError: (message, status) => new PurchaseRequestError(message, status),
    cache: 'no-store',
    signal,
  })
  if (!response.ok) {
    const body: { error?: { message?: string } } | null = await response.json().catch(() => null)
    throw new PurchaseRequestError(body?.error?.message ?? '購入情報を確認できませんでした。', response.status)
  }
  return response.json()
}

export function confirmPurchase(itemId: string, firebaseUid: string, signal: AbortSignal) {
  return requestPurchase(`/items/${encodeURIComponent(itemId)}/purchase`, 'POST', firebaseUid, signal)
}

export function getPurchase(purchaseId: string, firebaseUid: string, signal: AbortSignal) {
  return requestPurchase(`/purchases/${encodeURIComponent(purchaseId)}`, 'GET', firebaseUid, signal)
}
