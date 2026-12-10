import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getRecommendedCategory } from '../../api/accountItems'
import { CatalogRequestError, getCategories, getItems, type Category, type ItemPage, type ItemSummary } from '../../api/catalog'
import { getFollowingItems } from '../../api/follows'
import { useAuth } from '../../auth/authContext'
import { Icon } from '../../components/Storefront/Icon'
import { itemListPath, paths, searchItemsPath } from '../paths'
import { ItemCards } from './ItemCards'
import { useCatalogRequest } from './useCatalogRequest'
import './catalog.css'

const homePageSize = 8

function CategoryFilters({ categoryId, categories, query }: {
  categoryId: string | null; categories: Category[]; query: string
}) {
  const [expanded, setExpanded] = useState(false)
  const extraCategories = useRef<HTMLDivElement>(null)
  const moveFocusOnExpand = useRef(false)
  const previewCount = 4
  const currentCategoryId = Number(categoryId)
  const currentIndex = categories.findIndex((category) => category.id === currentCategoryId)
  // 一覧を閉じても、絞り込み中のカテゴリは見えるようにする。
  const previewCategories = !expanded && currentIndex >= previewCount
    ? [...categories.slice(0, previewCount - 1), categories[currentIndex]]
    : categories.slice(0, previewCount)

  useEffect(() => {
    if (expanded && moveFocusOnExpand.current) {
      extraCategories.current?.querySelector('a')?.focus()
    }
  }, [expanded])

  function toggleCategories(event: MouseEvent<HTMLButtonElement>) {
    moveFocusOnExpand.current = event.detail === 0
    setExpanded(!expanded)
  }

  function categoryLink(category: Category) {
    return (
      <Link key={category.id} className="store-button" to={searchItemsPath(query, category.id)}
        aria-current={category.id === currentCategoryId ? 'page' : undefined}>
        {category.name}
      </Link>
    )
  }

  return (
    <nav className="catalog-filter-links" aria-label="商品カテゴリ">
      <Link className="store-button" to={searchItemsPath(query)} aria-current={categoryId === null ? 'page' : undefined}>すべて</Link>
      {previewCategories.map(categoryLink)}
      {categories.length > previewCount && (
        <>
          <div ref={extraCategories} className="catalog-filter-extra" id="more-catalog-categories" hidden={!expanded}>
            {categories.slice(previewCount).map(categoryLink)}
          </div>
          <button className="store-button catalog-filter-toggle" type="button" aria-expanded={expanded}
            aria-controls="more-catalog-categories" onClick={toggleCategories}>
            {expanded ? '閉じる' : 'もっと見る'} <Icon name="chevron" />
          </button>
        </>
      )}
    </nav>
  )
}

type ItemResultsError = { message: string; invalidField: 'category_id' | 'q' | undefined }

function ItemResults({ categoryId, query }: { categoryId: string | null; query: string }) {
  const [items, setItems] = useState<ItemSummary[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ItemResultsError | null>(null)
  const limit = query ? 24 : homePageSize

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void getItems(categoryId, request.cursor, signal, { limit, query }).then((page) => {
      if (signal.aborted) return
      setItems((previous) => request.cursor === null ? page.items : [...previous, ...page.items])
      setNextCursor(page.next_cursor)
      setLoading(false)
    }).catch((cause: unknown) => {
      if (signal.aborted) return
      const invalidField = cause instanceof CatalogRequestError
        ? cause.invalidFields.find((field) => field === 'category_id' || field === 'q')
        : undefined
      let message = '商品一覧を取得できませんでした。'
      if (invalidField === 'category_id') message = '指定されたカテゴリが見つかりません。'
      if (invalidField === 'q') message = '検索語は200文字以内で入力してください。'
      if (cause instanceof CatalogRequestError && cause.status === undefined) message = cause.message
      setError({ message, invalidField })
      setLoading(false)
    })
    return () => controller.abort()
  }, [categoryId, limit, query, request])

  function fetchPage(cursor: string | null) {
    setLoading(true)
    setError(null)
    setRequest({ cursor })
  }

  return (
    <div className="catalog-results" aria-busy={loading}>
      {items.length > 0 && <ItemCards items={items} categoryId={categoryId} />}
      {loading && request.cursor === null && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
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
            <button className="store-button" type="button" onClick={() => fetchPage(request.cursor)}>再試行</button>
          )}
        </div>
      )}
      {nextCursor !== null && !error && (
        <button className="store-button catalog-more" type="button" onClick={() => fetchPage(nextCursor)} disabled={loading}>
          {loading ? '読み込み中…' : 'もっと機材を見る'} <Icon name="arrow" />
        </button>
      )}
    </div>
  )
}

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

function HomePersonalizedItems({ firebaseUid }: { firebaseUid: string }) {
  const loadRecommendation = useCallback(async (signal: AbortSignal) => {
    const category = await getRecommendedCategory(firebaseUid, signal)
    if (!category) return null

    signal.throwIfAborted()
    const page = await getItems(String(category.id), null, signal, { limit: homePageSize })
    return { category, page, morePath: itemListPath(category.id, true) }
  }, [firebaseUid])

  const loadFollowing = useCallback(async (signal: AbortSignal) => {
    const page = await getFollowingItems(firebaseUid, null, signal, homePageSize)
    return { page, morePath: paths.following }
  }, [firebaseUid])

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
        <HomePersonalizedItems key={auth.firebaseUid} firebaseUid={auth.firebaseUid} />
      )}
    </main>
  )
}
