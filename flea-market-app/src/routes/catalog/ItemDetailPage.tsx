import { useCallback, useEffect, useRef, useState } from 'react'
import { generatePath, Link, useLocation, useParams } from 'react-router'
import { recordItemView } from '../../api/accountItems'
import { addCartItem, CartRequestError } from '../../api/cart'
import { CatalogRequestError, getCoViewedItems, getItem, getItems, type ItemDetail } from '../../api/catalog'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { useBackOriginState } from '../backNavigation'
import { itemListPath, paths } from '../paths'
import { FollowButton } from './FollowButton'
import { FavoriteButton, ItemCards } from './ItemCards'
import { ItemAudioSection } from './ItemAudioSection'
import { ItemPhoto } from './ItemPhoto'
import { itemCondition, itemName, prefectureName, shippingLabel, shippingMethod, yen } from './itemDisplay'
import { useCatalogRequest } from './useCatalogRequest'
import './catalog.css'

function PurchasePanel({ item, ownItem }: { item: ItemDetail; ownItem: boolean }) {
  const { state } = useAuth()
  const { pathname, search, hash } = useLocation()
  const backOrigin = useBackOriginState()
  const submission = useRef<AbortController | null>(null)
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState('')
  const sold = item.status === 'sold'
  const canAdd = !sold && !ownItem
  const loginPath = `${paths.login}?${new URLSearchParams({ next: pathname + search + hash })}`
  const { brand, name } = itemName(item.title)

  useEffect(() => () => submission.current?.abort(), [])

  async function add() {
    if (!canAdd || state.status !== 'ready' || submission.current) return
    const controller = new AbortController()
    const { signal } = controller
    submission.current = controller
    setAdding(true)
    setError('')
    try {
      await addCartItem(item.id, state.firebaseUid, signal)
      if (!signal.aborted) setAdded(true)
    } catch (error) {
      if (!signal.aborted) {
        setError(error instanceof CartRequestError ? error.message : 'カートに追加できませんでした。もう一度お試しください。')
      }
    } finally {
      submission.current = null
      if (!signal.aborted) setAdding(false)
    }
  }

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
        {canAdd && state.status === 'signedOut' ? (
          <Link className="store-button store-button--accent detail-buy" to={loginPath}>カートに追加</Link>
        ) : canAdd && added ? (
          <Link className="store-button store-button--accent detail-buy" to={paths.cart}>カートを見る</Link>
        ) : (
          <button className="store-button store-button--accent detail-buy" type="button"
            disabled={!canAdd || state.status !== 'ready' || adding} aria-describedby="purchase-note"
            onClick={() => void add()}>
            {adding ? '追加中…' : 'カートに追加'}
          </button>
        )}
        <FavoriteButton item={item} />
        {canAdd && <Link className="store-button detail-question-link" to={generatePath(paths.itemQuestion, { itemId: item.id })} state={backOrigin}>
          出品者に質問する
        </Link>}
      </div>
      <p className="detail-purchase-note" id="purchase-note">
        {sold ? 'この商品は売り切れです。' : ownItem ? '自分の出品はカートに追加できません。' : '購入前に商品の状態と発送条件をご確認ください。'}
      </p>
      {added && <p className="detail-purchase-note" role="status">カートに追加しました。</p>}
      {error && <p className="detail-cart-error" role="alert">{error}</p>}
    </div>
  )
}

function ItemSpecifications({ item, sellerFirebaseUid }: { item: ItemDetail; sellerFirebaseUid: string | null }) {
  const { brand, name } = itemName(item.title)
  return (
    <div className="detail-information">
      <section aria-labelledby="description-heading">
        <h2 id="description-heading">商品の説明</h2>
        <p className="detail-description">{item.description}</p>
      </section>
      <ItemAudioSection key={item.id} itemId={item.id} initialAudioUrl={item.audio_url ?? null} sellerFirebaseUid={sellerFirebaseUid} />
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
  const backOrigin = useBackOriginState()

  return (
    <aside className="detail-sidebar" aria-label="購入前の確認">
      <section className="detail-aside-card" aria-labelledby="seller-heading">
        <h2 id="seller-heading">出品者</h2>
        <Link className="detail-seller" to={generatePath(paths.sellerProfile, { userId: item.seller_id })} state={backOrigin}>
          {item.seller_nickname ?? '出品ユーザー'}
        </Link>
        {ownItem && <p>あなたの出品</p>}
        <FollowButton userId={item.seller_id} />
      </section>
      <section className="detail-aside-card" id="item-question" aria-labelledby="item-question-heading">
        <h2 id="item-question-heading">気になることは、購入前に。</h2>
        {ownItem
          ? <Link className="store-button" to={paths.conversations}>メッセージを見る</Link>
          : item.status === 'sold'
            ? <p>売り切れのため新しいメッセージは送信できません。</p>
            : <Link className="store-button" to={generatePath(paths.itemQuestion, { itemId: item.id })} state={backOrigin}>出品者に質問する</Link>}
      </section>
    </aside>
  )
}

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

function ItemGallery({ item }: { item: ItemDetail }) {
  const [selection, setSelection] = useState(0)
  const [failedUrls, setFailedUrls] = useState<string[]>([])
  const urls = item.image_urls?.length ? item.image_urls : item.cover_image_url ? [item.cover_image_url] : []
  const index = selection < urls.length ? selection : 0
  const url = urls[index]

  return (
    <figure className="detail-photo">
      <div className="detail-photo-frame">
        <ItemPhoto src={url} className="catalog-photo" alt={`${item.title}の写真 ${index + 1}`} eager
          onUnavailable={() => setFailedUrls((previous) => [...previous, url])} />
        {item.status === 'sold' && <span className="catalog-photo-badge">売り切れ</span>}
        {item.status === 'listed' && item.item_condition === 'new' && <span className="catalog-photo-badge">NEW</span>}
      </div>
      {urls.length > 1 && (
        <ul className="detail-thumbnails" aria-label="商品写真の一覧">
          {urls.map((photo, position) => (
            <li key={photo}>
              <button type="button" aria-label={`写真${position + 1}枚目を表示`} aria-pressed={position === index}
                onClick={() => setSelection(position)}>
                <ItemPhoto src={photo} className="detail-thumbnail" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <figcaption>
        <span>{item.title}</span>
        {url && !failedUrls.includes(url)
          && <a href={url} target="_blank" rel="noreferrer">写真を拡大 ↗</a>}
      </figcaption>
    </figure>
  )
}

function ItemInformation({ item, categoryId }: { item: ItemDetail; categoryId: string | null }) {
  const { state } = useAuth()
  const firebaseUid = state.status === 'ready' ? state.firebaseUid : null
  const recordedView = useRef<{ itemId: string; firebaseUid: string } | null>(null)
  const ownItem = state.status === 'ready' && state.user.id === item.seller_id

  useEffect(() => {
    if (firebaseUid === null) {
      recordedView.current = null
      return
    }
    if (recordedView.current?.itemId === item.id && recordedView.current.firebaseUid === firebaseUid) return

    recordedView.current = { itemId: item.id, firebaseUid }
    void recordItemView(item.id, firebaseUid).catch(() => {
      // 閲覧履歴の保存に失敗しても、商品詳細はそのまま表示する。
    })
  }, [firebaseUid, item.id])

  return (
    <article>
      <div className="detail-grid detail-overview">
        <ItemGallery key={item.id} item={item} />
        <PurchasePanel key={firebaseUid} item={item} ownItem={ownItem} />
      </div>
      <div className="detail-grid detail-body">
        <ItemSpecifications item={item} sellerFirebaseUid={ownItem ? firebaseUid : null} />
        <DetailSidebar item={item} ownItem={ownItem} />
      </div>
      <CoViewedItems itemId={item.id} categoryId={categoryId} />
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
      <BackLink to={itemListPath(categoryId, true)} restoreOrigin>商品一覧に戻る</BackLink>
      {itemId ? <ItemDetails key={itemId} itemId={itemId} categoryId={categoryId} /> : <h1>商品が見つかりません</h1>}
    </main>
  )
}
