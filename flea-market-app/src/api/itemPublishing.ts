import { getApiBaseUrl } from './baseUrl'
import type { ItemDetail } from './catalog'

export type CreateItemRequest = Pick<ItemDetail,
  'title' | 'description' | 'price' | 'item_condition' | 'ship_from_prefecture_code'
  | 'shipping_days_max' | 'shipping_fee_payer' | 'shipping_method'
> & { category_id: number }

export type ItemPublishFailure = {
  code: string
  message: string
  fields: { field: string; message: string }[]
}

export class ItemPublishError extends Error {
  readonly code: string | undefined
  readonly fields: ItemPublishFailure['fields']

  constructor(message: string, failure?: ItemPublishFailure) {
    super(failure?.message ?? message)
    this.code = failure?.code
    this.fields = Array.isArray(failure?.fields) ? failure.fields : []
  }
}

export async function publishItem(
  payload: CreateItemRequest, token: string, signal: AbortSignal, images: readonly File[] = [],
  audio: File | null = null,
): Promise<ItemDetail> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) {
    throw new ItemPublishError('APIのURLが設定されていません。')
  }

  const headers = new Headers({ Authorization: `Bearer ${token}` })
  const itemJson = JSON.stringify(payload)
  let requestBody: string | FormData = itemJson
  if (images.length > 0 || audio) {
    const form = new FormData()
    form.append('item', itemJson)
    for (const image of images) form.append('images', image)
    if (audio) form.append('audio', audio)
    requestBody = form
  } else {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${baseUrl}/items`, {
    method: 'POST',
    headers,
    body: requestBody,
    signal,
  })
  if (!response.ok) {
    const body: { error?: ItemPublishFailure } | null = await response.json().catch(() => null)
    throw new ItemPublishError('出品を保存できませんでした。', body?.error)
  }

  const item: ItemDetail | null = await response.json()
  if (typeof item?.id !== 'string' || !item.id) {
    throw new ItemPublishError('保存結果を確認できませんでした。商品一覧でご確認ください。')
  }
  return item
}
