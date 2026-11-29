import { getApiBaseUrl } from './baseUrl'

export type AppUser = {
  id: string
  created_at: string
  nickname: string | null
  bio: string | null
}

export type ProfileChanges = { nickname?: string; bio?: string | null }
export type ProfileErrors = Partial<Record<keyof ProfileChanges, string>>

export class UserRegistrationError extends Error {}

export class ProfileUpdateError extends Error {
  readonly fields: ProfileErrors

  constructor(message: string, fields: ProfileErrors = {}) {
    super(message)
    this.fields = fields
  }
}

export async function putCurrentUser(token: string, signal: AbortSignal): Promise<AppUser> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) {
    throw new UserRegistrationError('APIのURLが設定されていません。')
  }

  const response = await fetch(`${baseUrl}/users/me`, {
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

export async function patchCurrentUser(token: string, changes: ProfileChanges, signal: AbortSignal): Promise<AppUser> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw new ProfileUpdateError('APIのURLが設定されていません。')

  const response = await fetch(`${baseUrl}/users/me/profile`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
    signal,
  })
  if (response.status === 401) {
    throw new ProfileUpdateError('ログインを確認できませんでした。もう一度ログインしてください。')
  }
  if (!response.ok) {
    const body: { error?: { message?: string; fields?: { field: string; message: string }[] } } | null =
      await response.json().catch(() => null)
    const fields: ProfileErrors = {}
    for (const { field, message } of body?.error?.fields ?? []) {
      if (field === 'nickname' || field === 'bio') fields[field] = message
    }
    throw new ProfileUpdateError(body?.error?.message ?? 'プロフィールを保存できませんでした。', fields)
  }

  return response.json()
}
