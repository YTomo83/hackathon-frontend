import { createContext, useContext } from 'react'
import type { AppUser } from '../api/users'

export type AuthState =
  | { status: 'restoring' | 'signedOut' | 'registering' }
  | { status: 'registrationFailed'; message: string }
  | { status: 'ready'; user: AppUser }

export const AuthContext = createContext<{
  state: AuthState
  retryRegistration: () => void
} | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider is required')
  return auth
}
