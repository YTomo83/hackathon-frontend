import { useAuth } from './authContext'
import { LogoutButton } from './LogoutButton'

export function AuthStatus() {
  const { state, retryRegistration } = useAuth()

  if (state.status === 'registrationFailed') {
    return (
      <div>
        <p role="alert">{state.message}</p>
        <button className="store-button" type="button" onClick={retryRegistration}>再試行</button>
        <LogoutButton />
      </div>
    )
  }

  return <p role="status">{state.status === 'restoring' ? 'ログイン状態を確認中…' : 'ユーザー情報を確認中…'}</p>
}
