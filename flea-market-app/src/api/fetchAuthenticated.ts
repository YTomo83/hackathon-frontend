import { fireAuth } from '../firebase'
import { getApiBaseUrl } from './baseUrl'

type AuthenticatedRequest = RequestInit & {
  firebaseUid: string
  createError: (message: string, status?: 401) => Error
}

export async function fetchAuthenticated(
  path: string,
  { firebaseUid, createError, headers: requestHeaders, signal, ...options }: AuthenticatedRequest,
): Promise<Response> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw createError('APIのURLが設定されていません。')

  const account = fireAuth.currentUser
  const authError = 'ログインを確認できませんでした。もう一度ログインしてください。'
  if (account?.uid !== firebaseUid) throw createError(authError, 401)

  const token = await account.getIdToken().catch(() => null)
  signal?.throwIfAborted()
  if (!token || fireAuth.currentUser !== account) throw createError(authError, 401)

  const headers = new Headers(requestHeaders)
  headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, signal })
  if (fireAuth.currentUser !== account || response.status === 401) throw createError(authError, 401)

  return response
}
