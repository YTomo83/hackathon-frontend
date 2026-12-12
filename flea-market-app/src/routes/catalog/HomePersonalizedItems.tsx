import { useCallback } from 'react'
import { Link } from 'react-router'
import { getRecommendedCategory } from '../../api/accountItems'
import { getItems, type Category, type ItemPage } from '../../api/catalog'
import { getFollowingItems } from '../../api/follows'
import { Icon } from '../../components/Storefront/Icon'
import { itemListPath, paths } from '../paths'
import { ItemCards } from './ItemCards'
import { useCatalogRequest } from './useCatalogRequest'

type HomeItemPreview = {
  page: ItemPage
  category?: Category
  morePath: string
}

function HomeItemSection({ headingId, title, load, empty, errorMessage, moreLabel }: {
  headingId: string
  title: string
  load: (signal: AbortSignal) => Promise<HomeItemPreview | null>
  empty: string
  errorMessage: string
  moreLabel: string
}) {
  const { state, retry } = useCatalogRequest(load)
  const preview = state.status === 'ready' ? state.data : null
  const category = preview?.category

  return (
    <section aria-labelledby={headingId} aria-busy={state.status === 'loading'}>
      <div className="home-section-heading">
        <h2 id={headingId}>{title}</h2>
        {category && <p className="home-section-note">{category.name}</p>}
      </div>
      {state.status === 'loading' && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
      {state.status === 'failed' && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">{errorMessage}</p>
          <button className="store-button" type="button" onClick={retry}>再試行</button>
        </div>
      )}
      {state.status === 'ready' && (!preview || preview.page.items.length === 0) && (
        <p className="catalog-panel" role="status">{empty}</p>
      )}
      {preview && preview.page.items.length > 0 && (
        <>
          <ItemCards items={preview.page.items} categoryId={category ? String(category.id) : null} />
          {preview.page.next_cursor !== null && (
            <Link className="store-button catalog-more" to={preview.morePath}>
              {moreLabel} <Icon name="arrow" />
            </Link>
          )}
        </>
      )}
    </section>
  )
}

export function HomePersonalizedItems({ firebaseUid, pageSize }: { firebaseUid: string; pageSize: number }) {
  const loadRecommendation = useCallback(async (signal: AbortSignal) => {
    const category = await getRecommendedCategory(firebaseUid, signal)
    if (!category) return null

    signal.throwIfAborted()
    const page = await getItems(String(category.id), null, signal, { limit: pageSize })
    return { category, page, morePath: itemListPath(category.id, true) }
  }, [firebaseUid, pageSize])

  const loadFollowing = useCallback(async (signal: AbortSignal) => {
    const page = await getFollowingItems(firebaseUid, null, signal, pageSize)
    return { page, morePath: paths.following }
  }, [firebaseUid, pageSize])

  return (
    <>
      <HomeItemSection headingId="recommendation-heading" title="あなたへのおすすめ" load={loadRecommendation}
        empty="おすすめの商品はまだありません。" errorMessage="おすすめを取得できませんでした。"
        moreLabel="このカテゴリをもっと見る" />
      <HomeItemSection headingId="following-heading" title="フォロー中のユーザーの商品" load={loadFollowing}
        empty="フォロー中のユーザーの販売中の商品はありません。" errorMessage="フォロー中のユーザーの商品を取得できませんでした。"
        moreLabel="出品をもっと見る" />
    </>
  )
}
