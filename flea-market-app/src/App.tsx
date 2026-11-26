import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { Link, Route, Routes } from 'react-router'
import { useAuth } from './auth/authContext'
import { fireAuth } from './firebase'
import { LoginPage, RequireAuth } from './routes/AuthRoutes'
import { paths } from './routes/paths'
import './App.css'

type ConnectionTest = {
  id: number
  message: string
  created_at: string
}

function ConnectionCheckPage() {
  const [rows, setRows] = useState<ConnectionTest[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  async function fetchMessages() {
    setLoading(true)
    setError('')
    setLoaded(false)

    try {
      // APIのURLは環境変数から取得する。
      const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
      if (!baseUrl) {
        throw new Error('APIのURLが設定されていません。')
      }

      const response = await fetch(
        `${baseUrl.replace(/\/$/, '')}/connection-tests`,
      )
      if (!response.ok) {
        throw new Error(`データ取得に失敗しました（HTTP ${response.status}）。`)
      }

      const data: ConnectionTest[] = await response.json()
      setRows(data)
      setLoaded(true)
    } catch (err) {
      setError(
        err instanceof TypeError
          ? '通信に失敗しました。接続を確認して、もう一度お試しください。'
          : err instanceof Error
            ? err.message
            : 'データ取得に失敗しました。',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="connection-check">
      <h1>DB接続確認</h1>
      <p>保存されているテストデータを取得します。</p>

      <button type="button" onClick={fetchMessages} disabled={loading}>
        {loading ? '取得中…' : 'DBデータを取得する'}
      </button>

      {error && <p className="error" role="alert">{error}</p>}

      <section aria-label="取得結果" aria-busy={loading} aria-live="polite">
        {loading && <p>データを取得しています…</p>}
        {loaded && (
          <>
            <p>{rows.length}件のデータを取得しました。</p>
            {rows.length === 0 ? (
              <p>データはまだありません。</p>
            ) : (
              <ul className="messages">
                {rows.map((row) => (
                  <li key={row.id}>
                    <p><strong>ID：{row.id}</strong></p>
                    <p className="message">{row.message}</p>
                    <p>作成日時：{row.created_at}</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </main>
  )
}

function AppHeader() {
  const { state } = useAuth()
  const [error, setError] = useState('')

  async function logOut() {
    setError('')
    try {
      await signOut(fireAuth)
    } catch {
      setError('ログアウトに失敗しました。もう一度お試しください。')
    }
  }

  const canLogOut = state.status === 'ready' || state.status === 'registering' || state.status === 'registrationFailed'

  return (
    <header className="app-header">
      <nav aria-label="メインメニュー">
        <Link to={paths.home}>トップ</Link>
        <Link to={paths.sell}>出品する</Link>
        {state.status === 'signedOut' && <Link to={paths.login}>ログイン</Link>}
        {canLogOut && <button type="button" onClick={logOut}>ログアウト</button>}
      </nav>
      {error && <p role="alert">{error}</p>}
    </header>
  )
}

function PendingActionPage({ title }: { title: string }) {
  return (
    <main className="auth-page">
      <h1>{title}</h1>
      <p>この機能は準備中です。</p>
      <Link to={paths.home}>トップに戻る</Link>
    </main>
  )
}

function App() {
  return (
    <>
      <AppHeader />
      <Routes>
        <Route path={paths.home} element={<ConnectionCheckPage />} />
        <Route path={paths.login} element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path={paths.sell} element={<PendingActionPage title="出品する" />} />
          <Route path={paths.purchase} element={<PendingActionPage title="購入確認" />} />
          <Route path={paths.purchaseComplete} element={<PendingActionPage title="購入結果" />} />
        </Route>
        <Route path="*" element={
          <main className="auth-page">
            <h1>ページが見つかりません</h1>
            <Link to={paths.home}>トップに戻る</Link>
          </main>
        } />
      </Routes>
    </>
  )
}

export default App
