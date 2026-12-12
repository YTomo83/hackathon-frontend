import { Link, Navigate, Outlet, useSearchParams } from 'react-router'
import { AuthStatus } from '../auth/AuthStatus'
import { useAuth } from '../auth/authContext'
import { LoginForm } from '../components/LoginForm/LoginForm'
import { SignupForm } from '../components/SignupForm/SignupForm'
import { BackLink } from '../components/Storefront/BackLink'
import { authPath, paths, returnTo } from './paths'
import { useLoginPath } from './useLoginPath'

export function RequireAuth() {
  const { state } = useAuth()
  const loginPath = useLoginPath()

  if (state.status === 'ready') return <Outlet />
  if (state.status === 'signedOut') return <Navigate to={loginPath} replace />

  return <main className="auth-page"><AuthStatus /></main>
}

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { state } = useAuth()
  const [query] = useSearchParams()
  const next = query.get('next')

  if (state.status === 'ready') return <Navigate to={returnTo(next)} replace />

  const signingUp = mode === 'signup'
  const otherPath = authPath(signingUp ? 'login' : 'signup', next)

  return (
    <main className="auth-page">
      <BackLink to={paths.home}>トップに戻る</BackLink>
      <h1>{signingUp ? 'アカウント新規作成' : 'ログイン'}</h1>
      {state.status === 'signedOut' ? (
        <>
          {signingUp ? <SignupForm /> : <LoginForm />}
          <Link className="auth-switch-link" to={otherPath}>
            {signingUp ? 'すでにアカウントをお持ちの方はログイン' : 'アカウントを新規作成'}
          </Link>
        </>
      ) : <AuthStatus />}
    </main>
  )
}
