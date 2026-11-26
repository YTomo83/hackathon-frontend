import { Link, Route, Routes } from 'react-router'
import { FavoritesProvider } from './components/Storefront/FavoritesProvider'
import { RouteScroll, StoreFooter, StoreHeader } from './components/Storefront/Storefront'
import { LoginPage, RequireAuth } from './routes/AuthRoutes'
import { FavoritesPage } from './routes/catalog/FavoritesPage'
import { ItemDetailPage } from './routes/catalog/ItemDetailPage'
import { ItemListPage } from './routes/catalog/ItemListPage'
import { paths } from './routes/paths'
import { PurchaseCompletePage } from './routes/purchase/PurchaseCompletePage'
import { PurchaseConfirmPage } from './routes/purchase/PurchaseConfirmPage'
import { SellPage } from './routes/sell/SellPage'
import './App.css'

function App() {
  return (
    <FavoritesProvider>
      <RouteScroll />
      <StoreHeader />
      <Routes>
        <Route path={paths.home} element={<ItemListPage />} />
        <Route path={paths.item} element={<ItemDetailPage />} />
        <Route path={paths.favorites} element={<FavoritesPage />} />
        <Route path={paths.login} element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path={paths.sell} element={<SellPage />} />
          <Route path={paths.purchase} element={<PurchaseConfirmPage />} />
          <Route path={paths.purchaseComplete} element={<PurchaseCompletePage />} />
        </Route>
        <Route path="*" element={
          <main className="auth-page">
            <h1>ページが見つかりません</h1>
            <Link to={paths.home}>トップに戻る</Link>
          </main>
        } />
      </Routes>
      <StoreFooter />
    </FavoritesProvider>
  )
}

export default App
