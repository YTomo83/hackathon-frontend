import { useCallback, useEffect, useRef, useState } from 'react'
import { generatePath, Link, useNavigate, useParams } from 'react-router'
import { CartRequestError, getCart } from '../../api/cart'
import { CatalogRequestError, getItem, type ItemDetail } from '../../api/catalog'
import { confirmPurchase, PurchaseRequestError } from '../../api/purchases'
import { useAuth } from '../../auth/authContext'
import { ItemPhoto } from '../catalog/ItemPhoto'
import { itemCondition, itemName, prefectureName, shippingMethod, yen } from '../catalog/itemDisplay'
import { useCatalogRequest } from '../catalog/useCatalogRequest'
import { paths } from '../paths'
import { PurchaseBreadcrumbs, PurchaseError, PurchaseLoading } from './PurchaseLayout'
import './purchase.css'

const title = '購入内容の確認'

function Confirmation({ item, buyerId, firebaseUid }: { item: ItemDetail; buyerId: string; firebaseUid: string }) {
  const navigate = useNavigate()
  const submission = useRef<AbortController | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<{ message: string; terminal: boolean } | null>(null)
  const { brand, name } = itemName(item.title)
  const itemPath = generatePath(paths.item, { itemId: item.id })
  const shippingIncluded = item.shipping_fee_payer === 'seller'

  useEffect(() => () => submission.current?.abort(), [])

  async function confirm() {
    if (submission.current || failure?.terminal) return
    const controller = new AbortController()
    const { signal } = controller
    submission.current = controller
    setSubmitting(true)
    setFailure(null)

    try {
      const purchase = await confirmPurchase(item.id, firebaseUid, signal)
      if (!signal.aborted) {
        void navigate(generatePath(paths.purchaseComplete, { purchaseId: purchase.id }), {
          replace: true,
          state: { purchase, buyerId },
        })
      }
    } catch (error) {
      if (signal.aborted) return
      if (error instanceof PurchaseRequestError) {
        setFailure({
          message: error.message,
          terminal: error.status !== undefined && error.status >= 400 && error.status < 500,
        })
      } else {
        setFailure({ message: '購入結果を確認できませんでした。もう一度お試しください。', terminal: false })
      }
    } finally {
      submission.current = null
      if (!signal.aborted) setSubmitting(false)
    }
  }

  return (
    <>
      <PurchaseBreadcrumbs itemPath={itemPath} itemName={name} current={title} />
      <header className="purchase-intro">
        <div>
          <p className="purchase-kicker">CHECKOUT</p>
          <h1>{title}</h1>
          <p>商品と発送条件をご確認のうえ、購入を確定してください。</p>
        </div>
        <ol className="purchase-steps" aria-label="購入手順">
          <li aria-current="step">01 内容確認</li>
          <li>02 購入完了</li>
        </ol>
      </header>
      <div className="purchase-columns">
        <div className="purchase-information">
          <section aria-labelledby="purchase-item-heading">
            <h2 id="purchase-item-heading"><span aria-hidden="true">01</span>購入する商品</h2>
            <div className="purchase-product">
              <ItemPhoto src={item.cover_image_url} className="purchase-photo" eager />
              <div className="purchase-product-copy">
                {brand && <p className="purchase-kicker">{brand}</p>}
                <h3>{name}</h3>
                <p className="purchase-product-category">{item.category.name}</p>
                <p className="purchase-condition">{itemCondition[item.item_condition]}</p>
                <p className="purchase-seller">出品者 ID {item.seller_id.slice(0, 8)}</p>
              </div>
            </div>
          </section>
          <section aria-labelledby="purchase-shipping-heading">
            <h2 id="purchase-shipping-heading"><span aria-hidden="true">02</span>発送条件</h2>
            <dl className="purchase-shipping">
              <div><dt>送料の負担者</dt><dd>{shippingIncluded ? '出品者負担（送料込み）' : '購入者負担（別途送料）'}</dd></div>
              <div><dt>発送方法</dt><dd>{shippingMethod[item.shipping_method]}</dd></div>
              <div><dt>発送元の都道府県</dt><dd>{prefectureName(item.ship_from_prefecture_code)}</dd></div>
              <div><dt>発送までの日数</dt><dd>{item.shipping_days_max}日以内</dd></div>
            </dl>
          </section>
        </div>
        <div className="purchase-sidebar">
          <section className="purchase-payment" aria-labelledby="purchase-payment-heading">
            <h2 id="purchase-payment-heading">お支払い内容</h2>
            <dl className="purchase-amounts">
              <div>
                <dt>商品代金</dt><dd>{yen.format(item.price)}</dd>
              </div>
              <div className="purchase-shipping-note">
                <dt>送料</dt><dd>{shippingIncluded ? '送料込み' : '送料は別途かかります。'}</dd>
              </div>
              <div className="purchase-total">
                <dt>{shippingIncluded ? 'お支払い金額' : 'お支払い金額（送料別）'}</dt><dd>{yen.format(item.price)}</dd>
              </div>
            </dl>
            <button className="store-button store-button--accent purchase-action" type="button"
              disabled={submitting || failure?.terminal}
              onClick={() => void confirm()}>
              {submitting ? '購入処理中…' : '購入を確定する'}
            </button>
            {submitting && <p className="purchase-payment-note" role="status">購入を確定しています。</p>}
            {failure && <p className="purchase-message" role="alert">{failure.message}</p>}
            {!failure && !submitting && (
              <p className="purchase-payment-note">ボタンを押すと購入が確定します。</p>
            )}
            <Link className="purchase-link" to={paths.cart}>カートに戻る</Link>
          </section>
          <aside className="purchase-guide">
            <h2>購入前にご確認ください</h2>
            <p>商品の説明や、付属品・動作状況は商品詳細でご確認いただけます。</p>
          </aside>
        </div>
      </div>
    </>
  )
}

function ConfirmItem({ itemId, buyerId, firebaseUid }: { itemId: string; buyerId: string; firebaseUid: string }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [item, cart] = await Promise.all([getItem(itemId, signal), getCart(firebaseUid, signal)])
    return { item, cartItem: cart.find((entry) => entry.item.id === item.id)?.item }
  }, [itemId, firebaseUid])
  const { state, retry } = useCatalogRequest(load)
  if (state.status === 'loading') return <PurchaseLoading title={title} />
  if (state.status === 'ready') {
    const { item, cartItem } = state.data
    if (item.status === 'sold' || cartItem?.status === 'sold') {
      return <PurchaseError title={title} message="この商品は売り切れです。" backTo={paths.cart} backLabel="カートに戻る" />
    }
    if (item.seller_id === buyerId) {
      return <PurchaseError title={title} message="自分の出品は購入できません。" backTo={paths.cart} backLabel="カートに戻る" />
    }
    if (!cartItem) {
      return (
        <PurchaseError title={title} message="商品をカートに追加してから購入してください。"
          backTo={generatePath(paths.item, { itemId: item.id })} backLabel="商品詳細へ" />
      )
    }
    return <Confirmation item={item} buyerId={buyerId} firebaseUid={firebaseUid} />
  }

  const missing = state.error instanceof CatalogRequestError && [404, 422].includes(state.error.status ?? 0)
  const message = state.error instanceof CartRequestError ? state.error.message : '商品とカートの情報を取得できませんでした。'
  return (
    <PurchaseError title={title} message={missing ? '商品が見つかりません。' : message}
      retry={missing ? undefined : retry} backTo={paths.cart} backLabel="カートに戻る" />
  )
}

export function PurchaseConfirmPage() {
  const { itemId } = useParams()
  const { state } = useAuth()
  if (!itemId || state.status !== 'ready') return null
  return (
    <main className="store-shell purchase-page purchase-confirm">
      <ConfirmItem key={`${state.firebaseUid}/${itemId}`} buyerId={state.user.id} firebaseUid={state.firebaseUid} itemId={itemId} />
    </main>
  )
}
