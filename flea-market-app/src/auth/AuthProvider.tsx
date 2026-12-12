import { useState, type ReactNode } from 'react'
import { AuthContext, type AuthState } from './authContext'
import { useProfileSave } from './useProfileSave'
import { useUserRegistration } from './useUserRegistration'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'restoring' })
  const { saveProfile, savingProfile, cancelProfileSave } = useProfileSave(state, setState)
  const retryRegistration = useUserRegistration(setState, cancelProfileSave)

  return <AuthContext.Provider value={{ state, retryRegistration, saveProfile, savingProfile }}>{children}</AuthContext.Provider>
}
