import { createPath, matchPath, parsePath, useLocation, type Location } from 'react-router'
import { myPageLists, paths } from './paths'

const originLabels = [
  { path: paths.item, label: '商品詳細' },
  { path: paths.sellerProfile, label: '出品者プロフィール' },
  { path: paths.favorites, label: 'お気に入り' },
  { path: paths.cart, label: 'カート' },
  { path: paths.purchase, label: '購入確認' },
  { path: paths.purchaseComplete, label: '購入完了' },
  { path: paths.conversation, label: 'メッセージ' },
  ...myPageLists,
]

// 通常の Link で履歴を追加するときにだけ渡す。
export function useBackOriginState() {
  return { backFrom: createPath(useLocation()) }
}

export function getBackOrigin(location: Location) {
  const to: unknown = location.state?.backFrom
  if (typeof to !== 'string' || to === createPath(location)) return null

  const { pathname, search } = parsePath(to)
  if (!pathname?.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\')) return null

  const query = new URLSearchParams(search)
  if (matchPath(paths.home, pathname)) return { to, label: query.get('q')?.trim() ? '検索結果' : '商品一覧' }
  if (matchPath(paths.following, pathname)) {
    return { to, label: query.get('view') === 'users' ? 'フォロー中のユーザー一覧' : 'フォロー中の新着出品' }
  }

  const origin = originLabels.find(({ path }) => matchPath(path, pathname))
  return origin ? { to, label: origin.label } : null
}
