import type { Category, ItemDetail } from '../../api/catalog'
import type { CreateItemRequest, ItemPublishError } from '../../api/itemPublishing'
import { itemCondition, prefectures, shippingMethod } from '../catalog/itemDisplay'

export const fieldLabels = {
  title: '商品名',
  category_id: 'カテゴリ',
  item_condition: '商品の状態',
  description: '商品の説明',
  shipping_fee_payer: '配送料の負担',
  shipping_method: '配送方法',
  ship_from_prefecture_code: '発送元の都道府県',
  shipping_days_max: '発送までの日数',
  price: '販売価格',
}

export type SellField = keyof typeof fieldLabels
export type SellSelectField = Exclude<SellField, 'title' | 'description' | 'price'>
export type SellDraft = Record<SellField, string>
export type SellErrors = Partial<Record<SellField, string>>
export type SelectOptions = ReadonlyArray<readonly [value: string, label: string]>

export const emptyDraft: SellDraft = {
  title: '',
  category_id: '',
  item_condition: '',
  description: '',
  shipping_fee_payer: '',
  shipping_method: '',
  ship_from_prefecture_code: '',
  shipping_days_max: '',
  price: '',
}

const feePayer: Record<ItemDetail['shipping_fee_payer'], string> = {
  seller: '送料込み（出品者負担）',
  buyer: '送料別（購入者負担）',
}

const shippingDays: Record<ItemDetail['shipping_days_max'], string> = {
  2: '2日以内',
  4: '4日以内',
  7: '7日以内',
}

export const selectOptions = {
  item_condition: Object.entries(itemCondition),
  shipping_fee_payer: Object.entries(feePayer),
  shipping_method: Object.entries(shippingMethod),
  ship_from_prefecture_code: prefectures.map((name, index) => [String(index + 1), name] as const),
  shipping_days_max: Object.entries(shippingDays),
} satisfies Record<Exclude<SellSelectField, 'category_id'>, SelectOptions>

export const maxTitleLength = 120
export const maxDescriptionLength = 4000
export const maxPrice = 2 ** 32 - 1

export function readPrice(value: string) {
  const digits = value.trim().replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10))
  if (!/^[0-9]+$/.test(digits)) return undefined

  const price = Number(digits)
  return price >= 1 && price <= maxPrice ? price : undefined
}

export function validateDraft(draft: SellDraft, categories: Category[]): SellErrors {
  const errors: SellErrors = {}

  for (const name of Object.keys(fieldLabels) as SellField[]) {
    if (!draft[name].trim()) errors[name] = `${fieldLabels[name]}を入力してください。`
  }

  if (!categories.some((category) => String(category.id) === draft.category_id)) {
    errors.category_id = 'カテゴリを選択してください。'
  }
  for (const name of Object.keys(selectOptions) as (keyof typeof selectOptions)[]) {
    if (!selectOptions[name].some(([value]) => value === draft[name])) {
      errors[name] = `${fieldLabels[name]}を選択してください。`
    }
  }

  if (Array.from(draft.title.trim()).length > maxTitleLength) {
    errors.title = `商品名は${maxTitleLength}文字以内で入力してください。`
  }
  if (Array.from(draft.description.trim()).length > maxDescriptionLength) {
    errors.description = `商品の説明は${maxDescriptionLength.toLocaleString('ja-JP')}文字以内で入力してください。`
  }
  if (draft.price.trim() && readPrice(draft.price) === undefined) {
    errors.price = `1〜${maxPrice.toLocaleString('ja-JP')}円の整数で入力してください。`
  }

  return errors
}

export function getPublishInputErrors(error: ItemPublishError) {
  if (error.code !== 'VALIDATION_ERROR' && error.code !== 'PAYLOAD_TOO_LARGE') return null

  const fields: SellErrors = {}
  const audioMessage = error.fields.find((issue) => issue?.field === 'audio' && typeof issue.message === 'string')?.message
  const imageMessage = error.code === 'PAYLOAD_TOO_LARGE' && !audioMessage
    ? error.message : error.fields.find((issue) => issue?.field === 'images' && typeof issue.message === 'string')?.message

  for (const issue of error.fields) {
    if (typeof issue?.field === 'string' && typeof issue.message === 'string' && Object.hasOwn(fieldLabels, issue.field)) {
      fields[issue.field as SellField] = issue.message
    }
  }

  return audioMessage || imageMessage || Object.keys(fields).length > 0
    ? { fields, audioMessage, imageMessage } : null
}

export function toCreateItemRequest(draft: SellDraft, price: number): CreateItemRequest {
  // 確認画面へ進むときに検証済みの選択値を、APIで使う型に変換する。
  return {
    title: draft.title.trim(),
    category_id: Number(draft.category_id),
    description: draft.description.trim(),
    price,
    item_condition: draft.item_condition as CreateItemRequest['item_condition'],
    ship_from_prefecture_code: Number(draft.ship_from_prefecture_code),
    shipping_days_max: Number(draft.shipping_days_max) as CreateItemRequest['shipping_days_max'],
    shipping_fee_payer: draft.shipping_fee_payer as CreateItemRequest['shipping_fee_payer'],
    shipping_method: draft.shipping_method as CreateItemRequest['shipping_method'],
  }
}
