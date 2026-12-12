import { useCallback } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CatalogRequestError, getCategories, getItems } from '../../api/catalog'
import { useAuth } from '../../auth/authContext'
import { Icon } from '../../components/Storefront/Icon'
import { searchItemsPath } from '../paths'
import { usePaginatedItems } from '../usePaginatedItems'
import { CategoryFilters } from './CategoryFilters'
import { HomePersonalizedItems } from './HomePersonalizedItems'
import { ItemCards } from './ItemCards'
import { useCatalogRequest } from './useCatalogRequest'
import './catalog.css'

const homePageSize = 8

function itemResultsError(cause: unknown) {
  const invalidField = cause instanceof CatalogRequestError
    ? cause.invalidFields.find((field) => field === 'category_id' || field === 'q')
    : undefined
  let message = '商品一覧を取得できませんでした。'
  if (invalidField === 'category_id') message = '指定されたカテゴリが見つかりません。'
  if (invalidField === 'q') message = '検索語は200文字以内で入力してください。'
  if (cause instanceof CatalogRequestError && cause.status === undefined) message = cause.message
  return { message, invalidField }
}

function ItemResults({ categoryId, query }: { categoryId: string | null; query: string }) {
  const limit = query ? 24 : homePageSize
  const load = useCallback((cursor: string | null, signal: AbortSignal) => (
    getItems(categoryId, cursor, signal, { limit, query })
  ), [categoryId, limit, query])
  const { items, hasMore, isFirstPage, loading, failure, loadMore, retry } = usePaginatedItems(load)
  const error = failure && itemResultsError(failure.cause)

  return (
    <div className="catalog-results" aria-busy={loading}>
      {items.length > 0 && <ItemCards items={items} categoryId={categoryId} />}
      {loading && isFirstPage && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
      {!loading && !error && items.length === 0 && (
        <p className="catalog-panel" role="status">
          {query ? '検索条件に一致する商品はありません。' : '商品がまだありません。'}
        </p>
      )}
      {error && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">{error.message}</p>
          {error.invalidField === 'category_id' && (
            <Link to={searchItemsPath(query)}>{query ? 'すべてのカテゴリで探す' : 'すべての商品を見る'}</Link>
          )}
          {error.invalidField === undefined && (
            <button className="store-button" type="button" onClick={retry}>再試行</button>
          )}
        </div>
      )}
      {hasMore && !error && (
        <button className="store-button catalog-more" type="button" onClick={loadMore} disabled={loading}>
          {loading ? '読み込み中…' : 'もっと機材を見る'} <Icon name="arrow" />
        </button>
      )}
    </div>
  )
}

export function ItemListPage() {
  const { state: auth } = useAuth()
  const [params] = useSearchParams()
  const categoryId = params.get('category_id')
  const query = params.get('q')?.trim() ?? ''
  const { state: categoryRequest, retry: retryCategories } = useCatalogRequest(getCategories)

  return (
    <main className="store-shell catalog-home">
      <section id="items" aria-labelledby="items-heading">
        <div className="home-section-heading">
          <h1 id="items-heading">{query ? `「${query}」の検索結果` : '新着の機材'}</h1>
          <p className="home-section-note">新着順</p>
        </div>
        <CategoryFilters
          categoryId={categoryId} query={query}
          categories={categoryRequest.status === 'ready' ? categoryRequest.data : []}
        />
        {categoryRequest.status === 'failed' && (
          <div className="catalog-panel catalog-feedback">
            <p role="alert">カテゴリーを取得できませんでした。</p>
            <button className="store-button" type="button" onClick={retryCategories}>再試行</button>
          </div>
        )}
        {/* 絞り込み条件ごとに一覧とカーソルを初期化する。 */}
        <ItemResults key={JSON.stringify([categoryId, query])} categoryId={categoryId} query={query} />
      </section>
      {auth.status === 'ready' && categoryId === null && !query && (
        <HomePersonalizedItems key={auth.firebaseUid} firebaseUid={auth.firebaseUid} pageSize={homePageSize} />
      )}
    </main>
  )
}
