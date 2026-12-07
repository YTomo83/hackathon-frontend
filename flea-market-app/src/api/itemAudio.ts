import { fireAuth } from '../firebase'
import { getApiBaseUrl } from './baseUrl'
import { ItemPublishError, type ItemPublishFailure } from './catalog'

export async function updateItemAudio(
  itemId: string, firebaseUid: string, audio: File | null, signal: AbortSignal,
): Promise<string | null> {
  const baseUrl = getApiBaseUrl()
  if (baseUrl === undefined) throw new ItemPublishError('APIのURLが設定されていません。')

  const account = fireAuth.currentUser
  const authError = 'ログインを確認できませんでした。もう一度ログインしてください。'
  if (account?.uid !== firebaseUid) throw new ItemPublishError(authError)
  const token = await account.getIdToken().catch(() => null)
  signal.throwIfAborted()
  if (!token || fireAuth.currentUser !== account) throw new ItemPublishError(authError)

  const body = new FormData()
  if (audio) body.append('audio', audio)
  const response = await fetch(`${baseUrl}/items/${encodeURIComponent(itemId)}/audio`, {
    method: audio ? 'PUT' : 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
    body: audio ? body : undefined,
    signal,
  })
  if (fireAuth.currentUser !== account || response.status === 401) throw new ItemPublishError(authError)
  if (!response.ok) {
    const payload: { error?: ItemPublishFailure } | null = await response.json().catch(() => null)
    const failure = payload?.error
    const fieldMessage = Array.isArray(failure?.fields)
      ? failure.fields.find((field) => field?.field === 'audio' && typeof field.message === 'string')?.message
      : undefined
    if (fieldMessage) throw new ItemPublishError(fieldMessage)
    throw new ItemPublishError('音源を更新できませんでした。', failure)
  }

  const result: { audio_url?: unknown } | null = await response.json().catch(() => null)
  if (result?.audio_url === null || typeof result?.audio_url === 'string') return result.audio_url
  throw new ItemPublishError('更新結果を確認できませんでした。商品詳細を再読み込みしてください。')
}
