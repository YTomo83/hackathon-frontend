import { getApiBaseUrl } from './baseUrl'

export type Category = {
  id: number
  code: string
  name: string
}

export type ItemSummary = {
  id: string
  title: string
  category: Category
  price: number
  item_condition: 'new' | 'like_new' | 'good' | 'fair' | 'for_parts'
  shipping_fee_payer: 'seller' | 'buyer'
  status: 'listed' | 'sold'
  created_at: string
  cover_image_url?: string | null
}

export type ItemDetail = ItemSummary & {
  seller_id: string
  seller_nickname?: string | null
  description: string
  ship_from_prefecture_code: number
  shipping_days_max: 2 | 4 | 7
  shipping_method: 'small_packet' | 'parcel' | 'large_item_delivery' | 'other'
  image_urls?: string[]
  audio_url?: string | null
}

export type ItemPage = {
  items: ItemSummary[]
  next_cursor: string | null
}

export type PublicProfile = {
  id: string
  nickname: string | null
  bio: string | null
}

export class CatalogRequestError extends Error {
  readonly status: number | undefined
  readonly invalidFields: readonly string[]

  constructor(message: string, status?: number, invalidFields: readonly string[] = []) {
    super(message)
    this.status = status
    this.invalidFields = invalidFields
  }
}

async function getCatalog<T>(path: string, signal: AbortSignal): Promise<T> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) {
    throw new CatalogRequestError('APIのURLが設定されていません。')
  }

  // 公開APIなので、ログイン状態やFirebase IDトークンを必要としない。
  const response = await fetch(`${baseUrl}${path}`, { signal })
  if (!response.ok) {
    const body: { error?: { fields?: { field?: unknown }[] } } | null = response.status === 422
      ? await response.json().catch(() => null)
      : null
    const fields = body?.error?.fields
    const invalidFields = Array.isArray(fields)
      ? fields.flatMap((issue) => typeof issue?.field === 'string' ? [issue.field] : [])
      : []
    throw new CatalogRequestError('データを取得できませんでした。', response.status, invalidFields)
  }
  return response.json()
}

export async function getCategories(signal: AbortSignal): Promise<Category[]> {
  const response = await getCatalog<{ categories: Category[] }>('/categories', signal)
  return response.categories
}

export function getItems(
  categoryId: string | null, cursor: string | null, signal: AbortSignal,
  { limit, query }: { limit?: number; query?: string } = {},
) {
  const params = new URLSearchParams()
  if (categoryId !== null) params.set('category_id', categoryId)
  if (query) params.set('q', query)
  if (limit !== undefined) params.set('limit', String(limit))
  // 前ページのカーソルを加工せず、同じ検索語とカテゴリで送る。
  if (cursor !== null) params.set('cursor', cursor)
  const search = params.size > 0 ? `?${params}` : ''
  return getCatalog<ItemPage>(`/items${search}`, signal)
}

export function getItem(itemId: string, signal: AbortSignal) {
  return getCatalog<ItemDetail>(`/items/${encodeURIComponent(itemId)}`, signal)
}

export function getPublicProfile(userId: string, signal: AbortSignal) {
  return getCatalog<PublicProfile>(`/users/${encodeURIComponent(userId)}`, signal)
}

export function getPublicListings(userId: string, cursor: string | null, signal: AbortSignal) {
  const search = cursor === null ? '' : `?${new URLSearchParams({ cursor })}`
  return getCatalog<ItemPage>(`/users/${encodeURIComponent(userId)}/listings${search}`, signal)
}

export async function getCoViewedItems(itemId: string, signal: AbortSignal): Promise<ItemSummary[]> {
  const response = await getCatalog<{ items: ItemSummary[] }>(`/items/${encodeURIComponent(itemId)}/co-viewed`, signal)
  return response.items
}
