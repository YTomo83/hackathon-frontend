import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useBackOriginState } from '../backNavigation'
import { paths } from '../paths'

export function PurchaseBreadcrumbs({ itemPath, itemName, current }: {
  itemPath: string; itemName: string; current: string
}) {
  const backOrigin = useBackOriginState()

  return (
    <nav className="purchase-breadcrumbs" aria-label="パンくずリスト">
      <Link to={paths.home}>ホーム</Link>
      <span aria-hidden="true">/</span>
      <Link to={itemPath} state={backOrigin}>{itemName}</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  )
}

export function PurchaseLoading({ title }: { title: string }) {
  return (
    <div className="purchase-feedback">
      <h1>{title}</h1>
      <p role="status">読み込み中…</p>
    </div>
  )
}

export function PurchaseError({ title, message, retry, children }: {
  title: string; message: string; retry?: () => void; children?: ReactNode
}) {
  return (
    <div className="purchase-feedback">
      <h1>{title}</h1>
      <p role="alert">{message}</p>
      {retry && <button type="button" className="store-button" onClick={retry}>再試行</button>}
      {children}
    </div>
  )
}
