import { matchPath } from 'react-router'

export const paths = {
  home: '/',
  login: '/login',
  sell: '/sell',
  purchase: '/items/:itemId/purchase',
  purchaseComplete: '/purchases/:purchaseId/complete',
}

export function returnTo(next: string | null): string {
  if (!next?.startsWith('/') || next.startsWith('//') || next.includes('\\')) return paths.home

  const destination = new URL(next, window.location.origin)
  const returnPaths = [paths.home, paths.sell, paths.purchase, paths.purchaseComplete]
  if (destination.origin !== window.location.origin || !returnPaths.some((path) => matchPath(path, destination.pathname))) {
    return paths.home
  }

  return destination.pathname + destination.search + destination.hash
}
