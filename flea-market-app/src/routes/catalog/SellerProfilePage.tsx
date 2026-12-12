import { useCallback } from 'react'
import { useParams } from 'react-router'
import { CatalogRequestError, getPublicListings, getPublicProfile } from '../../api/catalog'
import { BackLink } from '../../components/Storefront/BackLink'
import { itemListPath } from '../paths'
import { usePaginatedItems } from '../usePaginatedItems'
import { FollowButton } from './FollowButton'
import { ItemCards } from './ItemCards'
import { useCatalogRequest } from './useCatalogRequest'
import './catalog.css'

function SellerListings({ userId }: { userId: string }) {
  const load = useCallback((cursor: string | null, signal: AbortSignal) => (
    getPublicListings(userId, cursor, signal)
  ), [userId])
  const { items, hasMore, loading, failure, loadMore, retry } = usePaginatedItems(load)
  return (
    <section className="seller-listings" aria-labelledby="seller-listings-heading" aria-busy={loading}>
      <h2 id="seller-listings-heading">出品した商品</h2>
      {items.length > 0 && <ItemCards items={items} showListingStatus />}
      {loading && items.length === 0 && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
      {!loading && !failure && items.length === 0 && <p className="catalog-panel">出品した商品はまだありません。</p>}
      {failure && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">出品一覧を取得できませんでした。</p>
          <button className="store-button" type="button" onClick={retry}>再試行</button>
        </div>
      )}
      {hasMore && !failure && (
        <button className="store-button catalog-more" type="button" disabled={loading} onClick={loadMore}>
          {loading ? '読み込み中…' : 'もっと見る'}
        </button>
      )}
    </section>
  )
}

function ProfileNotFound() {
  return (
    <div className="catalog-panel catalog-feedback">
      <h1>ユーザーが見つかりません</h1>
    </div>
  )
}

function SellerProfile({ userId }: { userId: string }) {
  const load = useCallback((signal: AbortSignal) => getPublicProfile(userId, signal), [userId])
  const { state, retry } = useCatalogRequest(load)

  if (state.status === 'loading') return <p className="catalog-panel" role="status">プロフィールを読み込み中…</p>
  if (state.status === 'failed') {
    if (state.error instanceof CatalogRequestError && (state.error.status === 404 || state.error.status === 422)) {
      return <ProfileNotFound />
    }
    return (
      <div className="catalog-panel catalog-feedback">
        <p role="alert">プロフィールを取得できませんでした。</p>
        <button className="store-button" type="button" onClick={retry}>再試行</button>
      </div>
    )
  }

  return (
    <>
      <header className="seller-profile">
        <h1>{state.data.nickname ?? '出品ユーザー'}</h1>
        {state.data.bio && <p>{state.data.bio}</p>}
        <FollowButton userId={state.data.id} />
      </header>
      <SellerListings userId={state.data.id} />
    </>
  )
}

export function SellerProfilePage() {
  const { userId } = useParams()

  return (
    <main className="store-shell seller-profile-page">
      <BackLink to={itemListPath(null, true)} restoreOrigin>商品一覧に戻る</BackLink>
      {userId ? <SellerProfile key={userId} userId={userId} /> : <ProfileNotFound />}
    </main>
  )
}
