export type AppUser = {
  id: string
  created_at: string
}

export class UserRegistrationError extends Error {}

export async function putCurrentUser(token: string, signal: AbortSignal): Promise<AppUser> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
  if (!baseUrl) {
    throw new UserRegistrationError('APIのURLが設定されていません。')
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/users/me`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
  if (response.status === 401) {
    throw new UserRegistrationError('ログインを確認できませんでした。ログアウトしてからもう一度ログインしてください。')
  }
  if (!response.ok) {
    throw new UserRegistrationError('ユーザー情報を登録または取得できませんでした。もう一度お試しください。')
  }

  return response.json()
}
