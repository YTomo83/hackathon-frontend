import { useCallback } from 'react'
import { CatalogRequestError, getItem } from '../../api/catalog'
import { BackLink } from '../../components/Storefront/BackLink'
import { useFavorites } from '../../components/Storefront/favoritesContext'
import { itemListPath } from '../paths'
import { ItemCards } from './ItemCards'
import { useCatalogRequest } from './useCatalogRequest'

export function FavoritesPage() {
  const { ids } = useFavorites()
  const load = useCallback(async (signal: AbortSignal) => {
    const items = await Promise.all(ids.map(async (id) => {
      try {
        return await getItem(id, signal)
      } catch (error) {
        if (error instanceof CatalogRequestError && (error.status === 404 || error.status === 422)) return null
        throw error
      }
    }))
    return items.filter((item) => item !== null)
  }, [ids])
  const { state, retry } = useCatalogRequest(load)
  const items = state.status === 'ready' ? state.data.filter((item) => ids.includes(item.id)) : []

  return (
    <main className="store-shell favorites-page">
      <BackLink to={itemListPath(null, true)}>商品一覧に戻る</BackLink>
      <h1>お気に入り</h1>
      {ids.length > 0 && state.status === 'loading' && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
      {ids.length > 0 && state.status === 'failed' && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">お気に入りを取得できませんでした。</p>
          <button className="store-button" type="button" onClick={retry}>再試行</button>
        </div>
      )}
      {items.length > 0 && <ItemCards items={items} />}
      {(ids.length === 0 || (state.status === 'ready' && items.length === 0)) && (
        <div className="catalog-panel catalog-feedback">
          <p>お気に入りの商品はまだありません。</p>
        </div>
      )}
    </main>
  )
}
