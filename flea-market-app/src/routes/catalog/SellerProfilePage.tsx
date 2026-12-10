import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { CatalogRequestError, getPublicListings, getPublicProfile, type ItemPage } from '../../api/catalog'
import { BackLink } from '../../components/Storefront/BackLink'
import { itemListPath } from '../paths'
import { FollowButton } from './FollowButton'
import { ItemCards } from './ItemCards'
import { useCatalogRequest } from './useCatalogRequest'
import './catalog.css'

function SellerListings({ userId }: { userId: string }) {
  const [page, setPage] = useState<ItemPage>({ items: [], next_cursor: null })
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null })
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void getPublicListings(userId, request.cursor, signal).then((result) => {
      if (signal.aborted) return
      setPage((previous) => request.cursor === null ? result : {
        items: [...previous.items, ...result.items],
        next_cursor: result.next_cursor,
      })
      setLoading(false)
    }, () => {
      if (signal.aborted) return
      setFailed(true)
      setLoading(false)
    })
    return () => controller.abort()
  }, [request, userId])

  function loadPage(cursor: string | null) {
    setLoading(true)
    setFailed(false)
    setRequest({ cursor })
  }

  const { items, next_cursor: nextCursor } = page
  return (
    <section className="seller-listings" aria-labelledby="seller-listings-heading" aria-busy={loading}>
      <h2 id="seller-listings-heading">出品した商品</h2>
      {items.length > 0 && <ItemCards items={items} showListingStatus />}
      {loading && items.length === 0 && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
      {!loading && !failed && items.length === 0 && <p className="catalog-panel">出品した商品はまだありません。</p>}
      {failed && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">出品一覧を取得できませんでした。</p>
          <button className="store-button" type="button" onClick={() => loadPage(request.cursor)}>再試行</button>
        </div>
      )}
      {nextCursor !== null && !failed && (
        <button className="store-button catalog-more" type="button" disabled={loading} onClick={() => loadPage(nextCursor)}>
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
