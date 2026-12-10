import { Link, Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { AuthStatus } from '../auth/AuthStatus'
import { useAuth } from '../auth/authContext'
import { LoginForm } from '../components/LoginForm/LoginForm'
import { SignupForm } from '../components/SignupForm/SignupForm'
import { BackLink } from '../components/Storefront/BackLink'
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

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { state } = useAuth()
  const [query] = useSearchParams()
  const next = query.get('next')

  if (state.status === 'ready') return <Navigate to={returnTo(next)} replace />

  const signingUp = mode === 'signup'
  const otherPath = signingUp ? paths.login : paths.signup
  const otherSearch = next ? `?${new URLSearchParams({ next })}` : ''

  return (
    <main className="auth-page">
      <BackLink to={paths.home}>トップに戻る</BackLink>
      <h1>{signingUp ? 'アカウント新規作成' : 'ログイン'}</h1>
      {state.status === 'signedOut' ? (
        <>
          {signingUp ? <SignupForm /> : <LoginForm />}
          <Link className="auth-switch-link" to={{ pathname: otherPath, search: otherSearch }}>
            {signingUp ? 'すでにアカウントをお持ちの方はログイン' : 'アカウントを新規作成'}
          </Link>
        </>
      ) : <AuthStatus />}
    </main>
  )
}
