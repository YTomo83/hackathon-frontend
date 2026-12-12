import { Route, Routes } from 'react-router'
import { BackLink } from './components/Storefront/BackLink'
import { FavoritesProvider } from './components/Storefront/FavoritesProvider'
import { RouteScroll, StoreFooter, StoreHeader } from './components/Storefront/Storefront'
import { AuthPage, RequireAuth } from './routes/AuthRoutes'
import { CartPage } from './routes/cart/CartPage'
import { FavoritesPage } from './routes/catalog/FavoritesPage'
import { ItemDetailPage } from './routes/catalog/ItemDetailPage'
import { ItemListPage } from './routes/catalog/ItemListPage'
import { SellerProfilePage } from './routes/catalog/SellerProfilePage'
import { ConversationPage } from './routes/chat/ConversationPage'
import { ConversationsPage } from './routes/chat/ConversationsPage'
import { ItemQuestionPage } from './routes/chat/ItemQuestionPage'
import { AccountSettings } from './routes/mypage/AccountSettings'
import { FollowingPage } from './routes/mypage/FollowingPage'
import { MyPage } from './routes/mypage/MyPage'
import { MyPageList } from './routes/mypage/MyPageList'
import { myPageLists, paths } from './routes/paths'
import { PurchaseCompletePage } from './routes/purchase/PurchaseCompletePage'
import { PurchaseConfirmPage } from './routes/purchase/PurchaseConfirmPage'
import { SellPage } from './routes/sell/SellPage'
import './App.css'

function App() {
  return (
    // 一覧・詳細・お気に入り画面で、同じお気に入りの状態を使う。
    <FavoritesProvider>
      {/* URLが変わると、ページの先頭または #items などの指定位置に移動する。 */}
      <RouteScroll />
      {/* Routesの外に置いたヘッダーとフッターは、どの画面でも表示する。 */}
      <StoreHeader />
      <Routes>
        {/* 現在のURLに一致するRouteのelementが、メインの画面として表示される。 */}
        {/* 商品の閲覧、お気に入り、ログイン、新規登録は未ログインでも開ける。 */}
        <Route path={paths.home} element={<ItemListPage />} />
        <Route path={paths.item} element={<ItemDetailPage />} />
        <Route path={paths.sellerProfile} element={<SellerProfilePage />} />
        <Route path={paths.favorites} element={<FavoritesPage />} />
        <Route path={paths.login} element={<AuthPage mode="login" />} />
        <Route path={paths.signup} element={<AuthPage mode="signup" />} />
        {/* この親RouteはURLを持たず、配下の画面に共通の認証チェックをかける。
            認証とユーザー情報の確認が済むと、RequireAuthのOutletに子画面が表示される。 */}
        <Route element={<RequireAuth />}>
          <Route path={paths.sell} element={<SellPage />} />
          <Route path={paths.cart} element={<CartPage />} />
          <Route path={paths.purchase} element={<PurchaseConfirmPage />} />
          <Route path={paths.purchaseComplete} element={<PurchaseCompletePage />} />
          <Route path={paths.myPage} element={<MyPage />} />
          <Route path={paths.following} element={<FollowingPage />} />
          <Route path={paths.accountSettings} element={<AccountSettings />} />
          <Route path={paths.itemQuestion} element={<ItemQuestionPage />} />
          <Route path={paths.conversations} element={<ConversationsPage />} />
          <Route path={paths.conversation} element={<ConversationPage />} />
          {/* 閲覧・購入・出品の一覧は、sectionを切り替えて同じ画面を使う。 */}
          {myPageLists.map((section) => (
            <Route key={section.path} path={section.path} element={<MyPageList section={section} />} />
          ))}
        </Route>
        {/* 定義済みのルートに一致しないURLでは、トップに戻れる画面を表示する。 */}
        <Route path="*" element={
          <main className="auth-page">
            <BackLink to={paths.home}>トップに戻る</BackLink>
            <h1>ページが見つかりません</h1>
          </main>
        } />
      </Routes>
      <StoreFooter />
    </FavoritesProvider>
  )
}

export default App
