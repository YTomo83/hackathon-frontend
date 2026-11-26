import { matchPath } from 'react-router'

export const paths = {
  home: '/',
  item: '/items/:itemId',
  favorites: '/favorites',
  login: '/login',
  sell: '/sell',
  purchase: '/items/:itemId/purchase',
  purchaseComplete: '/purchases/:purchaseId/complete',
}

export function itemListPath(categoryId: string | number | null, jumpToItems = false) {
  const category = categoryId === null ? '' : `?${new URLSearchParams({ category_id: String(categoryId) })}`
  return `${paths.home}${category}${jumpToItems ? '#items' : ''}`
}

export function searchItemsPath(query: string) {
  return query ? `${paths.home}?${new URLSearchParams({ q: query })}#items` : itemListPath(null, true)
}

export function returnTo(next: string | null): string {
  if (!next?.startsWith('/') || next.startsWith('//') || next.includes('\\')) return paths.home

  const destination = new URL(next, window.location.origin)
  const returnPaths = [paths.home, paths.item, paths.sell, paths.purchase, paths.purchaseComplete]
  if (destination.origin !== window.location.origin || !returnPaths.some((path) => matchPath(path, destination.pathname))) {
    return paths.home
  }

  return destination.pathname + destination.search + destination.hash
}
