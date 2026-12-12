import { matchPath } from 'react-router'

export const paths = {
  home: '/',
  item: '/items/:itemId',
  sellerProfile: '/users/:userId',
  favorites: '/favorites',
  login: '/login',
  signup: '/signup',
  sell: '/sell',
  cart: '/cart',
  purchase: '/items/:itemId/purchase',
  purchaseComplete: '/purchases/:purchaseId/complete',
  myPage: '/mypage',
  following: '/mypage/following',
  accountSettings: '/mypage/settings',
  itemQuestion: '/items/:itemId/question',
  conversations: '/mypage/messages',
  conversation: '/mypage/messages/:conversationId',
}

export const myPageLists = [
  { collection: 'history', path: '/mypage/history', label: '閲覧した商品', empty: '閲覧履歴はまだありません。' },
  { collection: 'purchases', path: '/mypage/purchases', label: '購入した商品', empty: '購入した商品はまだありません。' },
  { collection: 'listings', path: '/mypage/listings', label: '出品した商品', empty: '出品した商品はまだありません。' },
] as const

export type MyPageSection = (typeof myPageLists)[number]

export function itemListPath(categoryId: string | number | null, jumpToItems = false, query = '') {
  const params = new URLSearchParams()
  if (categoryId !== null) params.set('category_id', String(categoryId))
  if (query) params.set('q', query)
  const search = params.size > 0 ? `?${params}` : ''
  return `${paths.home}${search}${jumpToItems ? '#items' : ''}`
}

export function searchItemsPath(query: string, categoryId: number | null = null) {
  return itemListPath(categoryId, true, query)
}

export function authPath(mode: 'login' | 'signup', next?: string | null) {
  const path = paths[mode]
  return next ? `${path}?${new URLSearchParams({ next })}` : path
}

export function returnTo(next: string | null): string {
  if (!next?.startsWith('/') || next.startsWith('//') || next.includes('\\')) return paths.home

  const destination = new URL(next, window.location.origin)
  const returnPaths = [
    paths.home, paths.item, paths.sellerProfile, paths.sell, paths.cart, paths.purchase, paths.purchaseComplete,
    paths.myPage, paths.following, paths.accountSettings, paths.itemQuestion, paths.conversations, paths.conversation,
    ...myPageLists.map(({ path }) => path),
  ]
  if (destination.origin !== window.location.origin || !returnPaths.some((path) => matchPath(path, destination.pathname))) {
    return paths.home
  }

  return destination.pathname + destination.search + destination.hash
}
