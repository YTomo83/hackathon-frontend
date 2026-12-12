import { useCallback } from 'react'
import { getCoViewedItems, getItems } from '../../api/catalog'
import { ItemCards } from './ItemCards'
import { useCatalogRequest } from './useCatalogRequest'

function CoViewedItems({ itemId, categoryId }: { itemId: string; categoryId: string | null }) {
  const load = useCallback((signal: AbortSignal) => getCoViewedItems(itemId, signal), [itemId])
  const { state } = useCatalogRequest(load)

  if (state.status !== 'ready' || state.data.length === 0) return null

  return (
    <section className="detail-related" aria-labelledby="co-viewed-heading">
      <h2 id="co-viewed-heading">一緒に見られる機材</h2>
      <ItemCards items={state.data} categoryId={categoryId} />
    </section>
  )
}

function RelatedItems({ itemId, categoryId }: { itemId: string; categoryId: number }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const page = await getItems(String(categoryId), null, signal, { limit: 5 })
    return page.items.filter((item) => item.id !== itemId).slice(0, 4)
  }, [itemId, categoryId])
  const { state, retry } = useCatalogRequest(load)

  return (
    <section className="detail-related" aria-labelledby="related-heading">
      <h2 id="related-heading">こちらの機材もチェック</h2>
      <p>同じカテゴリーの機材を探す。</p>
      {state.status === 'loading' && <p className="catalog-panel" role="status">関連商品を読み込み中…</p>}
      {state.status === 'ready' && (state.data.length > 0
        ? <ItemCards items={state.data} categoryId={String(categoryId)} />
        : <p className="catalog-panel">関連商品はまだありません。</p>)}
      {state.status === 'failed' && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">関連商品を取得できませんでした。</p>
          <button className="store-button" type="button" onClick={retry}>再試行</button>
        </div>
      )}
    </section>
  )
}

export function ItemRecommendations({ itemId, categoryId, originCategoryId }: {
  itemId: string
  categoryId: number
  originCategoryId: string | null
}) {
  return (
    <>
      <CoViewedItems itemId={itemId} categoryId={originCategoryId} />
      <RelatedItems itemId={itemId} categoryId={categoryId} />
    </>
  )
}
