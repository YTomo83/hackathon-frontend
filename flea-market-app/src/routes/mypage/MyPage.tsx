import { Link } from 'react-router'
import { useAuth } from '../../auth/authContext'
import { LogoutButton } from '../../auth/LogoutButton'
import { BackLink } from '../../components/Storefront/BackLink'
import { Icon } from '../../components/Storefront/Icon'
import { itemListPath, myPageLists, paths } from '../paths'
import './mypage.css'

const menu = [
  { path: paths.following, label: 'フォロー中' },
  { path: paths.conversations, label: 'メッセージ' },
  ...myPageLists,
  { path: paths.accountSettings, label: 'アカウント設定' },
]

export function MyPage() {
  const { state } = useAuth()
  if (state.status !== 'ready') return null

  const { nickname, bio } = state.user
  return (
    <main className="store-shell mypage">
      <BackLink to={itemListPath(null, true)}>商品一覧に戻る</BackLink>
      <h1>マイページ</h1>
      <div className="mypage-panel mypage-profile">
        <h2>{nickname ?? 'ニックネーム未設定'}</h2>
        {bio && <p>{bio}</p>}
      </div>
      <nav className="mypage-panel" aria-label="マイページメニュー">
        <ul className="mypage-menu">
          {menu.map(({ path, label }) => (
            <li key={path}>
              <Link to={path}>{label}<Icon name="chevron" /></Link>
            </li>
          ))}
        </ul>
      </nav>
      <LogoutButton />
    </main>
  )
}
