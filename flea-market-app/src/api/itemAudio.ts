import { fetchAuthenticated } from './fetchAuthenticated'
import { ItemPublishError, type ItemPublishFailure } from './itemPublishing'

export async function updateItemAudio(
  itemId: string, firebaseUid: string, audio: File | null, signal: AbortSignal,
): Promise<string | null> {
  const body = new FormData()
  if (audio) body.append('audio', audio)
  const response = await fetchAuthenticated(`/items/${encodeURIComponent(itemId)}/audio`, {
    method: audio ? 'PUT' : 'DELETE',
    firebaseUid,
    createError: (message) => new ItemPublishError(message),
    body: audio ? body : undefined,
    signal,
  })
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
