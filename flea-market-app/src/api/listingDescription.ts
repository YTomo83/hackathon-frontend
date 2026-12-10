import { fireAuth } from '../firebase'
import { getApiBaseUrl } from './baseUrl'

export class ListingDescriptionError extends Error {}

export async function requestListingDescription(title: string, image: File, signal: AbortSignal): Promise<string> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw new ListingDescriptionError('APIのURLが設定されていません。')

  const account = fireAuth.currentUser
  const authError = 'ログインを確認できませんでした。もう一度ログインしてください。'
  if (!account) throw new ListingDescriptionError(authError)
  const token = await account.getIdToken().catch(() => null)
  signal.throwIfAborted()
  if (!token || fireAuth.currentUser !== account) throw new ListingDescriptionError(authError)

  const form = new FormData()
  form.append('title', title)
  form.append('image', image)
  const response = await fetch(`${baseUrl}/ai/listing-description`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    signal,
  })
  const result: {
    description?: unknown
    error?: { message?: unknown; fields?: { message?: unknown }[] }
  } | null = await response.json().catch(() => null)

  signal.throwIfAborted()
  if (fireAuth.currentUser !== account || response.status === 401) throw new ListingDescriptionError(authError)
  if (!response.ok) {
    const fields = result?.error?.fields
    const fieldMessage = Array.isArray(fields) ? fields.find((field) => typeof field?.message === 'string')?.message : undefined
    const message = fieldMessage ?? result?.error?.message
    if (typeof message === 'string' && message.trim()) throw new ListingDescriptionError(message)
  } else if (typeof result?.description === 'string' && result.description.trim()) {
    return result.description.trim()
  }

  throw new ListingDescriptionError('説明文を生成できませんでした。もう一度お試しください。')
}
