import type { ItemDetail, ItemSummary } from '../../api/catalog'

export const yen = new Intl.NumberFormat('en-JP', { style: 'currency', currency: 'JPY' })

export const featuredBrands = ['Fender', 'Roland', 'YAMAHA', 'Ibanez', 'Boss', 'Gibson']
const knownBrands = [...featuredBrands, 'Teenage Engineering', 'Focusrite', 'KORG']

export function itemName(title: string) {
  const name = title.trim()
  const lower = name.toLowerCase()
  const brand = knownBrands.find((candidate) => lower.startsWith(candidate.toLowerCase() + ' '))
  return { brand, name: brand ? name.slice(brand.length).trimStart() : name }
}

export function shippingLabel(item: ItemSummary) {
  return item.shipping_fee_payer === 'seller' ? '送料込み' : '別途送料'
}

export const itemCondition: Record<ItemSummary['item_condition'], string> = {
  new: '新品・未使用',
  like_new: '未使用に近い',
  good: '目立った傷や汚れなし',
  fair: '傷や汚れあり',
  for_parts: 'ジャンク・部品取り',
}

export const shippingMethod: Record<ItemDetail['shipping_method'], string> = {
  small_packet: '小型荷物向け',
  parcel: '宅配便',
  large_item_delivery: '大型荷物向け',
  other: 'その他',
}

// 発送元コードは北海道の1から沖縄県の47までの順序で対応する。
export const prefectures = [
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
  '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
  '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県',
  '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
  '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県',
  '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
]

export function prefectureName(code: number) {
  return prefectures[code - 1] ?? '不明'
}
