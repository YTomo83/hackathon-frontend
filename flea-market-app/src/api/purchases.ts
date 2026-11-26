import type { ItemSummary } from './catalog'
import { getApiBaseUrl } from './baseUrl'
import { fireAuth } from '../firebase'

export type Purchase = {
  id: string
  item_id: string
  item_title: string
  price_at_purchase: number
  purchased_at: string
  shipping_fee_payer: ItemSummary['shipping_fee_payer']
}

export class PurchaseRequestError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

async function requestPurchase(path: string, method: 'GET' | 'POST', signal: AbortSignal): Promise<Purchase> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw new PurchaseRequestError('APIのURLが設定されていません。')

  const token = await fireAuth.currentUser?.getIdToken().catch(() => null)
  signal.throwIfAborted()
  if (!token) throw new PurchaseRequestError('ログインを確認できませんでした。もう一度ログインしてください。', 401)

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (!response.ok) {
    const body: { error?: { message?: string } } | null = await response.json().catch(() => null)
    const message = response.status === 401
      ? 'ログインを確認できませんでした。もう一度ログインしてください。'
      : body?.error?.message ?? '購入情報を確認できませんでした。'
    throw new PurchaseRequestError(message, response.status)
  }
  return response.json()
}

export function confirmPurchase(itemId: string, signal: AbortSignal) {
  return requestPurchase(`/items/${encodeURIComponent(itemId)}/purchase`, 'POST', signal)
}

export function getPurchase(purchaseId: string, signal: AbortSignal) {
  return requestPurchase(`/purchases/${encodeURIComponent(purchaseId)}`, 'GET', signal)
}
