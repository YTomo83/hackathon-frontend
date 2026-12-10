import { useCallback, useEffect, useRef, useState } from 'react'
import { generatePath, Link } from 'react-router'
import { CartRequestError, getCart, removeCartItem } from '../../api/cart'
import type { ItemSummary } from '../../api/catalog'
import { useAuth } from '../../auth/authContext'
import { BackLink } from '../../components/Storefront/BackLink'
import { useBackOriginState } from '../backNavigation'
import { ItemPhoto } from '../catalog/ItemPhoto'
import { yen } from '../catalog/itemDisplay'
import { useCatalogRequest } from '../catalog/useCatalogRequest'
import { itemListPath, paths } from '../paths'
import './cart.css'

function CartItem({ item, firebaseUid, onRemove }: {
  item: ItemSummary; firebaseUid: string; onRemove: (item: ItemSummary) => void
}) {
  const submission = useRef<AbortController | null>(null)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const sold = item.status === 'sold'
  const backOrigin = useBackOriginState()

  useEffect(() => () => submission.current?.abort(), [])

  async function remove() {
    if (submission.current) return
    const controller = new AbortController()
    const { signal } = controller
    submission.current = controller
    setRemoving(true)
    setError('')
    try {
      await removeCartItem(item.id, firebaseUid, signal)
      if (!signal.aborted) onRemove(item)
    } catch (error) {
      if (!signal.aborted) {
        setError(error instanceof CartRequestError ? error.message : '商品を削除できませんでした。もう一度お試しください。')
      }
    } finally {
      submission.current = null
      if (!signal.aborted) setRemoving(false)
    }
  }

  return (
    <li className="cart-item" aria-busy={removing}>
      <ItemPhoto src={item.cover_image_url} className="cart-photo" />
      <div className="cart-item-info">
        <div className="cart-item-meta">
          <span className={sold ? 'cart-item-status cart-item-status--sold' : 'cart-item-status'}>
            {sold ? '売り切れ' : '出品中'}
          </span>
          <span>{item.category.name}</span>
        </div>
        <h2><Link to={generatePath(paths.item, { itemId: item.id })} state={backOrigin}>{item.title}</Link></h2>
        <p className="cart-item-price">
          <strong>{yen.format(item.price)}</strong>
          <span>{item.shipping_fee_payer === 'seller' ? '送料込み（出品者負担）' : '別途送料（購入者負担）'}</span>
        </p>
      </div>
      <div className="cart-item-actions">
        {sold || removing ? (
          <button className="store-button" type="button" disabled>購入手続きへ</button>
        ) : (
          <Link className="store-button store-button--accent" to={generatePath(paths.purchase, { itemId: item.id })}
            state={backOrigin} aria-label={`${item.title}の購入手続きへ`}>
            購入手続きへ
          </Link>
        )}
        <button className="store-button" type="button" disabled={removing} onClick={() => void remove()}
          aria-label={`${item.title}を削除`}>
          {removing ? '削除中…' : '削除'}
        </button>
      </div>
      {error && <p className="cart-error" role="alert">{error}</p>}
    </li>
  )
}

function CartContents({ initialItems, firebaseUid }: { initialItems: ItemSummary[]; firebaseUid: string }) {
  const [items, setItems] = useState(initialItems)
  const [notice, setNotice] = useState('')

  function remove(item: ItemSummary) {
    setItems((previous) => previous.filter(({ id }) => id !== item.id))
    setNotice(`${item.title}をカートから削除しました。`)
  }

  return (
    <>
      {items.length > 0 ? (
        <ul className="cart-items">
          {items.map((item) => <CartItem key={item.id} item={item} firebaseUid={firebaseUid} onRemove={remove} />)}
        </ul>
      ) : <p className="cart-feedback">カートに商品が入っていません。</p>}
      <p className="cart-notice" role="status">{notice}</p>
    </>
  )
}

function CartResults({ firebaseUid }: { firebaseUid: string }) {
  const load = useCallback((signal: AbortSignal) => getCart(firebaseUid, signal), [firebaseUid])
  const { state, retry } = useCatalogRequest(load)

  if (state.status === 'loading') return <p className="cart-feedback" role="status">カートを読み込み中…</p>
  if (state.status === 'failed') {
    return (
      <div className="cart-feedback">
        <p className="cart-error" role="alert">
          {state.error instanceof CartRequestError ? state.error.message : 'カートを読み込めませんでした。'}
        </p>
        <button className="store-button" type="button" onClick={retry}>再試行</button>
      </div>
    )
  }
  return <CartContents initialItems={state.data.map(({ item }) => item)} firebaseUid={firebaseUid} />
}

export function CartPage() {
  const { state } = useAuth()
  if (state.status !== 'ready') return null

  return (
    <main className="store-shell cart-page">
      <header className="cart-heading">
        <h1>カート</h1>
        <BackLink to={itemListPath(null, true)}>商品一覧に戻る</BackLink>
      </header>
      <CartResults key={state.firebaseUid} firebaseUid={state.firebaseUid} />
    </main>
  )
}
