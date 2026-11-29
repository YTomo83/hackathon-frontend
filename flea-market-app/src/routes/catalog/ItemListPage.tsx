import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CatalogRequestError, getCategories, getItems, type Category, type ItemSummary } from '../../api/catalog'
import catalogPhoto from '../../assets/catalog-photo.webp'
import { Icon, type IconName } from '../../components/Storefront/Icon'
import { itemListPath, paths, searchItemsPath } from '../paths'
import { ItemCards } from './ItemCards'
import { featuredBrands } from './itemDisplay'
import { useCatalogRequest } from './useCatalogRequest'
import './catalog.css'

const categoryIcons: Record<string, IconName> = {
  'シンセサイザー': 'keyboard',
  'ドラムマシン': 'pads',
  'MIDIコントローラー': 'sliders',
  'オーディオIF': 'interface',
  'オーディオインターフェース': 'interface',
  'DJ機器': 'headphones',
  'エフェクター': 'wave',
}

function CategoryCards({ categories }: { categories: ReturnType<typeof useCatalogRequest<Category[]>> }) {
  const { state, retry } = categories
  return (
    <section className="home-categories" id="categories" aria-labelledby="categories-heading">
      <h2 id="categories-heading">カテゴリーから探す</h2>
      {state.status === 'ready' && (
        <ul className="category-cards">
          {state.data.map((category) => (
            <li key={category.id}>
              <Link to={itemListPath(category.id, true)}>
                <Icon name={categoryIcons[category.name] ?? 'wave'} />
                <span>{category.name}</span>
                <Icon name="diagonal" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {state.status === 'loading' && <p className="catalog-panel" role="status">カテゴリーを読み込み中…</p>}
      {state.status === 'ready' && state.data.length === 0 && <p className="catalog-panel">カテゴリーがまだありません。</p>}
      {state.status === 'failed' && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">カテゴリーを取得できませんでした。</p>
          <button className="store-button" type="button" onClick={retry}>再試行</button>
        </div>
      )}
    </section>
  )
}

function CategoryFilters({ categoryId, categories }: { categoryId: string | null; categories: Category[] }) {
  return (
    <nav className="catalog-filter-links" aria-label="商品カテゴリ">
      <Link to={itemListPath(null, true)} aria-current={categoryId === null ? 'page' : undefined}>すべて</Link>
      {categories.map((category) => (
        <Link key={category.id} to={itemListPath(category.id, true)}
          aria-current={category.id === Number(categoryId) ? 'page' : undefined}>
          {category.name}
        </Link>
      ))}
    </nav>
  )
}

function ItemResults({ categoryId, query }: { categoryId: string | null; query: string }) {
  const [items, setItems] = useState<ItemSummary[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<{ message: string; invalidCategory: boolean } | null>(null)
  const limit = query ? 24 : 8

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void getItems(categoryId, request.cursor, signal, limit).then((page) => {
      if (signal.aborted) return
      setItems((previous) => request.cursor === null ? page.items : [...previous, ...page.items])
      setNextCursor(page.next_cursor)
      setLoading(false)
    }).catch((cause: unknown) => {
      if (signal.aborted) return
      const invalidCategory = categoryId !== null && request.cursor === null
        && cause instanceof CatalogRequestError && cause.status === 422
      const message = invalidCategory
        ? '指定されたカテゴリが見つかりません。'
        : cause instanceof CatalogRequestError && cause.status === undefined
          ? cause.message
          : '商品一覧を取得できませんでした。'
      setError({ message, invalidCategory })
      setLoading(false)
    })
    return () => controller.abort()
  }, [categoryId, limit, request])

  function fetchPage(cursor: string | null) {
    setLoading(true)
    setError(null)
    setRequest({ cursor })
  }

  const terms = query.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean)
  const shownItems = items.filter((item) => {
    const text = `${item.title} ${item.category.name}`.normalize('NFKC').toLowerCase()
    return terms.every((term) => text.includes(term))
  })

  return (
    <div className="catalog-results" aria-busy={loading}>
      {shownItems.length > 0 && <ItemCards items={shownItems} categoryId={categoryId} />}
      {loading && request.cursor === null && <p className="catalog-panel" role="status">商品を読み込み中…</p>}
      {!loading && !error && shownItems.length === 0 && (
        <p className="catalog-panel" role="status">
          {query
            ? nextCursor === null ? '検索条件に一致する商品はありません。' : '読み込んだ商品に一致するものはありません。'
            : '商品がまだありません。'}
        </p>
      )}
      {error && (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">{error.message}</p>
          {error.invalidCategory ? (
            <Link to={itemListPath(null, true)}>すべての商品を見る</Link>
          ) : (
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

function HomeHero() {
  return (
    <section className="home-hero" aria-labelledby="home-heading">
      <div className="home-hero-copy">
        <p className="home-eyebrow">GOOD GEAR. NEW GROOVE.</p>
        <h1 id="home-heading">その機材に、<br />次のステージを。</h1>
        <p className="home-hero-intro">シンセも、ビートも、まだ見ぬ音も。<br />電子楽器好きがつながるフリーマーケット。</p>
        <a className="store-button store-button--dark" href="#items">お気に入りの一台を探す <Icon name="arrow" /></a>
      </div>
      <figure className="home-hero-media">
        <img src={catalogPhoto} alt="青いエレキギター" />
        <figcaption>RE:PLAY / 音のある暮らし</figcaption>
      </figure>
    </section>
  )
}

function HomeSelling() {
  return (
    <section className="home-selling" id="sell-guide" aria-labelledby="selling-heading">
      <div className="home-selling-banner">
        <div>
          <p className="home-eyebrow">RE:PLAY YOUR GEAR</p>
          <h2 id="selling-heading">眠っている機材に、もう一度出番を。</h2>
          <p>写真を撮って、状態と価格を入力。あなたの一台を、次の音楽家へ。</p>
        </div>
        <Link className="store-button store-button--accent" to={paths.sell}><Icon name="plus" />機材を出品する</Link>
      </div>
      <ul className="home-selling-tips">
        <li><strong>状態がわかる</strong><span>写真とコンディションで、じっくり比較。</span></li>
        <li><strong>配送条件を確認できる</strong><span>送料の負担や発送方法を購入前に確認。</span></li>
        <li><strong>音楽でつながる</strong><span>楽器好き同士で、大切な一台をつなぐ。</span></li>
      </ul>
    </section>
  )
}

export function ItemListPage() {
  const [params] = useSearchParams()
  const categoryId = params.get('category_id')
  const query = params.get('q')?.trim() ?? ''
  const categories = useCatalogRequest(getCategories)

  return (
    <main className="store-shell catalog-home">
      <HomeHero />
      <CategoryCards categories={categories} />
      <section className="home-items" id="items" aria-labelledby="items-heading">
        <div className="home-section-heading">
          <div>
            <h2 id="items-heading">{query ? `「${query}」の検索結果` : '新着の機材'}</h2>
            {!query && <p>誰かの愛機が、あなたの次の音になる。</p>}
          </div>
          <p className="catalog-sort">新着順</p>
        </div>
        <CategoryFilters categoryId={categoryId} categories={categories.state.status === 'ready' ? categories.state.data : []} />
        {/* 絞り込み条件ごとに一覧とカーソルを初期化する。 */}
        <ItemResults key={JSON.stringify([categoryId, query])} categoryId={categoryId} query={query} />
      </section>
      <section className="home-brands" id="brands" aria-labelledby="brands-heading">
        <h2 id="brands-heading">好きなブランドから、次の一台へ。</h2>
        <ul>
          {featuredBrands.map((brand) => <li key={brand}><Link to={searchItemsPath(brand)}>{brand}</Link></li>)}
        </ul>
      </section>
      <HomeSelling />
    </main>
  )
}
