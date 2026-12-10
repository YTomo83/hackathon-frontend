import { Link } from 'react-router'
import { useAuth } from '../../auth/authContext'
import { LogoutButton } from '../../auth/LogoutButton'
import { BackLink } from '../../components/Storefront/BackLink'
import { Icon, type IconName } from '../../components/Storefront/Icon'
import { itemListPath, myPageLists, paths, type MyPageSection } from '../paths'
import './mypage.css'

const listIcons: Record<MyPageSection['collection'], IconName> = {
  history: 'history',
  purchases: 'cart',
  listings: 'tag',
}

const menu: { path: string; label: string; icon: IconName }[] = [
  { path: paths.following, label: 'フォロー中', icon: 'users' },
  { path: paths.conversations, label: 'メッセージ', icon: 'message' },
  ...myPageLists.map(({ path, label, collection }) => ({ path, label, icon: listIcons[collection] })),
  { path: paths.accountSettings, label: 'アカウント設定', icon: 'sliders' },
]

export function MyPage() {
  const { state } = useAuth()
  if (state.status !== 'ready') return null

  const { nickname, bio } = state.user
  const name = nickname?.trim() ?? ''

  return (
    <main className="store-shell mypage">
      <BackLink to={itemListPath(null, true)}>商品一覧に戻る</BackLink>
      <h1>マイページ</h1>
      <section className="mypage-panel mypage-profile" aria-labelledby="mypage-profile-heading">
        <h2 id="mypage-profile-heading">自己紹介</h2>
        <div className="mypage-profile-content">
          <h3 className="mypage-profile-name">{name || 'ニックネーム未設定'}</h3>
          {bio?.trim() && <p className="mypage-profile-bio">{bio}</p>}
        </div>
      </section>
      <nav aria-label="マイページメニュー">
        <ul className="mypage-shortcuts" role="list">
          {menu.map(({ path, label, icon }) => (
            <li key={path}>
              <Link className="store-button mypage-shortcut" to={path}>
                <span className="mypage-shortcut-icon"><Icon name={icon} /></span>
                <span className="mypage-shortcut-label">{label}</span>
                <Icon name="arrow" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <LogoutButton />
    </main>
  )
}
