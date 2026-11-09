import { useEffect, useState } from 'react'
import './App.css'
import {LoginForm} from './components/LoginForm/LoginForm'
import { onAuthStateChanged } from "firebase/auth"
import { fireAuth } from "./firebase"

type ConnectionTest = {
  id: number
  message: string
  created_at: string
}

function App() {
  const [loginUser, setLoginUser] = useState(fireAuth.currentUser)
  const [rows, setRows] = useState<ConnectionTest[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    onAuthStateChanged(fireAuth, user => {
      setLoginUser(user);
    });
  }, []);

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
      <LoginForm />
      {loginUser && <p>ログインしています。</p>}
    </main>
  )
}

export default App
