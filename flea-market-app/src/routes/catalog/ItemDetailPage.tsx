import { useCallback } from 'react'
import { generatePath, Link, useLocation, useParams } from 'react-router'
import { CatalogRequestError, getItem, getItems, type ItemDetail } from '../../api/catalog'
import catalogPhoto from '../../assets/catalog-photo.webp'
import { useAuth } from '../../auth/authContext'
import { Icon } from '../../components/Storefront/Icon'
import { itemListPath, paths, searchItemsPath } from '../paths'
import { FavoriteButton, ItemCards, ItemPhoto } from './ItemCards'
import { itemCondition, itemName, prefectureName, shippingLabel, shippingMethod, yen } from './itemDisplay'
import { useCatalogRequest } from './useCatalogRequest'
import './catalog.css'

function Breadcrumbs({ item, categoryId }: { item: ItemDetail; categoryId: string | null }) {
  const { brand, name } = itemName(item.title)
  return (
    <nav className="detail-breadcrumbs" aria-label="パンくずリスト">
      <Link to={itemListPath(categoryId, true)}>ホーム</Link>
      <Icon name="chevron" />
      <Link to={itemListPath(item.category.id, true)}>{item.category.name}</Link>
      {brand && <><Icon name="chevron" /><Link to={searchItemsPath(brand)}>{brand}</Link></>}
      <Icon name="chevron" />
      <span aria-current="page">{name}</span>
    </nav>
  )
}

function PurchasePanel({ item, ownItem }: { item: ItemDetail; ownItem: boolean }) {
  const sold = item.status === 'sold'
  const { brand, name } = itemName(item.title)

  return (
    <div className="detail-summary">
      {brand && <p className="detail-brand">{brand}</p>}
      <h1>{name}</h1>
      <p className="detail-category">{item.category.name}</p>
      <p className="detail-condition">{itemCondition[item.item_condition]}</p>
      <div className="detail-price">
        <strong>{yen.format(item.price)}</strong>
        <span>{shippingLabel(item)}</span>
      </div>
      <p className="detail-price-caption">商品代金</p>
      <div className="detail-shipping">
        <strong>{item.shipping_fee_payer === 'seller' ? '送料は出品者負担' : '送料は購入者負担'}</strong>
        <p>{prefectureName(item.ship_from_prefecture_code)}から{item.shipping_days_max}日以内に発送予定</p>
      </div>
      <div className="detail-actions">
        {(sold || ownItem) ? (
          <button className="store-button store-button--accent detail-buy" type="button" disabled aria-describedby="purchase-note">
            購入手続きへ
          </button>
        ) : (
          <Link className="store-button store-button--accent detail-buy" to={generatePath(paths.purchase, { itemId: item.id })}>
            購入手続きへ
          </Link>
        )}
        <FavoriteButton item={item} />
        <a className="store-button detail-question-link" href="#item-question">出品者に質問する</a>
      </div>
      <p className="detail-purchase-note" id="purchase-note">
        {sold ? 'この商品は売り切れです。' : ownItem ? '自分の出品は購入できません。' : '購入前に商品の状態と発送条件をご確認ください。'}
      </p>
    </div>
  )
}

function ItemSpecifications({ item }: { item: ItemDetail }) {
  const { brand, name } = itemName(item.title)
  return (
    <div className="detail-information">
      <section aria-labelledby="description-heading">
        <h2 id="description-heading">商品の説明</h2>
        <p className="detail-description">{item.description}</p>
      </section>
      <section aria-labelledby="specs-heading">
        <h2 id="specs-heading">商品情報</h2>
        <dl className="detail-specs">
          {brand && <div><dt>ブランド</dt><dd>{brand}</dd></div>}
          <div><dt>商品名</dt><dd>{name}</dd></div>
          <div><dt>カテゴリー</dt><dd>{item.category.name}</dd></div>
          <div><dt>商品の状態</dt><dd>{itemCondition[item.item_condition]}</dd></div>
          <div><dt>配送料の負担</dt><dd>{item.shipping_fee_payer === 'seller' ? '送料込み（出品者負担）' : '購入者負担（別途送料）'}</dd></div>
          <div><dt>発送方法</dt><dd>{shippingMethod[item.shipping_method]}</dd></div>
          <div><dt>発送元の地域</dt><dd>{prefectureName(item.ship_from_prefecture_code)}</dd></div>
          <div><dt>発送までの日数</dt><dd>{item.shipping_days_max}日以内</dd></div>
        </dl>
      </section>
    </div>
  )
}

function DetailSidebar({ item, ownItem }: { item: ItemDetail; ownItem: boolean }) {
  return (
    <aside className="detail-sidebar" aria-label="購入前の確認">
      <section className="detail-aside-card" aria-labelledby="seller-heading">
        <h2 id="seller-heading">出品者</h2>
        <p className="detail-seller">{ownItem ? 'あなたの出品' : '出品ユーザー'}</p>
        <p>ユーザーID {item.seller_id.slice(0, 8)}</p>
      </section>
      <section className="detail-aside-card detail-aside-card--guide" aria-labelledby="purchase-guide-heading">
        <h2 id="purchase-guide-heading">気持ちよく、音をつなぐために。</h2>
        <p>購入前にチェック</p>
        <ol>
          <li>写真と商品の状態を確認する</li>
          <li>付属品と動作状況を確認する</li>
          <li>発送方法と発送日数を確認する</li>
        </ol>
      </section>
      <section className="detail-aside-card" id="item-question" aria-labelledby="item-question-heading">
        <h2 id="item-question-heading">気になることは、購入前に。</h2>
        <p>出品者への質問機能は準備中です。</p>
        <button className="store-button" type="button" disabled>出品者に質問する</button>
      </section>
    </aside>
  )
}

function RelatedItems({ itemId, categoryId }: { itemId: string; categoryId: number }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const page = await getItems(String(categoryId), null, signal, 5)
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

function ItemInformation({ item, categoryId }: { item: ItemDetail; categoryId: string | null }) {
  const { state } = useAuth()
  const ownItem = state.status === 'ready' && state.user.id === item.seller_id

  return (
    <article>
      <Breadcrumbs item={item} categoryId={categoryId} />
      <div className="detail-grid detail-overview">
        <figure className="detail-photo">
          <div className="detail-photo-frame">
            <ItemPhoto className="catalog-photo" alt="青いエレキギターの共通写真" eager />
            {item.status === 'sold' && <span className="catalog-photo-badge">売り切れ</span>}
            {item.status === 'listed' && item.item_condition === 'new' && <span className="catalog-photo-badge">NEW</span>}
          </div>
          <figcaption>
            <span>{item.title}</span>
            <a href={catalogPhoto} target="_blank" rel="noreferrer">共通写真 1 / 1 <span>写真を拡大 ↗</span></a>
          </figcaption>
        </figure>
        <PurchasePanel item={item} ownItem={ownItem} />
      </div>
      <div className="detail-grid detail-body">
        <ItemSpecifications item={item} />
        <DetailSidebar item={item} ownItem={ownItem} />
      </div>
      <RelatedItems itemId={item.id} categoryId={item.category.id} />
    </article>
  )
}

function ItemDetails({ itemId, categoryId }: { itemId: string; categoryId: string | null }) {
  const load = useCallback((signal: AbortSignal) => getItem(itemId, signal), [itemId])
  const { state, retry } = useCatalogRequest(load)

  if (state.status === 'ready') return <ItemInformation item={state.data} categoryId={categoryId} />

  return (
    <div className="detail-fallback">
      <Link to={itemListPath(categoryId, true)}>一覧に戻る</Link>
      {state.status === 'loading' ? (
        <p className="catalog-panel" role="status">商品を読み込み中…</p>
      ) : state.error instanceof CatalogRequestError && (state.error.status === 404 || state.error.status === 422) ? (
        <h1>商品が見つかりません</h1>
      ) : (
        <div className="catalog-panel catalog-feedback">
          <p role="alert">
            {state.error instanceof CatalogRequestError && state.error.status === undefined ? state.error.message : '商品詳細を取得できませんでした。'}
          </p>
          <button className="store-button" type="button" onClick={retry}>再試行</button>
        </div>
      )}
    </div>
  )
}

export function ItemDetailPage() {
  const { itemId } = useParams()
  const { state } = useLocation()
  const categoryId = typeof state?.categoryId === 'string' ? state.categoryId : null

  return (
    <main className="store-shell catalog-detail-page">
      {itemId ? <ItemDetails key={itemId} itemId={itemId} categoryId={categoryId} /> : <h1>商品が見つかりません</h1>}
    </main>
  )
}
