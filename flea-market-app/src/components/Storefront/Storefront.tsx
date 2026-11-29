import { useEffect, type FormEvent } from 'react'
import { Link, matchPath, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../auth/authContext'
import { paths, searchItemsPath } from '../../routes/paths'
import { Icon } from './Icon'

export function StoreHeader() {
  const { state } = useAuth()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const query = pathname === paths.home ? new URLSearchParams(search).get('q') ?? '' : ''
  const accountLabel = state.status === 'ready' ? state.user.nickname ?? 'マイページ' : 'マイページ'

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = new FormData(event.currentTarget).get('q')
    const text = typeof input === 'string' ? input.trim() : ''
    void navigate(searchItemsPath(text))
  }

  const checkout = pathname === paths.cart || Boolean(matchPath(paths.purchase, pathname) || matchPath(paths.purchaseComplete, pathname))

  return (
    <header className={checkout ? 'store-header store-header--checkout' : 'store-header'}>
      {(pathname === paths.home || checkout) && <p className="store-announcement">音をつなぐ。次の誰かの、はじまりへ。</p>}
      <div className="store-shell store-header-inner">
        <Link className="store-brand" to={paths.home}>
          <strong>OTO LOOP</strong>
          <span>電子楽器のフリーマーケット</span>
        </Link>
        <form className="store-search" role="search" onSubmit={submitSearch}>
          <button type="submit" aria-label="検索"><Icon name="search" /></button>
          <input key={query} type="search" name="q" defaultValue={query} aria-label="楽器名・ブランド・型番で探す"
            placeholder="楽器名・ブランド・型番で探す" />
        </form>
        <nav className="store-menu" aria-label="メインメニュー">
          <Link className="store-favorites-link" to={paths.favorites}>
            <Icon name="heart" />
            <span>お気に入り</span>
          </Link>
          <Link className="store-cart-link" to={paths.cart} aria-current={pathname === paths.cart ? 'page' : undefined}>
            <Icon name="cart" />
            <span>カート</span>
          </Link>
          {state.status === 'signedOut' && <Link to={paths.login}>ログイン</Link>}
          {state.status !== 'signedOut' && state.status !== 'restoring' && (
            <Link className="store-account-link" to={paths.myPage} title={accountLabel}>{accountLabel}</Link>
          )}
          <Link className="store-button store-button--accent store-sell-link" to={paths.sell}>
            <Icon name="plus" />出品する
          </Link>
        </nav>
      </div>
    </header>
  )
}

export function StoreFooter() {
  return (
    <footer className="store-footer">
      <div className="store-shell">
        <div className="store-footer-main">
          <div>
            <Link className="store-footer-brand" to={paths.home}>OTO LOOP</Link>
            <p>音をつなぐ。人をつなぐ。</p>
            <p>電子楽器のフリーマーケット</p>
          </div>
          <div>
            <h2>マーケット</h2>
            <Link to="/#categories">カテゴリーから探す</Link>
            <Link to="/#brands">ブランドから探す</Link>
          </div>
          <div>
            <h2>はじめての方へ</h2>
            <Link to="/#sell-guide">ご利用ガイド</Link>
            <Link to={paths.sell}>機材を出品する</Link>
          </div>
          <div>
            <h2>OTO LOOPについて</h2>
            <Link to={paths.home}>トップページ</Link>
            <Link to={paths.favorites}>お気に入り</Link>
          </div>
        </div>
        <p className="store-footer-bottom">© {new Date().getFullYear()} OTO LOOP</p>
      </div>
    </footer>
  )
}

export function RouteScroll() {
  const { pathname, hash, search } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [pathname, hash, search])

  return null
}
