import type { MouseEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { getBackOrigin } from '../../routes/backNavigation'
import { Icon } from './Icon'

export function BackLink({ to, children, restoreOrigin = false, className = '' }: {
  to: string
  children: string
  restoreOrigin?: boolean
  className?: string
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const origin = restoreOrigin ? getBackOrigin(location) : null

  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return

    // 元の履歴を使い、詳細画面同士をたどったときも順に戻れるようにする。
    event.preventDefault()
    void navigate(-1)
  }

  return (
    <Link className={`back-link ${className}`.trim()} to={origin?.to ?? to} onClick={origin ? goBack : undefined}>
      <Icon name="back" />
      {origin ? `${origin.label}に戻る` : children}
    </Link>
  )
}
