import { Link, Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { AuthStatus } from '../auth/AuthStatus'
import { useAuth } from '../auth/authContext'
import { LoginForm } from '../components/LoginForm/LoginForm'
import { paths, returnTo } from './paths'

export function RequireAuth() {
  const { state } = useAuth()
  const { pathname, search, hash } = useLocation()

  if (state.status === 'ready') return <Outlet />
  if (state.status === 'signedOut') {
    const query = new URLSearchParams({ next: pathname + search + hash })
    return <Navigate to={`${paths.login}?${query}`} replace />
  }

  return <main className="auth-page"><AuthStatus /></main>
}

export function LoginPage() {
  const { state } = useAuth()
  const [query] = useSearchParams()

  if (state.status === 'ready') return <Navigate to={returnTo(query.get('next'))} replace />

  return (
    <main className="auth-page">
      <h1>ログイン</h1>
      {state.status === 'signedOut' ? <LoginForm /> : <AuthStatus />}
      <Link to={paths.home}>トップに戻る</Link>
    </main>
  )
}
