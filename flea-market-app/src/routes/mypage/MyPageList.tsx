import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AccountItemsError, getAccountItems } from '../../api/accountItems'
import type { ItemSummary } from '../../api/catalog'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { ItemCards } from '../catalog/ItemCards'
import { itemListPath, paths, type MyPageSection } from '../paths'
import '../catalog/catalog.css'
import './mypage.css'

function AccountItemResults({ section, firebaseUid }: { section: MyPageSection; firebaseUid: string }) {
  const { collection } = section
  const [items, setItems] = useState<ItemSummary[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void getAccountItems(collection, firebaseUid, request.cursor, signal).then((page) => {
      if (signal.aborted) return
      setItems((previous) => request.cursor === null ? page.items : [...previous, ...page.items])
      setNextCursor(page.next_cursor)
      setLoading(false)
    }).catch((cause: unknown) => {
      if (signal.aborted) return
      setError(cause instanceof AccountItemsError ? cause.message : '商品一覧を取得できませんでした。')
      setLoading(false)
    })
    return () => controller.abort()
  }, [collection, firebaseUid, request])

  function loadPage(cursor: string | null) {
    setError('')
    setLoading(true)
    setRequest({ cursor })
  }

  const listing = collection === 'listings'
  return (
    <div className="mypage-items" aria-busy={loading}>
      {items.length > 0 && <ItemCards items={items} showListingStatus={listing} />}
      {loading && items.length === 0 && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
      {!loading && !error && items.length === 0 && (
        <div className="catalog-panel catalog-feedback">
          <p>{section.empty}</p>
          <Link className="store-button" to={listing ? paths.sell : itemListPath(null, true)}>
            {listing ? '出品する' : '機材を探す'}
          </Link>
        </div>
      )}
      {error && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">{error}</p>
          <button className="store-button" type="button" onClick={() => loadPage(request.cursor)}>再試行</button>
        </div>
      )}
      {nextCursor !== null && !error && (
        <button className="store-button catalog-more" type="button" disabled={loading} onClick={() => loadPage(nextCursor)}>
          {loading ? '読み込み中…' : 'もっと見る'}
        </button>
      )}
    </div>
  )
}

export function MyPageList({ section }: { section: MyPageSection }) {
  const { state } = useAuth()
  if (state.status !== 'ready') return null

  return (
    <main className="store-shell mypage">
      <BackLink to={paths.myPage}>マイページに戻る</BackLink>
      <h1>{section.label}</h1>
      <AccountItemResults key={`${state.firebaseUid}:${section.collection}`} section={section} firebaseUid={state.firebaseUid} />
    </main>
  )
}
