import { useCallback, type ReactNode } from 'react'
import { generatePath, Link, useSearchParams } from 'react-router'
import { FollowRequestError, getFollowingItems, getFollowingUsers, type FollowedUser } from '../../api/follows'
import { useAuth } from '../../auth/authContext'
import { Icon } from '../../components/Storefront/Icon'
import { BackLink } from '../../components/Storefront/BackLink'
import { StoreEntry } from '../../components/Storefront/StoreEntry'
import { useBackOriginState } from '../backNavigation'
import { ItemCards } from '../catalog/ItemCards'
import { itemListPath, paths } from '../paths'
import { usePaginatedItems } from '../usePaginatedItems'
import '../catalog/catalog.css'
import './mypage.css'

type ResultsProps<T> = {
  firebaseUid: string
  load: (firebaseUid: string, cursor: string | null, signal: AbortSignal) => Promise<{
    items: T[]
    next_cursor: string | null
  }>
  renderItems: (items: T[]) => ReactNode
  empty: string
}

function FollowingResults<T>({ firebaseUid, load, renderItems, empty }: ResultsProps<T>) {
  const loadPage = useCallback((cursor: string | null, signal: AbortSignal) => (
    load(firebaseUid, cursor, signal)
  ), [firebaseUid, load])
  const { items, hasMore, loading, failure, loadMore, retry } = usePaginatedItems(loadPage)
  const error = failure?.cause instanceof FollowRequestError ? failure.cause.message
    : failure ? '一覧を取得できませんでした。' : ''

  return (
    <div className="mypage-items" aria-busy={loading}>
      {items.length > 0 && renderItems(items)}
      {loading && items.length === 0 && <p className="catalog-panel" role="status">読み込み中…</p>}
      {!loading && !error && items.length === 0 && (
        <div className="catalog-panel catalog-feedback">
          <p>{empty}</p>
          <Link className="store-button" to={itemListPath(null, true)}>機材を探す</Link>
        </div>
      )}
      {error && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">{error}</p>
          <button className="store-button" type="button" onClick={retry}>再試行</button>
        </div>
      )}
      {hasMore && !error && (
        <button className="store-button catalog-more" type="button" disabled={loading} onClick={loadMore}>
          {loading ? '読み込み中…' : 'もっと見る'}
        </button>
      )}
    </div>
  )
}

function FollowingUsers({ users }: { users: FollowedUser[] }) {
  const backOrigin = useBackOriginState()

  return (
    <ul className="store-entry-list" role="list">
      {users.map((user) => (
        <li key={user.id}>
          <StoreEntry to={generatePath(paths.sellerProfile, { userId: user.id })} state={backOrigin} icon="user">
            <strong>{user.nickname ?? '出品ユーザー'}</strong>
          </StoreEntry>
        </li>
      ))}
    </ul>
  )
}

export function FollowingPage() {
  const { state } = useAuth()
  const [search] = useSearchParams()
  if (state.status !== 'ready') return null

  const showUsers = search.get('view') === 'users'
  return (
    <main className="store-shell mypage">
      <BackLink className="store-button" to={paths.myPage}>マイページに戻る</BackLink>
      <h1>フォロー中</h1>
      <nav className="following-views" aria-label="フォロー中の表示切り替え">
        <Link className="store-button" to={paths.following} aria-current={showUsers ? undefined : 'page'}>
          <Icon name="tag" />新着出品
        </Link>
        <Link className="store-button" to={`${paths.following}?view=users`} aria-current={showUsers ? 'page' : undefined}>
          <Icon name="users" />ユーザー一覧
        </Link>
      </nav>
      {showUsers ? (
        <FollowingResults key={`${state.firebaseUid}:users`} firebaseUid={state.firebaseUid} load={getFollowingUsers}
          renderItems={(users) => <FollowingUsers users={users} />} empty="フォロー中のユーザーはまだいません。" />
      ) : (
        <FollowingResults key={`${state.firebaseUid}:items`} firebaseUid={state.firebaseUid} load={getFollowingItems}
          renderItems={(items) => <ItemCards items={items} />} empty="フォロー中のユーザーの販売中の商品はありません。" />
      )}
    </main>
  )
}
