import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { useNavigate } from 'react-router'
import { Icon } from '../components/Storefront/Icon'
import { fireAuth } from '../firebase'
import { paths } from '../routes/paths'

export function LogoutButton() {
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function logOut() {
    setPending(true)
    setError('')
    try {
      await signOut(fireAuth)
      void navigate(paths.home, { replace: true })
    } catch {
      setError('ログアウトに失敗しました。もう一度お試しください。')
      setPending(false)
    }
  }

  return (
    <div className="logout-action">
      <button className="store-button" type="button" onClick={logOut} disabled={pending}>
        <Icon name="logout" />
        {pending ? 'ログアウト中…' : 'ログアウト'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
