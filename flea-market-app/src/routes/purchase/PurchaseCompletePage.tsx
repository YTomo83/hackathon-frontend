import { useCallback } from 'react'
import { generatePath, Link, useLocation, useNavigationType, useParams } from 'react-router'
import { getPurchase, PurchaseRequestError, type Purchase } from '../../api/purchases'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { useBackOriginState } from '../backNavigation'
import { ItemPhoto } from '../catalog/ItemPhoto'
import { itemName, yen } from '../catalog/itemDisplay'
import { useCatalogRequest } from '../catalog/useCatalogRequest'
import { itemListPath, paths } from '../paths'
import { PurchaseBreadcrumbs, PurchaseError, PurchaseLoading } from './PurchaseLayout'
import './purchase.css'

const title = '購入完了'
const listPath = itemListPath(null, true)

function CompletedPurchase({ purchase }: { purchase: Purchase }) {
  const { brand, name } = itemName(purchase.item_title)
  const itemPath = generatePath(paths.item, { itemId: purchase.item_id })
  const backOrigin = useBackOriginState()

  return (
    <>
      <PurchaseBreadcrumbs itemPath={itemPath} itemName={name} current={title} />
      <div className="purchase-receipt">
        <header className="purchase-success">
          <span className="purchase-check" aria-hidden="true" />
          <h1>購入が完了しました</h1>
          <p>ご購入ありがとうございます。<br />新しい音との出会いを、お楽しみください。</p>
          <p className="purchase-current-step">02 購入完了</p>
        </header>
        <section className="purchase-product purchase-product--receipt" aria-labelledby="receipt-item-heading">
          <ItemPhoto src={purchase.cover_image_url} className="purchase-photo" eager />
          <div className="purchase-product-copy">
            <h2 className="purchase-receipt-caption" id="receipt-item-heading">購入した商品</h2>
            {brand && <p className="purchase-kicker">{brand}</p>}
            <h3>{name}</h3>
            <p className="purchase-receipt-caption">購入確定時の商品代金</p>
            <div className="purchase-receipt-price">
              <strong>{yen.format(purchase.price_at_purchase)}</strong>
              <span>{purchase.shipping_fee_payer === 'seller' ? '送料込み' : '別途送料'}</span>
            </div>
          </div>
        </section>
        <div className="purchase-receipt-actions">
          <BackLink className="store-button store-button--accent purchase-action" to={listPath}>商品一覧へ</BackLink>
          <Link className="purchase-link" to={itemPath} state={backOrigin}>商品詳細を見る</Link>
          <p>この商品は売り切れになりました。商品詳細は引き続きご覧いただけます。</p>
        </div>
      </div>
    </>
  )
}

function FetchPurchase({ purchaseId, firebaseUid }: { purchaseId: string; firebaseUid: string }) {
  const load = useCallback((signal: AbortSignal) => getPurchase(purchaseId, firebaseUid, signal), [purchaseId, firebaseUid])
  const { state, retry } = useCatalogRequest(load)
  if (state.status === 'loading') return <PurchaseLoading title={title} />
  if (state.status === 'ready') return <CompletedPurchase purchase={state.data} />

  const error = state.error instanceof PurchaseRequestError ? state.error : undefined
  const canRetry = error?.status === undefined || error.status >= 500
  return (
    <PurchaseError title={title} message={error?.message ?? '購入情報を取得できませんでした。'} retry={canRetry ? retry : undefined}>
      <BackLink to={listPath}>商品一覧へ</BackLink>
    </PurchaseError>
  )
}

export function PurchaseCompletePage() {
  const { purchaseId } = useParams()
  const { state } = useAuth()
  const location = useLocation()
  const navigation = useNavigationType()
  if (!purchaseId || state.status !== 'ready') return null

  // 確定直後だけPOSTの結果を使い、再読み込みや履歴からの再訪はAPIで本人確認する。
  const result = location.state as { purchase?: Purchase; buyerId?: string } | null
  const purchase = navigation === 'REPLACE' && result?.buyerId === state.user.id && result.purchase?.id === purchaseId
    ? result.purchase : undefined
  return (
    <main className="store-shell purchase-page purchase-complete">
      {purchase ? <CompletedPurchase purchase={purchase} />
        : <FetchPurchase key={`${state.firebaseUid}/${purchaseId}`} purchaseId={purchaseId} firebaseUid={state.firebaseUid} />}
    </main>
  )
}
