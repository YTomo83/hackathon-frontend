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
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw new PurchaseRequestError('APIのURLが設定されていません。')

  const account = fireAuth.currentUser
  const authError = 'ログインを確認できませんでした。もう一度ログインしてください。'
  if (account?.uid !== firebaseUid) throw new PurchaseRequestError(authError, 401)
  const token = await account.getIdToken().catch(() => null)
  signal.throwIfAborted()
  if (!token || fireAuth.currentUser !== account) throw new PurchaseRequestError(authError, 401)

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal,
  })
  if (fireAuth.currentUser !== account || response.status === 401) throw new PurchaseRequestError(authError, 401)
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
